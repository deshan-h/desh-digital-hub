# Google Sheets Auto-Sync Setup (WhatsApp Meta AI Knowledge Source)

This guide connects **Admin → Products / Services** (`ItemsManager`) directly to your Google Sheet at:
`Meta AI - DESH Digital Hub / 01_Services_and_Pricing / DESH_Services_and_Prices`

## 1. Create / Open the Google Sheet
1. In Google Drive, open or create the folder path:
   `Meta AI - DESH Digital Hub` → `01_Services_and_Pricing`
2. Create a Google Sheet named **`DESH_Services_and_Prices`**.

## 2. Deploy the Apps Script Web App
1. Inside `DESH_Services_and_Prices`, click **Extensions → Apps Script**.
2. Replace any default code with the contents of [`services-sync.gs`](./services-sync.gs) and click **Save**.
3. Click **Deploy → New deployment**.
4. Select type: **Web app**.
   - **Description**: `DESH Hub Price Sync`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
5. Click **Deploy**, authorize permissions for Google Sheets when prompted, and copy the **Web app URL** (ending in `/exec`).

## 3. Add Environment Variables to `.env` (and Vercel / Hosting Env)
Add these lines to your `.env` file (and Vercel Project Environment Variables for production):

```env
VITE_GSHEET_SYNC_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
VITE_GSHEET_SYNC_SECRET=desh_sheet_sync_2026
```

*(Optional: If you want a custom secret, set `SYNC_SECRET` in Apps Script → Project Settings → Script Properties to match `VITE_GSHEET_SYNC_SECRET`.)*

## 4. Initial Sync
1. Open **Admin → Products / Services** in DESH Digital Hub.
2. Click **`Sync Sheet`** once in the top toolbar to populate all existing services & prices immediately.
3. After that, every **Add**, **Price Edit**, **Delete**, **Category Update**, or **Reorder** automatically syncs the sheet in real time.
