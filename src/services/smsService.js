import { SHOP_DETAILS, normalizeToInvoiceData } from './printService';

export const DEFAULT_TEXTLK_HTTP_URL = 'https://app.text.lk/api/http/';
export const DEFAULT_TEXTLK_OAUTH_URL = 'https://app.text.lk/api/v3/';
export const SMS_CONFIG_STORAGE_KEY = 'desh_sms_config';

export const DEFAULT_SMS_TEMPLATES = {
  posBill:
    '{{shopName}}\n{{title}} {{invoiceNo}} | {{date}}\nClient: {{customerName}}\n{{items}}\n{{discountLine}}Total: Rs {{total}}\n{{paymentLine}}\nThank you! Tel: {{shopPhone}}',
  dueReminder:
    '{{shopName}} - Payment Reminder\nDear {{customerName}}, you have an outstanding balance of Rs {{dueAmount}}{{overdueText}}.\nPlease settle at your earliest convenience. Thank you! Tel: {{shopPhone}}',
  repairIntake:
    '{{shopName}} - Repair Intake\nTicket: #{{ticketNo}}\nClient: {{customerName}}\nDevice: {{device}}\nIssue: {{issue}}\nEst: Rs {{estCost}} | Adv: Rs {{advancePaid}}\nDue: Rs {{balanceDue}} | Ready: {{dueDate}}\nThank you! Tel: {{shopPhone}}',
  inquiryReply:
    'Hi {{customerName}}, thank you for contacting {{shopName}} regarding your inquiry for {{service}}. How can we assist you today? Tel: {{shopPhone}}',
  customerFollowUp:
    'Hello {{customerName}}, thank you for choosing {{shopName}}! How can we assist you today? Tel: {{shopPhone}}',
  pendingOrderReady:
    '{{shopName}} - Order Ready\nHi {{customerName}}, your order ({{items}}) is ready for collection!\n{{discountLine}}Total: Rs {{total}}\nThank you! Tel: {{shopPhone}}',
  newYearWishes:
    'Happy New Year {{year}} from {{shopName}}! Wishing you & your family joy, health & success. Visit us for all PC & Digital needs. Tel: {{shopPhone}}',
  promoOffer:
    'Special Offer at {{shopName}}! Exclusive deals on Laptop Repairs, SSD/RAM Upgrades & Digital Services this week. Call {{shopPhone}}.'
};

export const SMS_TEMPLATE_FIELDS = [
  {
    key: 'posBill',
    label: 'POS, History & Repair Bill',
    area: 'POS Checkout • History • Invoice Modal • Repair Bill',
    variables: [
      'shopName',
      'title',
      'invoiceNo',
      'date',
      'customerName',
      'items',
      'discountLine',
      'total',
      'paymentLine',
      'shopPhone'
    ],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      title: 'INVOICE',
      invoiceNo: '#DDH-1042',
      date: '30 Dec 2026',
      customerName: 'Kasun Perera',
      items: '- NVMe SSD 256GB x1: Rs 12,500\n- OS Install x1: Rs 1,500',
      discountLine: 'Discount: -Rs 500\n',
      total: '13,500',
      paymentLine: 'Status: PAID IN FULL',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'dueReminder',
    label: 'Due Payment Reminder',
    area: 'Customers & Dues • Bell Notification Alerts',
    variables: ['shopName', 'customerName', 'dueAmount', 'overdueText', 'shopPhone'],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      customerName: 'Amila Silva',
      dueAmount: '4,500.00',
      overdueText: ' (5d overdue)',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'repairIntake',
    label: 'PC Repair Intake Alert',
    area: 'PC Repairs Intake Form',
    variables: [
      'shopName',
      'ticketNo',
      'customerName',
      'device',
      'issue',
      'estCost',
      'advancePaid',
      'balanceDue',
      'dueDate',
      'shopPhone'
    ],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      ticketNo: 'DESH-REP-0412',
      customerName: 'Nisansala Perera',
      device: 'Laptop - ASUS ROG G14',
      issue: 'Display issue / No power on screen',
      estCost: '12,500',
      advancePaid: '3,000',
      balanceDue: '9,500',
      dueDate: '02 Jan 2027',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'inquiryReply',
    label: 'Inquiries Reply SMS',
    area: 'Messages / Customer Inquiries Inbox',
    variables: ['shopName', 'customerName', 'service', 'shopPhone'],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      customerName: 'Sahan Fernando',
      service: 'Laptop SSD Upgrade',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'customerFollowUp',
    label: 'Customer Follow-Up SMS',
    area: 'Customer Reports & Insights',
    variables: ['shopName', 'customerName', 'shopPhone'],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      customerName: 'Kavindu Silva',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'pendingOrderReady',
    label: 'Pending Order Ready SMS',
    area: 'Navbar Pending Orders • Ready for Collection Alert',
    variables: ['shopName', 'customerName', 'items', 'discountLine', 'discount', 'total', 'shopPhone'],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      customerName: 'Kasun Perera',
      items: 'CV Typing & Color Print x2',
      discountLine: 'Discount: -Rs 200\n',
      discount: '200',
      total: '1,000',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'newYearWishes',
    label: 'New Year Wishes (Bulk SMS)',
    area: 'SMS Center • Bulk Promotional & Wishes Campaigns',
    variables: ['shopName', 'year', 'customerName', 'shopPhone'],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      year: String(new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear()),
      customerName: 'Kasun Perera',
      shopPhone: '071 998 9000'
    }
  },
  {
    key: 'promoOffer',
    label: 'Promotional Offer (Bulk SMS)',
    area: 'SMS Center • Bulk Promotional Campaigns',
    variables: ['shopName', 'customerName', 'shopPhone'],
    sampleVars: {
      shopName: 'DESH Digital Hub',
      customerName: 'Kasun Perera',
      shopPhone: '071 998 9000'
    }
  }
];

