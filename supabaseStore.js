import { supabase } from './supabaseClient.js';

function firstRow(row) {
  return row && Array.isArray(row) ? row[0] : row;
}

function toISODateTimeMaybe(v) {
  // Keep whatever the DB already has; only normalize if needed.
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// ---- Generic helpers ----
async function selectAll(table) {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw error;
  return data || [];
}

async function selectOne(table, filter) {
  const { data, error } = await supabase.from(table).select('*').match(filter).limit(1);
  if (error) throw error;
  return (data && data.length ? data[0] : null);
}

async function insertOne(table, row) {
  const { data, error } = await supabase.from(table).insert(row).select('*').limit(1);
  if (error) throw error;
  return data && data.length ? data[0] : null;
}

async function upsertOne(table, match, row) {
  // Use upsert with unique constraint if it exists; otherwise this may fail.
  const { data, error } = await supabase.from(table).upsert({ ...match, ...row }).select('*').limit(1);
  if (error) throw error;
  return data && data.length ? data[0] : null;
}

async function updateWhere(table, match, patch) {
  const { data, error } = await supabase.from(table).update(patch).match(match).select('*');
  if (error) throw error;
  return data || [];
}

async function deleteWhere(table, match) {
  const { data, error } = await supabase.from(table).delete().match(match).select('*');
  if (error) throw error;
  return data || [];
}

// ---- Compatibility adapter: Supabase row -> original LocalStorage customer object ----
function mapCustomerRowToLegacyCustomer(row){
  if(!row) return null;
  // Supabase schema is lowercase.
  return {
    customerId: row.customerid,
    firstName: row.firstname,
    lastName: row.lastname,
    phoneNumber: row.phonenumber,
    email: row.email,
    qrCode: row.qrcode,
    coffeeCount: row.coffeecount,
    totalCoffeeCount: row.totalcoffeecount,
    loyaltyPoints: row.loyaltypoints,
    membershipLevel: row.membershiplevel,
    accountStatus: row.accountstatus,
    createdAt: row.createdat,
    updatedAt: row.updatedat,
    password: row.password
  };
}

// ---- Customers ----
export async function customers_selectAll() {
  const rows = await selectAll('customers');
  return rows.map(mapCustomerRowToLegacyCustomer);
}

export async function customers_selectById(customerId) {
  const row = await selectOne('customers', { customerid: String(customerId) });
  return mapCustomerRowToLegacyCustomer(row);
}

export async function customers_insert(customer) {
  // Accept legacy object shape and write to lowercase DB columns.
  const row = {
    customerid: String(customer.customerId ?? customer.id),
    firstname: customer.firstName ?? '',
    lastname: customer.lastName ?? '',
    phonenumber: customer.phoneNumber ?? '',
    email: customer.email ?? '',
    qrcode: customer.qrCode ?? '',
    password: customer.password ?? '',
    coffeecount: Number(customer.coffeeCount ?? 0),
    totalcoffeecount: Number(customer.totalCoffeeCount ?? 0),
    loyaltypoints: Number(customer.loyaltyPoints ?? 0),
    membershiplevel: customer.membershipLevel ?? 'Standard',
    accountstatus: customer.accountStatus ?? 'Active',
    createdat: customer.createdAt ?? new Date().toISOString(),
    updatedat: customer.updatedAt ?? new Date().toISOString()
  };

  const inserted = await insertOne('customers', row);
  return mapCustomerRowToLegacyCustomer(inserted);
}

export async function customers_update(customerId, patch) {
  // legacy patch may still be camelCase; map supported fields only.
  const patchRow = {};
  if(patch.firstName !== undefined) patchRow.firstname = patch.firstName;
  if(patch.lastName !== undefined) patchRow.lastname = patch.lastName;
  if(patch.phoneNumber !== undefined) patchRow.phonenumber = patch.phoneNumber;
  if(patch.email !== undefined) patchRow.email = patch.email;
  if(patch.qrCode !== undefined) patchRow.qrcode = patch.qrCode;
  if(patch.password !== undefined) patchRow.password = patch.password;
  if(patch.coffeeCount !== undefined) patchRow.coffeecount = Number(patch.coffeeCount);
  if(patch.totalCoffeeCount !== undefined) patchRow.totalcoffeecount = Number(patch.totalCoffeeCount);
  if(patch.loyaltyPoints !== undefined) patchRow.loyaltypoints = Number(patch.loyaltyPoints);
  if(patch.membershipLevel !== undefined) patchRow.membershiplevel = patch.membershipLevel;
  if(patch.accountStatus !== undefined) patchRow.accountstatus = patch.accountStatus;
  if(patch.createdAt !== undefined) patchRow.createdat = patch.createdAt;
  if(patch.updatedAt !== undefined) patchRow.updatedat = patch.updatedAt;

  const rows = await updateWhere('customers', { customerid: String(customerId) }, patchRow);
  return mapCustomerRowToLegacyCustomer(rows[0] || null);
}


// ---- Loyalty ----
// Back-compat aliases (older modules may still call loyalty_events_*)
export const loyalty_events_selectAll = loyalty_history_selectAll;
export const loyalty_events_insert = loyalty_history_insert;

// loyalty_points/current_coffees/total_coffees/membership_level are represented in `customers`
// via fields: coffeeCount (current), totalCoffees (optional), rewardTarget, membershipLevel (optional)
//
// Every operation is stored in `loyalty_history` table.

export async function loyalty_history_selectAll() {
  // Expect columns: id, type, customerId, cashier, payload(jsonb), ts
  const { data, error } = await supabase.from('loyalty_history').select('*');
  if (error) throw error;
  return data || [];
}

export async function loyalty_history_insert(evt) {
  const { data, error } = await supabase.from('loyalty_history').insert({
    type: evt.type,
    customerid: evt.customerId != null ? String(evt.customerId) : null,
    cashier: evt.cashier ?? '',
    payload: evt.payload ?? {},
    ts: evt.ts || new Date().toISOString()
  }).select('*').limit(1);
  if (error) throw error;
  return data && data.length ? data[0] : null;
}

export async function loyalty_history_selectByCustomerId(customerId) {
  const list = await loyalty_history_selectAll();
  return (list || []).filter(e => String(e.customerid ?? e.customerId) === String(customerId));
}


export async function loyalty_notifications_selectAll() {
  return selectAll('loyalty_notifications');
}

export async function loyalty_notifications_insert(n) {
  return insertOne('loyalty_notifications', {
    ...n,
    relatedCustomerId: n.relatedCustomerId != null ? String(n.relatedCustomerId) : null,
    kind: n.kind ?? '',
    message: n.message ?? '',
    ts: n.ts || new Date().toISOString()
  });
}

export async function loyalty_notifications_deleteWhere(match) {
  return deleteWhere('loyalty_notifications', match);
}

export async function customers_updateCoffeeProgress({ customerId, progressBefore, progressAfter, rewardTarget }) {
  // Keep existing behavior:
  // - coffeeCount = progressAfter (current)
  // - membershipLevel can be derived or persisted if schema has it.
  const target = Number(rewardTarget ?? 6);
  const count = Number(progressAfter ?? 0);
  const updates = {
    coffeeCount: count,
    lastScan: new Date().toISOString()
  };

  // Derive membership level if the column exists; safe if column doesn't exist would error.
  // We'll only set known common fields if present in DB schema is assumed.
  // Legacy code expects membershipLevel; map it into the real DB column name.
  updates.membershiplevel = count >= target ? 'Premium' : 'Standard';
  // Legacy expects also to store lastScan.
  updates.lastScan = updates.lastScan;

  const { data, error } = await supabase.from('customers').update({
    coffeecount: updates.coffeecount ?? count,
    lastScan: updates.lastScan ?? new Date().toISOString(),
    membershiplevel: updates.membershiplevel
  }).eq('customerid', String(customerId)).select('*').limit(1);

  if (error) throw error;
  return data && data.length ? data[0] : null;
}

// ---- Reports / other modules (placeholders; will be implemented next) ----


