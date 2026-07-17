// QR functionality - Phase 3 (Personal QR Code System)
// Implements customer personal QR code rendering ONLY.
// No QR scanning and no QR generation at runtime.

function $(sel){ return document.querySelector(sel); }

function ensureQRContainer(){
  const containerId = 'personal-qr-container';
  let el = document.getElementById(containerId);
  if(!el){
    // If markup is missing, avoid breaking the dashboard.
    return null;
  }
  return el;
}

function getPersonalCustomerQRCodeValue(){
  // QR string value (payload) should come from Supabase customer.qrCode.
  // Must contain only the unique customerId.
  // NOTE: This function is used only to render the QR image.
  return (document.getElementById('personal-qr-value')?.textContent || '').trim();
}


function generateRealQRCodeDataURL(text){
  // High-resolution, scannable QR generation.
  // Do NOT change QR payload format; only generate a PNG for the stable payload.
  // Use a compact QR generator if available; otherwise fall back to a simple (non-QR) placeholder.

  const payload = String(text || '');

  // Preferred: dynamically import a QR generator library (keeps payload unchanged).
  // We use `qrcode` when available via bundler/cdn; if not, fallback.
  return new Promise((resolve)=>{
    // Try to use global `QRCode` libraries first (if present).
    try{
      if(window && window.QRCode && typeof window.QRCode === 'function'){
        // qrcodejs renders to DOM/canvas; we attempt canvas extraction.
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        // Create an offscreen container for qrcodejs.
        const wrap = document.createElement('div');
        wrap.style.position='absolute';
        wrap.style.left='-99999px';
        wrap.style.top='-99999px';
        document.body.appendChild(wrap);
        wrap.innerHTML = '';

        // qrcodejs API varies; best-effort.
        const qr = new window.QRCode(wrap, {
          text: payload,
          width: 860,
          height: 860,
          correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.H : 1
        });

        // Wait a tick for DOM render.
        setTimeout(()=>{
          try{
            const img = wrap.querySelector('img');
            if(img && img.src){
              document.body.removeChild(wrap);
              resolve(img.src);
              return;
            }
            const c = wrap.querySelector('canvas');
            if(c){
              document.body.removeChild(wrap);
              resolve(c.toDataURL('image/png'));
              return;
            }
          }catch(e){}
          document.body.removeChild(wrap);
          resolve(null);
        }, 50);
        return;
      }
    }catch(e){}

    // If global library not available, try a minimal embedded QR algorithm via dynamic import.
    // If import fails, we use a non-scannable placeholder.
    (async ()=>{
      try{
        const mod = await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');
        const QRCodeLib = mod.default || mod;
        const dataUrl = await QRCodeLib.toDataURL(payload, {
          width: 1024,
          margin: 4, // quiet zone preserved
          errorCorrectionLevel: 'H',
          color: { dark: '#111315', light: '#ffffff' }
        });
        resolve(dataUrl);
      }catch(e){
        const canvas = document.createElement('canvas');
        canvas.width = 1024; canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle = '#111315';
        ctx.font = 'bold 44px Inter, Segoe UI, Roboto, Arial';
        const s = payload;
        ctx.fillText((s.length>18? s.slice(0,18)+'…':s) || '-', 70, 520);
        // non-QR placeholder border
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 10;
        ctx.strokeRect(60, 60, 904, 904);
        resolve(canvas.toDataURL('image/png'));
      }
    })();
  });
}


async function ensureCustomerQRCodeValue(customerId){
  // Requirement: QR payload value comes ONLY from customers.qrCode in Supabase.
  // If missing, generate once and persist to Supabase; then reuse it.
  // IMPORTANT: we do not use LocalStorage for QR.

  const customer = await customers_selectById(customerId);
  const existing = customer && customer.qrCode ? String(customer.qrCode) : '';
  if(existing) return existing;

  // Generate stable payload (same format as already used by app: customerId only)
  const generated = String(customerId);

  // Persist it once.
  // Use supabaseStore.js only (no other storage).
  await customers_update(customerId, { qrCode: generated });
  return generated;
}