const LEGACY_PENDING_READY_TEMPLATE =
  '{{shopName}} - Order Ready\nHi {{customerName}}, your order ({{items}}) is ready for collection!\nTotal: Rs {{total}}\nThank you! Tel: {{shopPhone}}';

function mergeTemplates(customTemplates = {}) {
  const merged = { ...DEFAULT_SMS_TEMPLATES };
  if (customTemplates && typeof customTemplates === 'object') {
    Object.keys(DEFAULT_SMS_TEMPLATES).forEach((key) => {
      if (typeof customTemplates[key] === 'string' && customTemplates[key].trim()) {
        if (key === 'pendingOrderReady' && customTemplates[key].trim() === LEGACY_PENDING_READY_TEMPLATE) {
          merged[key] = DEFAULT_SMS_TEMPLATES.pendingOrderReady;
        } else {
          merged[key] = customTemplates[key];
        }
      }
    });
  }
  return merged;
}

/**
 * Interpolate `{{key}}` placeholders and tidy blank lines left by empty optional fields.
 */
export function renderSmsTemplate(templateStr, vars = {}) {
  let rendered = String(templateStr || '').replace(/\{\{(\w+)\}\}/g, (_match, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );
  rendered = rendered
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return rendered;
}

const cleanEnv = (val) => {
  if (!val) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
};

const ENV_SMS_CONFIG = {
  apiUrl: cleanEnv(import.meta.env.VITE_TEXTLK_API_URL) || DEFAULT_TEXTLK_HTTP_URL,
  oauthUrl: cleanEnv(import.meta.env.VITE_TEXTLK_OAUTH_URL) || DEFAULT_TEXTLK_OAUTH_URL,
  apiToken: cleanEnv(import.meta.env.VITE_TEXTLK_API_TOKEN),
  senderId: cleanEnv(import.meta.env.VITE_TEXTLK_SENDER_ID) || 'TextLKDemo',
  autoSendOnPos: false,
  templates: { ...DEFAULT_SMS_TEMPLATES }
};

/**
 * Ensure trailing slash is normalized cleanly when joining Text.lk endpoint paths.
 */
function buildEndpoint(baseUrl, path) {
  const normalizedBase = String(baseUrl || DEFAULT_TEXTLK_HTTP_URL).trim().replace(/\/+$/, '');
  const normalizedPath = String(path || '').replace(/^\/+/, '');
  return normalizedPath ? `${normalizedBase}/${normalizedPath}` : normalizedBase;
}

/**
 * Read cached local runtime config merged with `.env` defaults.
 */
export function getSmsConfig() {
  try {
    const raw = localStorage.getItem(SMS_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        apiUrl: cleanEnv(parsed.apiUrl) || ENV_SMS_CONFIG.apiUrl,
        oauthUrl: cleanEnv(parsed.oauthUrl) || ENV_SMS_CONFIG.oauthUrl,
        apiToken: cleanEnv(parsed.apiToken) || ENV_SMS_CONFIG.apiToken,
        senderId: cleanEnv(parsed.senderId) || ENV_SMS_CONFIG.senderId,
        autoSendOnPos: Boolean(parsed.autoSendOnPos),
        templates: mergeTemplates(parsed.templates)
      };
    }
  } catch {
    // Ignore malformed localStorage cache
  }
  return { ...ENV_SMS_CONFIG, templates: { ...DEFAULT_SMS_TEMPLATES } };
}

