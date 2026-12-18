/**
 * Google Sheets Auto-Sync Service
 * Syncs POS & Services catalog directly to a deployed Google Apps Script Web App
 * so the WhatsApp Business Meta AI agent always reads live prices and response rules.
 */

const LAST_SYNC_STORAGE_KEY = 'desh_gsheet_last_sync';

export const META_AI_MODES = ['On', 'Ask', 'Off'];

/**
 * Resolve Meta AI Response mode ('On' | 'Ask' | 'Off') consistently across UI and Sheet sync.
 */
export function resolveMetaAiMode(item = {}) {
  const raw = item?.metaAiResponse;
  if (raw === 'On' || raw === 'Ask' || raw === 'Off') {
    return raw;
  }
  return 'Ask';
}

const cleanEnv = (val) => {
  if (!val) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
};

const SYNC_URL = cleanEnv(import.meta.env.VITE_GSHEET_SYNC_URL);
const SYNC_SECRET = cleanEnv(import.meta.env.VITE_GSHEET_SYNC_SECRET) || 'desh_sheet_sync_2026';

export function isGoogleSheetSyncConfigured() {
  return Boolean(
    SYNC_URL &&
    SYNC_URL.startsWith('https://script.google.com/') &&
    !SYNC_URL.includes('<YOUR_DEPLOYMENT_ID>') &&
    !SYNC_URL.includes('your-')
  );
}

export function getLastGoogleSheetSync() {
  try {
    return localStorage.getItem(LAST_SYNC_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Flatten categories & items into an AI-friendly flat table payload.
 * Uses clean sequential brand codes (DDH-001, DDH-002, ...) for the sheet
 * without modifying internal Supabase IDs used by POS favorites.
 * Excludes internal cost/qty fields so only public pricing & Meta AI rules are synced.
 */
export function buildSheetItemsPayload(categories = []) {
  const rows = [];
  let seq = 1;

  (categories || []).forEach((cat) => {
    const categoryName = (cat.category || 'General').trim();
    (cat.items || []).forEach((item) => {
      if (!item || !item.name) return;
      const priceNum = Number(item.price || 0);
      const isResale = item.itemType === 'resale';
      const metaAiResponse = resolveMetaAiMode(item);
      const code = `DDH-${String(seq).padStart(3, '0')}`;
      seq += 1;

      let priceDisplay = 'Ask Details / Custom Quote';
      if (metaAiResponse === 'Off') {
        priceDisplay = 'Do Not Quote (Disabled)';
      } else if (metaAiResponse === 'On') {
        priceDisplay = priceNum > 0 ? `Rs. ${priceNum.toLocaleString('en-US')}` : 'Ask for Price';
      }

      rows.push({
        id: code,
        category: categoryName,
        name: String(item.name).trim(),
        type: isResale ? 'Resale Product' : 'Service',
        price: priceNum,
        priceDisplay,
        metaAiResponse
      });
    });
  });

  return rows;
}

/**
 * Push the complete catalog snapshot to Google Apps Script Web App.
 * Uses `text/plain;charset=utf-8` so the browser sends a simple CORS POST
 * without triggering an OPTIONS preflight that Google Apps Script rejects.
 */
export async function syncCatalogToGoogleSheet(categories = []) {
  if (!isGoogleSheetSyncConfigured()) {
    return { skipped: true, reason: 'not_configured' };
  }

  const items = buildSheetItemsPayload(categories);

  const response = await fetch(SYNC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      secret: SYNC_SECRET,
      action: 'sync',
      items
    })
  });

  if (!response.ok) {
    throw new Error(`Google Sheet sync HTTP ${response.status}`);
  }

  const data = await response.json().catch(() => null);
  if (data && data.ok === false) {
    throw new Error(data.error || 'Google Sheet sync rejected by Apps Script');
  }

  const syncedAt = data?.syncedAt || new Date().toISOString();
  try {
    localStorage.setItem(LAST_SYNC_STORAGE_KEY, syncedAt);
  } catch {
    // Ignore storage quota errors
  }

  return {
    ok: true,
    count: data?.count ?? items.length,
    syncedAt
  };
}
