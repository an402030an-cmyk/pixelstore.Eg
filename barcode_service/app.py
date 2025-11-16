#!/usr/bin/env python3
from flask import Flask, request, jsonify, send_from_directory
import qrcode
import os, base64

app = Flask(__name__)
OUT_DIR = os.path.join(os.path.dirname(__file__), 'output')
os.makedirs(OUT_DIR, exist_ok=True)

@app.route('/generate_qr', methods=['POST'])
def generate_qr():
    data = request.get_json() or {}
    token = data.get('token')
    verifyUrl = data.get('verifyUrl') or data.get('url') or ''
    filename = data.get('filename') or f"{token}.png"
    # generate QR
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=10, border=2)
    qr.add_data(verifyUrl)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    path = os.path.join(OUT_DIR, filename)
    img.save(path)
    # also return data URL (base64)
    with open(path, "rb") as f:
        data_b64 = base64.b64encode(f.read()).decode('ascii')
    data_url = "data:image/png;base64," + data_b64
    return jsonify({"filename": filename, "data_url": data_url})

@app.route('/output/<path:fn>')
def serve_out(fn):
    return send_from_directory(OUT_DIR, fn)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