export function getSmsTemplates() {
  return getSmsConfig().templates || { ...DEFAULT_SMS_TEMPLATES };
}

export function saveSmsConfigLocal(config = {}) {
  const merged = {
    apiUrl: cleanEnv(config.apiUrl) || ENV_SMS_CONFIG.apiUrl,
    oauthUrl: cleanEnv(config.oauthUrl) || ENV_SMS_CONFIG.oauthUrl,
    apiToken: cleanEnv(config.apiToken) || ENV_SMS_CONFIG.apiToken,
    senderId: cleanEnv(config.senderId) || ENV_SMS_CONFIG.senderId,
    autoSendOnPos: Boolean(config.autoSendOnPos),
    templates: mergeTemplates(config.templates)
  };
  try {
    localStorage.setItem(SMS_CONFIG_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Non-blocking storage error
  }
  return merged;
}

/**
 * Load persisted SMS config from Supabase settings if available and sync localStorage cache.
 */
export async function syncSmsConfigFromDb(settingsService) {
  const current = getSmsConfig();
  if (!settingsService?.getSetting) return current;
  try {
    const cloud = await settingsService.getSetting('sms_config');
    if (cloud && typeof cloud === 'object') {
      return saveSmsConfigLocal({
        ...current,
        ...cloud,
        // Keep .env token as fallback if cloud value was left blank
        apiToken: cleanEnv(cloud.apiToken) || current.apiToken,
        senderId: cleanEnv(cloud.senderId) || current.senderId
      });
    }
  } catch {
    // Fallback gracefully to local/env config
  }
  return current;
}

export function isSmsConfigured(customConfig = null) {
  const cfg = customConfig || getSmsConfig();
  return Boolean(cfg.apiToken && cfg.senderId);
}

/**
 * Normalize single or comma-separated recipient phone numbers to Text.lk format (e.g. 94710000000).
 */
export function formatLkRecipient(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) {
    return { valid: false, formatted: '', numbers: [], error: 'Recipient phone number is required.' };
  }

  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { valid: false, formatted: '', numbers: [], error: 'Recipient phone number is required.' };
  }

  const formattedNumbers = [];
  for (const part of parts) {
    let digits = part.replace(/\D/g, '');
    if (!digits) {
      return { valid: false, formatted: '', numbers: [], error: `Invalid phone number: "${part}"` };
    }

    if (digits.startsWith('00')) {
      digits = digits.slice(2);
    }

    // Sri Lankan numbers must strictly match 10-digit local (07XXXXXXXX), 9-digit (7XXXXXXXX), or 11-digit 947XXXXXXXX
    if (digits.startsWith('0')) {
      if (!/^0[1-9]\d{8}$/.test(digits)) {
        return {
          valid: false,
          formatted: '',
          numbers: [],
          error: `Invalid Sri Lankan number "${part}". Expected 10 digits like 0719989000.`
        };
      }
      digits = `94${digits.slice(1)}`;
    } else if (digits.length === 9 && /^[1-9]/.test(digits)) {
      digits = `94${digits}`;
    } else if (digits.startsWith('94')) {
      if (!/^94[1-9]\d{8}$/.test(digits)) {
        return {
          valid: false,
          formatted: '',
          numbers: [],
          error: `Invalid Text.lk number "${part}". Expected 11 digits like 94719989000.`
        };
      }
    } else if (digits.length < 10 || digits.length > 15) {
      return {
        valid: false,
        formatted: '',
        numbers: [],
        error: `Phone number "${part}" must be a valid mobile number (e.g. 0719989000 or 94719989000).`
      };
    }

    formattedNumbers.push(digits);
  }

  return {
    valid: true,
    formatted: formattedNumbers.join(','),
    numbers: formattedNumbers,
    error: null
  };
}

