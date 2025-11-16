# PowerShell: run python service and node backend
Start-Process -NoNewWindow -FilePath python -ArgumentList "barcode_service/app.py"
Push-Location backend
npm install
node server.js
Pop-Location