function getOrBuildQRDataURL(){

  // Phase 3 requirement says: QR must never change unless account is deleted.
  // We therefore derive it from the stable customer.qrCode value fetched from Supabase.
  // Rendering happens here; refreshing does not create a new logical payload.


  const value = getPersonalCustomerQRCodeValue();
  const container = ensureQRContainer();
  if(!container) return null;

  // If there is an existing QR image, keep it.
  const existingImg = container.querySelector('img[data-personal-qr="1"]');
  if(existingImg) return existingImg.src;

  const dataUrlPromise = generateRealQRCodeDataURL(value);

  Promise.resolve(dataUrlPromise).then((dataUrl)=>{
    if(!dataUrl) return;

    // Preserve quiet zone by relying on QR generator margin.
    // Ensure large size without stretching.
    container.innerHTML = `<div style="display:flex;justify-content:center;align-items:center;">
      <img data-personal-qr="1" src="${dataUrl}" alt="Personal QR Code" style="width:280px;max-width:100%;height:auto;" />
    </div>`;

    const img = container.querySelector('img[data-personal-qr="1"]');
    if(!img) return;

    img.addEventListener('click', ()=>{
      const overlay = document.createElement('div');
      overlay.className = 'qr-modal-overlay';
      overlay.setAttribute('role','dialog');
      overlay.setAttribute('aria-modal','true');
      overlay.innerHTML = `<div class="qr-modal">`+
        `<img src="${dataUrl}" alt="Personal QR Code (enlarged)"/>`+
        `<div class="qr-modal-actions"><button class="btn" type="button">Close</button></div>`+
      `</div>`;
      document.body.appendChild(overlay);
      const closeBtn = overlay.querySelector('button.btn');
      const remove = ()=>{ overlay.remove(); };
      closeBtn?.addEventListener('click', remove);
      overlay.addEventListener('click', (e)=>{ if(e.target===overlay) remove(); });
    });
  });

  return dataUrlPromise;
}


import { customers_selectById, customers_update } from '../supabaseStore.js';


export async function renderOrLoadCustomerQRCode(customerId){
  // Load/ensure QR payload from Supabase only.
  const payloadEl = document.getElementById('personal-qr-value');
  if(!payloadEl) return;

  const qrValue = await ensureCustomerQRCodeValue(customerId);
  payloadEl.textContent = qrValue;

  // Render QR (no payload changes): use the Supabase value we just set.
  getOrBuildQRDataURL();




  // Bind click-to-enlarge + download/print/copy if markup exists.
  const container = ensureQRContainer();
  if(!container) return;

  // Download
  const downloadBtn = document.getElementById('personal-qr-download');
  if(downloadBtn){
    downloadBtn.onclick = null;
    downloadBtn.addEventListener('click', ()=>{
      const qrImg = container.querySelector('img[data-personal-qr="1"]');
      if(!qrImg) return;
      const link = document.createElement('a');
      link.href = qrImg.src;
      link.download = `loyalty-qr-${customerId}.png`;
      link.click();
    });
  }

  // Print
  const printBtn = document.getElementById('personal-qr-print');
  if(printBtn){
    printBtn.onclick = null;
    printBtn.addEventListener('click', ()=>{
      const qrImg = container.querySelector('img[data-personal-qr="1"]');
      if(!qrImg) return;
      const w = window.open('', '_blank');
      w.document.write('<html><head><title>Personal QR</title></head><body style="margin:0;display:flex;justify-content:center;align-items:center;height:100vh;">');
      w.document.write(`<img src="${qrImg.src}" alt="Personal QR" style="max-width:320px;width:320px;height:auto;"/>`);
      w.document.write('</body></html>');
      w.document.close();
      w.focus();
      w.print();
    });
  }

  // Copy member id
  const copyBtn = document.getElementById('personal-qr-copy');
  if(copyBtn){
    copyBtn.onclick = null;
    copyBtn.addEventListener('click', async ()=>{
      try{
        const memberId = String(customerId || '').trim();
        await navigator.clipboard.writeText(memberId);
      }catch(e){
        // Fallback
        const ta = document.createElement('textarea');
        ta.value = String(customerId || '');
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
    });
  }

  // Regenerate: re-render the same payload (does not change QR data)
  const regenBtn = document.getElementById('personal-qr-regenerate');
  if(regenBtn){
    regenBtn.onclick = null;
    regenBtn.addEventListener('click', ()=>{
      const existingImg = container.querySelector('img[data-personal-qr="1"]');
      if(existingImg) existingImg.remove();
      container.querySelector('.qr-fallback')?.remove();
      container.innerHTML = '<div class="qr-fallback" style="padding:18px 12px">Loading QR…</div>';
      getOrBuildQRDataURL();
      bindLastUpdated();
    });
  }

  function bindLastUpdated(){
    const lastUpdatedEl = document.getElementById('personal-qr-last-updated');
    if(lastUpdatedEl){
      lastUpdatedEl.textContent = `Last Updated: ${new Date().toLocaleString()}`;
    }
  }

  // Initial last updated
  bindLastUpdated();
}