/**
 * Validate and normalize a single customer phone number to canonical Text.lk format (e.g. 94719989000).
 */
export function validateTextLkPhone(rawInput, { required = false } = {}) {
  const raw = String(rawInput || '').trim();
  if (!raw) {
    return {
      valid: !required,
      formatted: '',
      error: required ? 'Phone number is required (e.g. 0719989000 or 94719989000).' : null
    };
  }
  if (raw.includes(',')) {
    return {
      valid: false,
      formatted: '',
      error: 'Please enter a single phone number only.'
    };
  }
  const res = formatLkRecipient(raw);
  return {
    valid: res.valid,
    formatted: res.valid ? res.numbers[0] : '',
    error: res.error
  };
}

/**
 * Canonical comparable key for duplicate detection across 07x / +947x / 947x formats.
 */
export function getPhoneCompareKey(phone = '') {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  const res = formatLkRecipient(raw);
  const digits = res.valid ? res.numbers[0] : raw.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length === 11) {
    return digits;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `94${digits.slice(1)}`;
  }
  if (digits.length === 9 && /^[1-9]/.test(digits)) {
    return `94${digits}`;
  }
  return digits;
}

/**
 * Check a customer list for duplicate name (case-insensitive) or duplicate normalized phone / phone2 number.
 */
export function findDuplicateCustomer(
  customers = [],
  { name = '', phone = '', phone2 = '', excludeId = null, excludeNameKey = null } = {}
) {
  const cleanName = String(name || '').trim().toLowerCase();
  const phoneKey = getPhoneCompareKey(phone);
  const phone2Key = getPhoneCompareKey(phone2);
  const skipNameKey = excludeNameKey ? String(excludeNameKey).trim().toLowerCase() : null;

  let duplicateNameCustomer = null;
  let duplicatePhoneCustomer = null;
  let duplicatePhone2Customer = null;

  for (const c of customers || []) {
    if (!c) continue;
    if (excludeId && (c.id === excludeId || c.directoryId === excludeId)) continue;
    const cNameKey = String(c.name || '').trim().toLowerCase();
    if (skipNameKey && cNameKey === skipNameKey) continue;

    if (cleanName && cNameKey && cNameKey === cleanName && !duplicateNameCustomer) {
      duplicateNameCustomer = c;
    }

    const cKeys = [getPhoneCompareKey(c.phone), getPhoneCompareKey(c.phone2)].filter(Boolean);
    if (phoneKey && cKeys.includes(phoneKey) && !duplicatePhoneCustomer) {
      duplicatePhoneCustomer = c;
    }
    if (phone2Key && cKeys.includes(phone2Key) && !duplicatePhone2Customer) {
      duplicatePhone2Customer = c;
    }

    if (
      duplicateNameCustomer &&
      (!phoneKey || duplicatePhoneCustomer) &&
      (!phone2Key || duplicatePhone2Customer)
    ) {
      break;
    }
  }

  return { duplicateNameCustomer, duplicatePhoneCustomer, duplicatePhone2Customer };
}

/**
 * Validate Text.lk Sender ID (alphanumeric <= 11 chars or numeric phone with country code).
 */
export function validateSenderId(senderId) {
  const clean = String(senderId || '').trim();
  if (!clean) {
    return { valid: false, error: 'Sender ID is required (e.g. TextLKDemo).' };
  }
  const isAllDigits = /^\d+$/.test(clean);
  if (!isAllDigits && clean.length > 11) {
    return {
      valid: false,
      error: `Alphanumeric Sender ID "${clean}" exceeds 11 characters (${clean.length}/11).`
    };
  }
  if (isAllDigits && (clean.length < 7 || clean.length > 15)) {
    return {
      valid: false,
      error: 'Numeric Sender ID must include country code (7-15 digits).'
    };
  }
  return { valid: true, clean, error: null };
}

