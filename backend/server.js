/*
Node.js backend that demonstrates integration with a Python barcode microservice.
When creating a certificate, the backend calls the Python service to generate a QR PNG,
then saves the certificate to SQLite and returns the verify URL.
*/
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fetch = require('node-fetch');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const dbFile = path.join(__dirname, 'db.sqlite');
const db = new sqlite3.Database(dbFile);
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS certificates (
    token TEXT PRIMARY KEY,
    clientName TEXT,
    model TEXT,
    serial TEXT,
    purchaseDate TEXT,
    expiryDate TEXT,
    qrPath TEXT,
    notes TEXT,
    createdAt TEXT
  )`);
});

const PY_SERVICE = process.env.PY_SERVICE || 'http://localhost:5000'; // Python microservice

app.post('/api/create', async (req, res) => {
  try {
    const { clientName, model, serial, purchaseDate, notes } = req.body || {};
    if (!clientName || !model || !serial || !purchaseDate) {
      return res.status(400).json({ error: 'missing fields' });
    }
    const token = uuidv4();
    const pd = new Date(purchaseDate);
    const expiry = new Date(pd);
    expiry.setMonth(expiry.getMonth() + 3);
    const expiryISO = expiry.toISOString().slice(0,10);
    const now = new Date().toISOString();

    // ask Python service to create QR (it returns path or data URL)
    const verifyUrl = `${req.protocol}://${req.get('host')}/verify.html?token=${token}`;
    const qrResp = await fetch(`${PY_SERVICE}/generate_qr`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ token, verifyUrl, filename: `${token}.png` })
    });
    if (!qrResp.ok) {
      console.error('python service error', await qrResp.text());
      return res.status(500).json({ error: 'qr_service_error' });
    }
    const qrJson = await qrResp.json();
    const qrRelativePath = `assets/${qrJson.filename}`;
    // move or copy QR from python output dir if necessary (python writes to barcode_service/output)
    const pyOut = path.join(__dirname, '..', 'barcode_service', 'output', qrJson.filename);
    const dest = path.join(__dirname, '..', 'public', 'assets', qrJson.filename);
    try {
      if (fs.existsSync(pyOut)) {
        fs.copyFileSync(pyOut, dest);
      } else {
        // fallback: if python returned data_url, save it
        if (qrJson.data_url) {
          const base64 = qrJson.data_url.split(',')[1];
          fs.writeFileSync(dest, Buffer.from(base64, 'base64'));
        }
      }
    } catch(e){ console.error('copy error', e); }

    db.run(`INSERT INTO certificates(token, clientName, model, serial, purchaseDate, expiryDate, qrPath, notes, createdAt)
      VALUES(?,?,?,?,?,?,?,?,?)`, [token, clientName, model, serial, purchaseDate, expiryISO, qrRelativePath, notes||'', now], function(err){
        if (err) { console.error(err); return res.status(500).json({ error: 'db_error' }); }
        res.json({ token, verifyUrl, expiryDate: expiryISO, qr: qrRelativePath });
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server_error' });
  }
});

app.get('/api/verify/:token', (req, res) => {
  const token = req.params.token;
  db.get('SELECT * FROM certificates WHERE token = ?', [token], (err, row) => {
    if (err) return res.status(500).json({ error: 'db_error' });
    if (!row) return res.status(404).json({ error: 'not_found' });
    res.json(row);
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'loading.html'));
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Backend running on', port, 'Python service at', PY_SERVICE));
