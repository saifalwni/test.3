import { getSession, logout } from './auth.js';
import { renderOrLoadCustomerQRCode } from './qr.js';
import { customers_selectById } from '../supabaseStore.js';


async function renderDashboard(){
  const session = getSession();

  if(!session){
    window.location.href = 'loyalty_login.html';
    return;
  }

  // Always read live customer state from Supabase.
  const customer = await customers_selectById(session.customerId);

  document.getElementById('welcome-name').textContent = customer?.firstName || session.firstName || '';
  document.getElementById('customer-id').textContent = customer?.customerId || session.customerId || '';

  const target = Number(customer?.rewardTarget ?? session.rewardTarget ?? customer?.rewardtarget ?? 0);
  const count = Number(customer?.coffeeCount ?? session.coffeeCount ?? 0);

  const totalCoffeeCount = Number(customer?.totalCoffeeCount ?? session.totalCoffeeCount ?? 0);
  const lastVisit = customer?.lastScan || customer?.lastvisit || '';

  const progressText = document.getElementById('coffee-progress');
  const remaining = Math.max(0, target - count);

  if(progressText) progressText.textContent = `${count} / ${target}`;

  // Last Coffee Added (derived from lastVisit)
  const lastCoffeeAddedEl = document.getElementById('last-coffee-added');
  if(lastCoffeeAddedEl) lastCoffeeAddedEl.textContent = lastVisit ? new Date(lastVisit).toLocaleString() : '—';

  document.getElementById('coffee-progress').textContent = `${count} / ${target}`;


  const remainingEl = document.getElementById('coffee-remaining');
  if(remainingEl) remainingEl.textContent = String(remaining);

  const fill = document.getElementById('coffee-progress-fill');
  const bar = document.querySelector('.progress-bar');
  const pct = target > 0 ? Math.max(0, Math.min(100, (count/target)*100)) : 0;
  if(fill) fill.style.width = pct.toFixed(0) + '%';
  if(bar){
    bar.setAttribute('aria-valuenow', String(count));
    bar.setAttribute('aria-valuemax', String(target));
  }

  document.getElementById('account-status').textContent = session.accountStatus || '';

  // Personal QR membership header fields
  const nameEl = document.getElementById('personal-qr-name');
  if(nameEl) nameEl.textContent = session.firstName || '';

  const memberIdEl = document.getElementById('personal-qr-member-id');
  if(memberIdEl) memberIdEl.textContent = session.customerId || '';

  // Points & level are optional (derived if present in session)
  const pointsEl = document.getElementById('personal-qr-points');
  if(pointsEl) pointsEl.textContent = String(session.points ?? 0);

  const levelEl = document.getElementById('personal-qr-level');
  if(levelEl){
    const lvl = session.membershipLevel || session.level || '';
    levelEl.textContent = lvl || 'Bronze';
  }

  const progressTextEl = document.getElementById('personal-qr-progress-text');
  if(progressTextEl) progressTextEl.textContent = `${count} / ${target}`;

  // Personal QR Code (Phase 3)
  renderOrLoadCustomerQRCode(session.customerId);
}


function bindLogout(){
  const btn = document.getElementById('logout-btn');
  if(!btn) return;
  btn.addEventListener('click', ()=>{
    logout();
    window.location.href = 'loyalty_login.html';
  });
}

function bindPersonalQrActions(){
  // Most QR actions are wired by loyalty/qr.js where the QR image is available.
  // Here we only update Last Updated text and keep behavior stable.
  const lastUpdatedEl = document.getElementById('personal-qr-last-updated');
  if(lastUpdatedEl){
    const now = new Date();
    lastUpdatedEl.textContent = `Last Updated: ${now.toLocaleString()}`;
  }
}

(function boot(){
  // Listen for admin scanner updates so the customer dashboard refreshes automatically.
  window.addEventListener('loyalty-customer-updated', ()=>{
    try{
      renderDashboard();
    }catch(e){}
  });

  renderDashboard();
  bindLogout();
  bindPersonalQrActions();
})();