/**
 * Estimate SMS segment count (GSM-7 ASCII vs Unicode UCS-2).
 */
export function estimateSmsSegments(message = '') {
  const text = String(message || '');
  const length = text.length;
  // Detect non-GSM characters (Sinhala, emojis, special punctuation outside basic ASCII)
  const isUnicode = /[^\x20-\x7E\r\n]/.test(text);
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;

  const segments = length === 0 ? 0 : length <= singleLimit ? 1 : Math.ceil(length / multiLimit);
  return {
    length,
    isUnicode,
    singleLimit,
    multiLimit,
    segments
  };
}

const fmtCurrency = (num) => {
  const n = Number(num || 0);
  return Number.isInteger(n)
    ? n.toLocaleString('en-US')
    : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/**
 * Build a clean, concise SMS bill summary from raw POS/History/Repair data or pre-normalized invoice data.
 */
export function buildBillSmsMessage(source, options = {}) {
  if (!source) return '';

  const isAlreadyNormalized =
    Array.isArray(source.items) &&
    source.grandTotal !== undefined &&
    Boolean(source.invoiceNo) &&
    Boolean(source.title);

  const inv = isAlreadyNormalized ? source : normalizeToInvoiceData(source, options);

  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';

  const itemLines = [];
  const itemList = Array.isArray(inv.items) ? inv.items : [];
  if (itemList.length > 0) {
    const visibleItems = itemList.slice(0, 4);
    visibleItems.forEach((item) => {
      const name = String(item.name || 'Item').trim();
      const shortName = name.length > 28 ? `${name.slice(0, 26)}..` : name;
      const qty = Number(item.qty || 1);
      const total = Number(item.total ?? Number(item.unitPrice || 0) * qty);
      itemLines.push(`- ${shortName}${qty > 1 ? ` x${qty}` : ''}: Rs ${fmtCurrency(total)}`);
    });
    if (itemList.length > 4) {
      itemLines.push(`(+${itemList.length - 4} more item${itemList.length - 4 > 1 ? 's' : ''})`);
    }
  }

  const discountLine = Number(inv.discount || 0) > 0 ? `Discount: -Rs ${fmtCurrency(inv.discount)}\n` : '';
  let paymentLine;
  if (Number(inv.balanceDue || 0) > 0) {
    if (Number(inv.advancePaid || 0) > 0) {
      paymentLine = `Paid: Rs ${fmtCurrency(inv.advancePaid)} | Due: Rs ${fmtCurrency(inv.balanceDue)}`;
    } else {
      paymentLine = `Balance Due: Rs ${fmtCurrency(inv.balanceDue)} (${inv.paymentStatus || 'PENDING'})`;
    }
  } else {
    paymentLine = `Status: ${inv.paymentStatus || 'PAID IN FULL'}`;
  }

  const template = getSmsTemplates().posBill || DEFAULT_SMS_TEMPLATES.posBill;
  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    title: inv.title || 'INVOICE',
    invoiceNo: inv.invoiceNo || '',
    date: inv.dateStr || '',
    customerName:
      inv.customerName && inv.customerName !== 'Valued Customer' && inv.customerName !== 'Walk-in'
        ? inv.customerName
        : 'Walk-in Customer',
    items: itemLines.join('\n') || '- Order Items',
    discountLine,
    total: fmtCurrency(inv.grandTotal),
    paymentLine
  });
}

/**
 * Build a concise overdue / pending balance SMS reminder for a customer.
 */
export function buildDueReminderSms(customerName, dueAmount, daysOverdue = 0) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const cleanName = (customerName || 'Valued Customer').trim();
  const formattedAmt = fmtCurrency(dueAmount);
  const overduePart = daysOverdue > 0 ? ` (${daysOverdue}d overdue)` : '';
  const template = getSmsTemplates().dueReminder || DEFAULT_SMS_TEMPLATES.dueReminder;
  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    customerName: cleanName,
    dueAmount: formattedAmt,
    overdueText: overduePart
  });
}

