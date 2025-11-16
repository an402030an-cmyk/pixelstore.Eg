async function init(){
  const params = new URLSearchParams(location.search);
  let token = params.get('token') || location.hash.replace('#token=','');
  const stateBox = document.getElementById('stateBox');
  const dataCard = document.getElementById('dataCard');
  const termsBox = document.getElementById('termsBox');
  const actions = document.getElementById('actions');
  const openHtml = document.getElementById('openHtml');
  if(!token){ stateBox.textContent='لم يتم تمرير رمز.'; return; }
  stateBox.textContent='جاري التحقق...';
  try{
    const res = await fetch('/api/verify/' + token);
    if(!res.ok) throw new Error('لم يتم العثور على الشهادة');
    const rec = await res.json();
    // populate card
    dataCard.innerHTML = `
      <div class="row"><div class="k">اسم العميل</div><div class="v">${rec.clientName}</div></div>
      <div class="row"><div class="k">الموديل</div><div class="v">${rec.model}</div></div>
      <div class="row"><div class="k">الرقم التسلسلي</div><div class="v">${rec.serial}</div></div>
      <div class="row"><div class="k">تاريخ الشراء</div><div class="v">${rec.purchaseDate}</div></div>
      <div class="row"><div class="k">تاريخ الانتهاء</div><div class="v">${rec.expiryDate}</div></div>
    `;
    const today = new Date();
    const expiry = new Date(rec.expiryDate);
    if (today <= expiry) {
      stateBox.style.background='linear-gradient(90deg,#e6ffef,#e6f8ff)'; stateBox.style.color='#064e3b';
      stateBox.textContent = '✔ الجهاز داخل فترة الضمان — ساري حتى ' + rec.expiryDate;
    } else {
      stateBox.style.background='linear-gradient(90deg,#ffdede,#fff0f0)'; stateBox.style.color='#7f1d1d';
      stateBox.textContent = '❌ الجهاز خارج فترة الضمان — انتهى في ' + rec.expiryDate;
    }
    dataCard.style.display='block';
    termsBox.style.display='block';
    termsBox.innerHTML = `<h3>شروط وأحكام الضمان</h3><p>مدة الضمان: ثلاثة أشهر... (انظر الشروط)</p>`;
    actions.style.display='flex';
    openHtml.href = `${rec.clientName} - ${rec.model} - certificate.html`;
    document.getElementById('downloadFiles').addEventListener('click', ()=> {
      // ask server to regenerate QR then client builds PDFs (for simplicity we just open the certificate.html if exists)
      window.location.href = `/verify.html?token=${token}#download`;
    });
  }catch(e){
    stateBox.textContent = 'خطأ: ' + e.message;
  }
}
window.addEventListener('DOMContentLoaded', init);
