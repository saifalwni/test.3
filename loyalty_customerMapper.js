// Centralized mapping between legacy in-code names and the current Supabase `customers` schema.
// DO NOT add DB columns; this only maps existing columns.

// DB schema (per provided):
// id, full_name, phone, email, qr_code, membership_level, loyalty_points,
// current_coffees, total_coffees, created_at, updated_at

export function splitFullName(fullName) {
  const s = String(fullName || '').trim();
  if (!s) return { firstName: '', lastName: '' };
  const parts = s.split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  const firstName = parts.slice(0, parts.length - 1).join(' ');
  const lastName = parts[parts.length - 1];
  return { firstName, lastName };
}

export function fullNameFromParts(firstName, lastName) {
  const f = String(firstName || '').trim();
  const l = String(lastName || '').trim();
  const name = (f + ' ' + l).trim();
  return name || '-';
}

export function customerId(c) {
  return c?.id;
}

export function customerPhone(c) {
  return c?.phone;
}

export function customerEmail(c) {
  return c?.email;
}

export function customerQrCode(c) {
  return c?.qr_code;
}

export function customerFirstName(c) {
  return splitFullName(c?.full_name).firstName;
}

export function customerLastName(c) {
  return splitFullName(c?.full_name).lastName;
}

// Reward target (example): membership_level decides how many coffees are needed.
// NOTE: No DB column exists for rewardTarget; we must derive.
export function rewardTargetFromMembershipLevel(membershipLevel) {
  const lvl = String(membershipLevel || '').toLowerCase();
  // Adjust mapping here if your business rules differ.
  if (lvl === 'premium') return 6;
  return 6;
}

export function currentCoffeeCount(c) {
  return Number(c?.current_coffees ?? 0) || 0;
}

export function totalCoffeeCount(c) {
  return Number(c?.total_coffees ?? 0) || 0;
}

export function setCoffeeProgressPatch({ progressBefore, progressAfter, rewardTarget }) {
  // progressAfter is current_coffees
  // loyalty_points can optionally mirror progress; only do what schema supports.
  const current = Number(progressAfter ?? 0) || 0;
  const totalDelta = Math.max(0, Number(progressAfter ?? 0) - Number(progressBefore ?? 0));
  return {
    current_coffees: current,
    total_coffees: Number.isFinite(totalDelta) ? (totalDelta < 0 ? undefined : undefined) : undefined
  };
}