/**
 * Build a concise PC repair intake notification SMS.
 */
export function buildRepairIntakeSms({
  ticketNumber,
  customerName,
  deviceDisplay,
  faultText,
  estCost = 0,
  advancePaid = 0,
  balanceDue = 0,
  dueDate = ''
} = {}) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const cleanFault = String(faultText || 'Diagnostic Check').trim();
  const shortFault = cleanFault.length > 50 ? `${cleanFault.slice(0, 48)}..` : cleanFault;
  const template = getSmsTemplates().repairIntake || DEFAULT_SMS_TEMPLATES.repairIntake;
  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    ticketNo: ticketNumber || 'DESH-REP',
    customerName: (customerName || 'Customer').trim(),
    device: deviceDisplay || 'Computer',
    issue: shortFault,
    estCost: fmtCurrency(estCost),
    advancePaid: fmtCurrency(advancePaid),
    balanceDue: fmtCurrency(balanceDue),
    dueDate: dueDate || 'TBD'
  });
}

/**
 * Build SMS reply text for a customer inquiry.
 */
export function buildInquiryReplySms(customerName, service) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const template = getSmsTemplates().inquiryReply || DEFAULT_SMS_TEMPLATES.inquiryReply;
  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    customerName: (customerName || 'Customer').trim(),
    service: (service || 'our services').trim()
  });
}

/**
 * Build SMS follow-up greeting text for a customer in Reports.
 */
export function buildCustomerFollowUpSms(customerName) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const template = getSmsTemplates().customerFollowUp || DEFAULT_SMS_TEMPLATES.customerFollowUp;
  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    customerName: (customerName || 'Customer').trim()
  });
}

/**
 * Build SMS notification telling the customer their pending order is ready for collection.
 */
export function buildPendingOrderReadySms({ customerName, items = [], total = 0, discount = 0 } = {}) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const rawName = (customerName || '').trim();
  const cleanName =
    rawName && rawName !== 'Walk-in' && rawName !== 'Valued Customer' && rawName !== 'Held Sale'
      ? rawName
      : 'Valued Customer';

  const list = Array.isArray(items) ? items : [];
  const itemParts = list.slice(0, 2).map((item) => {
    const label = String(item?.name || item?.service || item?.description || 'Item').trim();
    const shortLabel = label.length > 22 ? `${label.slice(0, 20)}..` : label;
    const qty = Number(item?.qty || item?.quantity || 1);
    return qty > 1 ? `${shortLabel} x${qty}` : shortLabel;
  });
  if (list.length > 2) {
    itemParts.push(`+${list.length - 2} more`);
  }

  const discountVal = Math.max(0, Number(discount || 0));
  const discountLine = discountVal > 0 ? `Discount: -Rs ${fmtCurrency(discountVal)}\n` : '';

  const template = getSmsTemplates().pendingOrderReady || DEFAULT_SMS_TEMPLATES.pendingOrderReady;
  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    customerName: cleanName,
    items: itemParts.join(', ') || 'your items',
    discount: discountVal > 0 ? fmtCurrency(discountVal) : '0',
    discountLine,
    total: fmtCurrency(total)
  });
}

/**
 * Build a Bulk SMS campaign message (e.g. `newYearWishes`, `promoOffer`, `customerFollowUp`).
 * Leaves `{{customerName}}` intact if `keepNamePlaceholder` is true for per-recipient personalization.
 */
export function buildBulkCampaignSms(
  templateKey = 'newYearWishes',
  { customerName = '', keepNamePlaceholder = false, year = '' } = {}
) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const defaultYear = String(
    new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear()
  );
  const template = getSmsTemplates()[templateKey] || DEFAULT_SMS_TEMPLATES[templateKey] || '';

  return renderSmsTemplate(template, {
    shopName,
    shopPhone,
    year: String(year || defaultYear),
    customerName: keepNamePlaceholder
      ? '{{customerName}}'
      : ((customerName || '').trim() || 'Valued Customer')
  });
}

/**
 * Send a bulk SMS campaign to a list of `{ name, phone }` recipients.
 * Sends personalized messages individually when `{{customerName}}` is present,
 * or batches up to 50 comma-separated numbers per Text.lk request otherwise.
 */
