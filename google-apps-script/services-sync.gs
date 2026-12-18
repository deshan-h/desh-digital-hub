/**
 * DESH Digital Hub -> Google Sheets Auto-Sync Web App
 * Spreadsheet path: Meta AI - DESH Digital Hub / 01_Services_and_Pricing / DESH_Services_and_Prices
 *
 * SETUP / UPDATE:
 * 1. Open DESH_Services_and_Prices in Google Sheets -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and Save.
 * 3. First time: Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 *    Updating existing deployment: Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy.
 *    (Keeping existing deployment keeps your exact same /exec URL in .env!)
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
      'Meta_AI_Response',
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
      const clearCols = Math.max(sheet.getLastColumn(), headers.length);
      sheet.getRange(2, 1, lastRow - 1, clearCols).clearContent().setBackground(null).setFontColor('#0f172a');
    }

    const nowFormatted = Utilities.formatDate(
      new Date(),
      'Asia/Colombo',
      'yyyy-MM-dd HH:mm:ss'
    );

    if (items.length > 0) {
      const aiBgColors = [];
      const aiFontColors = [];

      const rows = items.map(function (item) {
        const priceNum = Number(item.price || 0);
        const aiMode = item.metaAiResponse || item.status || 'Ask';

        if (aiMode === 'On') {
          aiBgColors.push(['#dcfce7']);
          aiFontColors.push(['#166534']);
        } else if (aiMode === 'Ask') {
          aiBgColors.push(['#fef3c7']);
          aiFontColors.push(['#92400e']);
        } else {
          aiBgColors.push(['#ffe4e6']);
          aiFontColors.push(['#9f1239']);
        }

        return [
          String(item.id || ''),
          String(item.category || 'General'),
          String(item.name || ''),
          String(item.type || 'Service'),
          priceNum,
          String(item.priceDisplay || (priceNum > 0 ? 'Rs. ' + priceNum : 'Ask Details / Custom Quote')),
          String(aiMode),
          nowFormatted
        ];
      });

      const dataRange = sheet.getRange(2, 1, rows.length, headers.length);
      dataRange.setValues(rows);
      sheet.getRange(2, 5, rows.length, 1).setNumberFormat('#,##0');
      sheet.getRange(2, 7, rows.length, 1)
        .setBackgrounds(aiBgColors)
        .setFontColors(aiFontColors)
        .setFontWeight('bold')
        .setHorizontalAlignment('center');
    }

    // 2. Update Sync_Status metadata tab
    let statusSheet = ss.getSheetByName(STATUS_SHEET_NAME);
    if (!statusSheet) {
      statusSheet = ss.insertSheet(STATUS_SHEET_NAME);
    }
    const serviceCount = items.filter(function (i) { return i.type === 'Service'; }).length;
    const resaleCount = items.filter(function (i) { return i.type === 'Resale Product'; }).length;
    const aiOnCount = items.filter(function (i) { return i.metaAiResponse === 'On'; }).length;
    const aiAskCount = items.filter(function (i) { return (i.metaAiResponse || 'Ask') === 'Ask'; }).length;
    const aiOffCount = items.filter(function (i) { return i.metaAiResponse === 'Off'; }).length;

    statusSheet.clear();
    statusSheet.getRange(1, 1, 8, 2).setValues([
      ['Metric', 'Value'],
      ['Last Synced (SL Time)', nowFormatted],
      ['Total Synced Items', items.length],
      ['Services Count', serviceCount],
      ['Resale Products Count', resaleCount],
      ['Meta AI: On (Direct Price)', aiOnCount],
      ['Meta AI: Ask (Custom Quote)', aiAskCount],
      ['Meta AI: Off (Disabled)', aiOffCount]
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
