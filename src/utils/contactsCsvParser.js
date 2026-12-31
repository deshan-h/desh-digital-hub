import { validateTextLkPhone, getPhoneCompareKey } from '../services/smsService.js';

/**
 * RFC-4180 compliant CSV parser supporting UTF-8 BOM, quoted fields,
 * escaped quotes (""), and CRLF/LF line endings.
 */
export function parseCsvRows(csvText = '') {
  const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(current);
      current = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => String(cell || '').trim() !== ''));
}

/**
 * Strip emojis, copyright/trademark/misc symbols (©, ★, ♥, etc.), control chars, and stray punctuation
 * from contact names while preserving Latin, Sinhala, Tamil letters & combining vowel marks.
 */
export function cleanImportedContactName(rawName = '', { trimEdges = true } = {}) {
  const original = String(rawName || '');
  if (!original.trim()) return '';
  const cleaned = original
    .replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|[\u{1F3FB}-\u{1F3FF}]|\uFE0E|\uFE0F|\u200D|\u20E3/gu, ' ')
    .replace(/[\p{S}\p{C}]/gu, ' ')
    .replace(/[^\p{L}\p{M}\p{N}\s.'’&/()-]/gu, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ');

  if (!trimEdges) {
    return cleaned.replace(/^[.&/()'\s-]+/, '');
  }

  return cleaned
    .trim()
    .replace(/^[.&/()'\s-]+/, '')
    .replace(/[&/('\s-]+$/, '')
    .trim();
}

/**
 * Normalize a phone string extracted from Google Contacts CSV to Text.lk format (e.g. `94712345678`).
 * Splits `:::` / `;` multi-value cells and validates against Text.lk format rules.
 */
export function normalizeImportedPhone(rawPhone = '') {
  const candidates = String(rawPhone || '')
    .split(/:::|;|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const candidate of candidates) {
    const check = validateTextLkPhone(candidate, { required: true });
    if (check.valid) {
      return check.formatted;
    }
  }

  return '';
}

/**
 * Extract canonical comparable phone key (94XXXXXXXXX for LK or full digits) for duplicate matching.
 */
export function getPhoneMatchKey(phone = '') {
  return getPhoneCompareKey(phone);
}

const getFirstNonEmpty = (record, keys) => {
  for (const key of keys) {
    const val = String(record[key] || '').trim();
    if (val) return val;
  }
  return '';
};

const joinNameParts = (record, keys) =>
  keys
    .map((k) => String(record[k] || '').trim())
    .filter(Boolean)
    .join(' ')
    .trim();

/**
 * Parse Google Contacts CSV (or generic Name/Phone CSV) into clean `{ name, phone, area }` entries.
 */
export function extractGoogleContacts(csvText = '') {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return { contacts: [], skippedCount: 0, totalRows: 0, error: 'CSV file has no contact rows.' };
  }

  const headers = rows[0].map((h) => String(h || '').trim().toLowerCase());
  const dataRows = rows.slice(1);
  const contacts = [];
  let skippedCount = 0;

  for (let idx = 0; idx < dataRows.length; idx += 1) {
    const values = dataRows[idx];
    const record = {};
    headers.forEach((header, colIdx) => {
      if (header) {
        record[header] = values[colIdx] !== undefined ? values[colIdx] : '';
      }
    });

    // Build Name: Google CSV (`Name` or `First/Middle/Last` or `Given/Additional/Family`) or generic CSV
    let rawName = getFirstNonEmpty(record, [
      'name',
      'full name',
      'customer name',
      'display name'
    ]);

    if (!rawName) {
      rawName = joinNameParts(record, ['first name', 'middle name', 'last name']);
    }
    if (!rawName) {
      rawName = joinNameParts(record, ['given name', 'additional name', 'family name']);
    }
    if (!rawName) {
      rawName = getFirstNonEmpty(record, [
        'file as',
        'nickname',
        'organization name',
        'organization 1 - name',
        'company'
      ]);
    }

    const name = cleanImportedContactName(rawName);
    const nameCleaned = Boolean(rawName) && name !== rawName;

    // Extract up to 2 distinct valid Text.lk phone numbers across all phone columns & multi-value cells
    const phoneFields = [
      'phone 1 - value',
      'phone 2 - value',
      'phone 3 - value',
      'phone 4 - value',
      'mobile phone',
      'mobile',
      'phone number',
      'phone',
      'phone number 2',
      'phone 2',
      'secondary phone',
      'alt phone',
      'whatsapp',
      'home phone',
      'business phone',
      'other phone'
    ];

    const validPhones = [];
    const seenValidKeys = new Set();
    let firstRawPhone = '';
    let invalidPhoneError = '';

    for (const field of phoneFields) {
      if (!record[field]) continue;
      const rawVal = String(record[field]).trim();
      if (!rawVal) continue;
      if (!firstRawPhone) firstRawPhone = rawVal;

      const parts = rawVal
        .split(/:::|;|\n|,|\||\//)
        .map((p) => p.trim())
        .filter(Boolean);

      for (const part of parts) {
        const check = validateTextLkPhone(part, { required: true });
        if (check.valid) {
          const k = getPhoneCompareKey(check.formatted);
          if (k && !seenValidKeys.has(k)) {
            seenValidKeys.add(k);
            validPhones.push(check.formatted);
          }
        } else if (!invalidPhoneError) {
          invalidPhoneError = check.error || 'Invalid Text.lk phone format';
        }
      }
    }

    const phone = validPhones[0] || '';
    const phone2 = validPhones[1] || '';

    const area = cleanImportedContactName(
      getFirstNonEmpty(record, [
        'address 1 - city',
        'address 1 - region',
        'city',
        'area',
        'location',
        'town'
      ])
    );

    if (!name && !firstRawPhone) {
      skippedCount += 1;
      continue;
    }

    if (!firstRawPhone) {
      skippedCount += 1;
      continue;
    }

    const finalName = name || phone || firstRawPhone;

    contacts.push({
      rowNumber: idx + 2,
      name: finalName,
      nameCleaned,
      phone: phone || firstRawPhone,
      phone2,
      phoneValid: Boolean(phone),
      phoneError: phone ? '' : invalidPhoneError,
      area
    });
  }

  return {
    contacts,
    skippedCount,
    totalRows: dataRows.length,
    error: null
  };
}