export async function sendBulkSms({
  contacts = [],
  message = '',
  scheduleTime = '',
  onProgress = null
} = {}) {
  const shopName = SHOP_DETAILS?.name || 'DESH Digital Hub';
  const shopPhone = SHOP_DETAILS?.phone || '071 998 9000';
  const defaultYear = String(
    new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear()
  );
  const cleanTemplate = String(message || '').trim();
  if (!cleanTemplate) {
    throw new Error('Campaign message cannot be empty.');
  }

  // Deduplicate valid recipients by normalized Text.lk phone number
  const seenPhones = new Set();
  const validTargets = [];
  for (const contact of contacts || []) {
    const check = validateTextLkPhone(contact?.phone || '', { required: true });
    if (!check.valid) continue;
    const key = getPhoneCompareKey(check.formatted) || check.formatted;
    if (seenPhones.has(key)) continue;
    seenPhones.add(key);
    validTargets.push({
      name: String(contact?.name || '').trim() || 'Valued Customer',
      phone: check.formatted
    });
  }

  if (validTargets.length === 0) {
    throw new Error('No valid Text.lk recipient phone numbers selected.');
  }

  const hasPerCustomerVar = /\{\{\s*customerName\s*\}\}/i.test(cleanTemplate);
  let sentCount = 0;
  let failedCount = 0;
  const errors = [];

  if (hasPerCustomerVar) {
    for (let i = 0; i < validTargets.length; i += 1) {
      const target = validTargets[i];
      const rendered = renderSmsTemplate(cleanTemplate, {
        shopName,
        shopPhone,
        year: defaultYear,
        customerName: target.name
      });
      try {
        await sendSms({
          recipient: target.phone,
          message: rendered,
          scheduleTime
        });
        sentCount += 1;
      } catch (err) {
        failedCount += 1;
        errors.push(`${target.name} (${target.phone}): ${err?.message || 'Send failed'}`);
      }
      if (onProgress) {
        onProgress({ completed: i + 1, total: validTargets.length, sentCount, failedCount });
      }
    }
  } else {
    const renderedStatic = renderSmsTemplate(cleanTemplate, {
      shopName,
      shopPhone,
      year: defaultYear,
      customerName: 'Valued Customer'
    });
    const BATCH_SIZE = 50;
    let processed = 0;
    for (let i = 0; i < validTargets.length; i += BATCH_SIZE) {
      const batch = validTargets.slice(i, i + BATCH_SIZE);
      const joinedRecipients = batch.map((b) => b.phone).join(',');
      try {
        await sendSms({
          recipient: joinedRecipients,
          message: renderedStatic,
          scheduleTime
        });
        sentCount += batch.length;
      } catch (err) {
        failedCount += batch.length;
        errors.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${err?.message || 'Send failed'}`);
      }
      processed += batch.length;
      if (onProgress) {
        onProgress({ completed: processed, total: validTargets.length, sentCount, failedCount });
      }
    }
  }

  return {
    totalTargets: validTargets.length,
    sentCount,
    failedCount,
    errors
  };
}

/**
 * Send an outbound plain SMS through Text.lk HTTP SMS API (`POST /sms/send`).
 */
export async function sendSms({
  recipient,
  message,
  senderId,
  apiToken,
  apiUrl,
  scheduleTime,
  dltTemplateId
} = {}) {
  const cfg = getSmsConfig();
  const resolvedToken = cleanEnv(apiToken) || cfg.apiToken;
  const resolvedSender = cleanEnv(senderId) || cfg.senderId || 'TextLKDemo';
  const resolvedBaseUrl = cleanEnv(apiUrl) || cfg.apiUrl || DEFAULT_TEXTLK_HTTP_URL;

  if (!resolvedToken) {
    throw new Error('Text.lk API Token is missing. Configure it in Settings -> SMS Gateway.');
  }

  const senderCheck = validateSenderId(resolvedSender);
  if (!senderCheck.valid) {
    throw new Error(senderCheck.error);
  }

  const recipientCheck = formatLkRecipient(recipient);
  if (!recipientCheck.valid) {
    throw new Error(recipientCheck.error);
  }

  const cleanMessage = String(message || '').trim();
  if (!cleanMessage) {
    throw new Error('SMS message body cannot be empty.');
  }

  const payload = {
    api_token: resolvedToken,
    recipient: recipientCheck.formatted,
    sender_id: senderCheck.clean,
    type: 'plain',
    message: cleanMessage
  };

  if (scheduleTime && String(scheduleTime).trim()) {
    payload.schedule_time = String(scheduleTime).trim();
  }
  if (dltTemplateId && String(dltTemplateId).trim()) {
    payload.dlt_template_id = String(dltTemplateId).trim();
  }

  const endpoint = buildEndpoint(resolvedBaseUrl, 'sms/send');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const rawText = await response.text();
  let parsed = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok || parsed?.status === 'error') {
    const errMsg =
      parsed?.message ||
      parsed?.error ||
      `Text.lk request failed (${response.status} ${response.statusText || ''})`.trim();
    throw new Error(errMsg);
  }

  return {
    success: true,
    recipient: recipientCheck.formatted,
    senderId: senderCheck.clean,
    status: parsed?.status || 'success',
    data: parsed?.data ?? parsed ?? rawText
  };
}

/**
 * Convenience helper to format and send any bill/invoice/repair estimate via Text.lk SMS.
 */
export async function sendBillViaSms({
  invoiceData,
  options = {},
  recipient,
  customMessage,
  senderId,
  apiToken,
  scheduleTime
} = {}) {
  const message = customMessage !== undefined ? String(customMessage) : buildBillSmsMessage(invoiceData, options);
  const targetPhone =
    recipient ||
    invoiceData?.customerPhone ||
    invoiceData?.phone ||
    invoiceData?.whatsappNumber ||
    '';

  return sendSms({
    recipient: targetPhone,
    message,
    senderId,
    apiToken,
    scheduleTime
  });
}

/**
 * Retrieve status details of an SMS UID (tries OAuth v3 Bearer first, falls back to HTTP query).
 */
export async function viewSmsReport(uid) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) throw new Error('SMS UID is required.');

  const cfg = getSmsConfig();
  if (!cfg.apiToken) throw new Error('Text.lk API Token is missing.');

  const v3Endpoint = buildEndpoint(cfg.oauthUrl || DEFAULT_TEXTLK_OAUTH_URL, `sms/${encodeURIComponent(cleanUid)}`);
  try {
    const res = await fetch(v3Endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${cfg.apiToken}`
      }
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.status === 'success') {
      return data;
    }
  } catch {
    // Fallback to HTTP endpoint query parameter
  }

  const httpEndpoint = `${buildEndpoint(cfg.apiUrl, `sms/${encodeURIComponent(cleanUid)}`)}?api_token=${encodeURIComponent(cfg.apiToken)}`;
  const fallbackRes = await fetch(httpEndpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });
  const fallbackData = await fallbackRes.json().catch(() => null);
  if (!fallbackRes.ok || fallbackData?.status === 'error') {
    throw new Error(fallbackData?.message || 'Unable to fetch SMS report.');
  }
  return fallbackData;
}

/**
 * Fetch paginated outbound SMS history from Text.lk.
 */
export async function fetchAllSmsReports() {
  const cfg = getSmsConfig();
  if (!cfg.apiToken) throw new Error('Text.lk API Token is missing.');

  const v3Endpoint = buildEndpoint(cfg.oauthUrl || DEFAULT_TEXTLK_OAUTH_URL, 'sms');
  try {
    const res = await fetch(v3Endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${cfg.apiToken}`
      }
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.status === 'success') {
      return data;
    }
  } catch {
    // Fallback to HTTP endpoint query parameter
  }

  const httpEndpoint = `${buildEndpoint(cfg.apiUrl, 'sms')}?api_token=${encodeURIComponent(cfg.apiToken)}`;
  const fallbackRes = await fetch(httpEndpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });
  const fallbackData = await fallbackRes.json().catch(() => null);
  if (!fallbackRes.ok || fallbackData?.status === 'error') {
    throw new Error(fallbackData?.message || 'Unable to fetch SMS messages.');
  }
  return fallbackData;
}
