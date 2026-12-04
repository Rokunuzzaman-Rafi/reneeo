/**
 * partnerAuth.ts
 * Manages unique access passwords and isolated session authentication
 * for dedicated Supplier and Shipping Agent external portals.
 */

export function generateUniquePartnerPassword(
  partnerType: 'supplier' | 'agent',
  partnerName?: string
): string {
  const typeCode = partnerType === 'supplier' ? 'SUP' : 'AGT';
  const cleanName = (partnerName || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase();
  const slug = cleanName.length >= 3 ? cleanName : typeCode;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RN-${typeCode}-${slug}-${rand}`;
}

export function getPartnerPassword(
  partnerType: 'supplier' | 'agent',
  partnerId: string,
  partnerName?: string
): string {
  if (typeof window === 'undefined') return 'RN-SECURE-PASS';
  const storageKey = `reneoo_partner_pwd_${partnerId}`;
  const existing = localStorage.getItem(storageKey);
  if (existing && existing.trim().length > 0) {
    return existing;
  }
  const newPass = generateUniquePartnerPassword(partnerType, partnerName);
  localStorage.setItem(storageKey, newPass);
  return newPass;
}

export function setPartnerPassword(partnerId: string, newPassword: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(`reneoo_partner_pwd_${partnerId}`, newPassword);
  }
}

export function isPartnerAuthenticated(partnerId: string): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(`reneoo_partner_auth_${partnerId}`) === 'true';
}

export function setPartnerAuthenticated(partnerId: string, isAuthenticated: boolean): void {
  if (typeof window === 'undefined') return;
  const key = `reneoo_partner_auth_${partnerId}`;
  if (isAuthenticated) {
    sessionStorage.setItem(key, 'true');
  } else {
    sessionStorage.removeItem(key);
  }
}

export function verifyPartnerPassword(
  partnerType: 'supplier' | 'agent',
  partnerId: string,
  inputPassword: string,
  partnerName?: string
): boolean {
  const expected = getPartnerPassword(partnerType, partnerId, partnerName);
  return inputPassword.trim() === expected.trim();
}
