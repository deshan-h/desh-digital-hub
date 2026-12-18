/**
 * DESH Digital Hub -> Google Sheets Auto-Sync Web App
 * Spreadsheet path: Meta AI - DESH Digital Hub / 01_Services_and_Pricing / DESH_Services_and_Prices
 *
 * SETUP:
 * 1. Open DESH_Services_and_Prices in Google Sheets.
 * 2. Click Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs and Save.
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Description: DESH Hub Price Sync
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL (/exec) into your project's .env as VITE_GSHEET_SYNC_URL.
 */

const DEFAULT_SYNC_SECRET = 'desh_sheet_sync_2026';
const DATA_SHEET_NAME = 'Services_and_Prices';
const STATUS_SHEET_NAME = 'Sync_Status';

function getConfiguredSecret() {
  try {
    const prop = PropertiesService.getScriptProperties().getProperty('SYNC_SECRET');
    return prop ? prop.trim() : DEFAULT_SYNC_SECRET;
  } catch (err) {
    return DEFAULT_SYNC_SECRET;
  }
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'DESH Digital Hub Google Sheet Sync',
    sheet: DATA_SHEET_NAME,
    timestamp: new Date().toISOString()
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Empty request body' });
    }

    const body = JSON.parse(e.postData.contents);
    const expectedSecret = getConfiguredSecret();

    if (!body.secret || body.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized: invalid sync secret' });
    }

    const items = Array.isArray(body.items) ? body.items : [];
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. Prepare or create main Services_and_Prices tab
    let sheet = ss.getSheetByName(DATA_SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(DATA_SHEET_NAME);
    }

    const headers = [
      'Item_ID',
      'Category',
      'Service_or_Product',
      'Type',
      'Price_LKR',
      'Price_Display',
      'Status',
      'Updated_At'
    ];

    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0f172a')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);

    // Clear existing rows below header so deleted/renamed items never leave stale prices
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
    }

    const nowFormatted = Utilities.formatDate(
      new Date(),
      'Asia/Colombo',
      'yyyy-MM-dd HH:mm:ss'
    );

    if (items.length > 0) {
      const rows = items.map(function (item) {
        const priceNum = Number(item.price || 0);
        return [
          String(item.id || ''),
          String(item.category || 'General'),
          String(item.name || ''),
          String(item.type || 'Service'),
          priceNum,
          String(item.priceDisplay || (priceNum > 0 ? 'Rs. ' + priceNum : 'Custom Quote')),
          String(item.status || (priceNum > 0 ? 'Active' : 'Custom Quote')),
          nowFormatted
        ];
      });

      const dataRange = sheet.getRange(2, 1, rows.length, headers.length);
      dataRange.setValues(rows);
      sheet.getRange(2, 5, rows.length, 1).setNumberFormat('#,##0');
    }

    // 2. Update Sync_Status metadata tab
    let statusSheet = ss.getSheetByName(STATUS_SHEET_NAME);
    if (!statusSheet) {
      statusSheet = ss.insertSheet(STATUS_SHEET_NAME);
    }
    const serviceCount = items.filter(function (i) { return i.type === 'Service'; }).length;
    const resaleCount = items.filter(function (i) { return i.type === 'Resale Product'; }).length;

    statusSheet.clear();
    statusSheet.getRange(1, 1, 5, 2).setValues([
      ['Metric', 'Value'],
      ['Last Synced (SL Time)', nowFormatted],
      ['Total Synced Items', items.length],
      ['Services Count', serviceCount],
      ['Resale Products Count', resaleCount]
    ]);
    statusSheet.getRange(1, 1, 1, 2)
      .setFontWeight('bold')
      .setBackground('#0f172a')
      .setFontColor('#ffffff');

    return jsonResponse({
      ok: true,
      count: items.length,
      syncedAt: nowFormatted
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  } finally {
    lock.releaseLock();
  }
}
