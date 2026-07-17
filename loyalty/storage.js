// Loyalty module (Module 5)
// Supabase-backed adapter for scanner events and customer coffee progress.

import {
  customers_selectAll,
  loyalty_history_insert,
  loyalty_notifications_insert,
  customers_updateCoffeeProgress
} from '../supabaseStore.js';

// Kept for compatibility with older code paths (not used by Module 5 controller).
export function loadDB(){
  return { customers: [] };
}

export function saveDB(){
  // No-op: loyalty data is stored in Supabase.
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
    // Inserts a row into loyalty_history.
    return loyalty_history_insert({
      type,
      customerId,
      cashier,
      payload
    });
  }

  async pushNotification({ kind, message, relatedCustomerId = null }){
    // Inserts a row into loyalty_notifications.
    return loyalty_notifications_insert({
      kind,
      message,
      relatedCustomerId
    });
  }

  async updateCoffeeProgress({ customerId, progressBefore, progressAfter, rewardTarget }){
    // Updates customer's coffee progress via supabaseStore.js only.
    return customers_updateCoffeeProgress({
      customerId,
      progressBefore,
      progressAfter,
      rewardTarget
    });
  }
}



