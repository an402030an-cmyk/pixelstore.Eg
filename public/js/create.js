// form submit: call backend which will use Python microservice to generate QR
const form = document.getElementById('createForm');
const status = document.getElementById('status');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.textContent = 'جاري الإنشاء...';
  const fd = new FormData(form);
  const payload = {
    clientName: fd.get('clientName').trim(),
    model: fd.get('model').trim(),
    serial: fd.get('serial').trim(),
    purchaseDate: fd.get('purchaseDate'),
    notes: fd.get('notes')||''
  };
  try {
    const res = await fetch('/api/create', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'خطأ');
    status.innerHTML = 'تم الإنشاء ✅ رمز: <strong>' + data.token + '</strong><br>تحميل الملفات...';
    // call verify page to let client build/download assets client-side if needed
    // We'll automatically open verify page
    window.open('/verify.html?token=' + data.token, '_blank');
  } catch (err) {
    status.textContent = 'خطأ: ' + err.message;
  }
});
