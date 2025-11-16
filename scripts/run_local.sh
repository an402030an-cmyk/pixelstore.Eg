#!/bin/bash
# start python service and node backend (requires python & node)
cd barcode_service
python3 app.py & PID_PY=$!
cd ../backend
npm install
node server.js
# kill python after exit
kill $PID_PY
