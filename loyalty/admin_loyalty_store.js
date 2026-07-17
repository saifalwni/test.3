import {
  customers_selectAll,
  loyalty_history_insert,
  loyalty_notifications_insert,
  customers_updateCoffeeProgress
} from '../supabaseStore.js';

// Loyalty scanner data adapter.
// Module 2: all loyalty history / points / progress are persisted to Supabase.

export function loadDB(){
  // Kept for compatibility; controller should not rely on this for loyalty.
  return { customers: [] };
}

export function saveDB(){
  // No-op. Customers and loyalty data are stored in Supabase.
}

export function getCustomers(db){
  return (db && Array.isArray(db.customers)) ? db.customers : [];
}

export async function getCustomersFromSupabase(){
  return customers_selectAll();
}

export async function getCustomerById(customerId){
  const customers = await customers_selectAll();
  return (customers || []).find(c => String(c.customerId) === String(customerId));
}

export function validateCustomerForScanning(customer) {
  if (!customer) return { ok: false, message: 'Invalid customer.' };

  const status = String(customer.accountStatus || '').toLowerCase();
  if (status === 'deleted') return { ok: false, message: 'This customer was deleted.' };
  if (status === 'disabled' || status === 'inactive') return { ok: false, message: 'This customer account is disabled.' };

  if (!customer.customerId) return { ok: false, message: 'Invalid customer data.' };

  return { ok: true };
}

export function decodeCustomerIdFromQrPayload(payload) {
  const str = String(payload || '').trim();
  if (!str) return null;
  return str;
}

export class LoyaltyAdminStorage {
  async getDB(){
    const customers = await customers_selectAll();
    return { customers };
  }

  saveDB(){
    // No-op.
  }


  async appendEvent({ type, payload = {}, cashier = '', customerId = null }){
    return loyalty_history_insert({
      type,
      customerId,
      cashier,
      payload
    });
  }

  async pushNotification({ kind, message, relatedCustomerId = null }){
    return loyalty_notifications_insert({
      kind,
      message,
      relatedCustomerId
    });
  }

  async updateCoffeeProgress({ customerId, progressBefore, progressAfter, rewardTarget }){
    return customers_updateCoffeeProgress({
      customerId,
      progressBefore,
      progressAfter,
      rewardTarget
    });
  }
}


