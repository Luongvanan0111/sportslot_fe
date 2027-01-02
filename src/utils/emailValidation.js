/**
 * Bộ kiểm tra định dạng email chuẩn quốc tế (RFC 5321 / RFC 5322 / RFC 1035 / ICANN TLD)
 * kết hợp chặn lỗi gõ nhầm tên miền phổ biến (gmal.com, gmai.com, yaho.com, outlok.com...)
 * với 1 hàm validator và 1 thông điệp lỗi duy nhất, đồng bộ 100% với Backend.
 */

export const INVALID_EMAIL_FORMAT_MSG =
  'Invalid email format. Please enter a valid email address.';

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\x00-\x1f\x7f]/;
const LOCAL_PART_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_REGEX = /^(?:[a-z]{2,63}|xn--[a-z0-9]{1,59})$/;
const DISALLOWED_TLDS = new Set([
  'local',
  'localhost',
  'internal',
  'invalid',
  'test',
  'arpa',
  'home',
  'lan',
]);

const MISSPELLED_DOMAINS = new Set([
  'gmai.com',
  'gmial.com',
  'gamil.com',
  'gnail.com',
  'gmali.com',
  'gmal.com',
  'gmaill.com',
  'gamail.com',
  'gmaul.com',
  'gmsil.com',
  'gmail.con',
  'gmail.co',
  'gmail.cm',
  'gmail.comm',
  'gmail.om',
  'gmail.cim',
  'gmail.vom',
  'gmail.xom',
  'gmail.vn',
  'gmail.com.vn',
  'googlemai.com',
  'googlemial.com',
  'yaho.com',
  'yhoo.com',
  'yaoo.com',
  'yahho.com',
  'yahoo.con',
  'yahoo.co',
  'yahoo.cm',
  'hotmial.com',
  'hotmal.com',
  'hotmai.com',
  'hotamil.com',
  'hotmail.con',
  'hotmail.co',
  'outlok.com',
  'outllok.com',
  'outook.com',
  'outloook.com',
  'outlook.con',
  'outlook.co',
  'iclod.com',
  'icoud.com',
  'icluod.com',
  'icloud.con',
  'protonmial.com',
  'protonmal.com',
  'fpt.edu.v',
  'fpt.ed.vn',
]);

const MAJOR_EMAIL_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'protonmail.com',
  'fpt.edu.vn',
];

const KNOWN_VALID_DOMAINS = new Set([
  ...MAJOR_EMAIL_DOMAINS,
  'live.com',
  'me.com',
  'msn.com',
  'aol.com',
  'mail.com',
  'ymail.com',
  'zoho.com',
  'gmx.com',
  'proton.me',
  'yandex.com',
  'fastmail.com',
  'yahoo.com.vn',
  'outlook.com.vn',
  'example.com',
  'sportslot.vn',
]);

function isDamerauLevenshteinOne(a, b) {
  if (a === b) return false;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;

  let i = 0;
  while (i < lenA && i < lenB && a[i] === b[i]) {
    i += 1;
  }

  if (lenA === lenB) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    if (i + 1 < lenA && a[i] === b[i + 1] && a[i + 1] === b[i]) {
      return a.slice(i + 2) === b.slice(i + 2);
    }
    return false;
  }

  if (lenA < lenB) {
    return a.slice(i) === b.slice(i + 1);
  }
  return a.slice(i + 1) === b.slice(i);
}

function isMisspelledMajorDomain(domain) {
  if (KNOWN_VALID_DOMAINS.has(domain)) return false;
  if (MISSPELLED_DOMAINS.has(domain)) return true;
  return MAJOR_EMAIL_DOMAINS.some((major) =>
    isDamerauLevenshteinOne(domain, major)
  );
}

/**
 * Kiểm tra định dạng email chuẩn quốc tế + chặn lỗi gõ nhầm tên miền phổ biến.
 * Trả về '' nếu hợp lệ, hoặc INVALID_EMAIL_FORMAT_MSG nếu sai định dạng.
 */
export function validateInternationalEmail(rawEmail) {
  if (typeof rawEmail !== 'string' || CONTROL_CHAR_REGEX.test(rawEmail)) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  const clean = rawEmail.trim().toLowerCase();
  if (!clean || clean.length > 254 || /\s/.test(clean)) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  const parts = clean.split('@');
  if (parts.length !== 2) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  const [localPart, domain] = parts;
  if (
    localPart.length < 1 ||
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !LOCAL_PART_REGEX.test(localPart)
  ) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  if (
    domain.length < 1 ||
    domain.length > 253 ||
    domain.startsWith('.') ||
    domain.endsWith('.') ||
    domain.includes('..')
  ) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  const labels = domain.split('.');
  if (labels.length < 2) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  for (const label of labels) {
    if (!DOMAIN_LABEL_REGEX.test(label)) {
      return INVALID_EMAIL_FORMAT_MSG;
    }
  }

  const tld = labels[labels.length - 1];
  if (!TLD_REGEX.test(tld) || DISALLOWED_TLDS.has(tld)) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  if (isMisspelledMajorDomain(domain)) {
    return INVALID_EMAIL_FORMAT_MSG;
  }

  return '';
}
