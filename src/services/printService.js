import { format } from 'date-fns';
import { LOGO_DATA_URL, QR_CODE_DATA_URL } from '../assets/brandAssets';
import { APP_SYSTEM_NAME } from '../config/version';

/**
 * EXACT BRAND & CONTACT DETAILS (DESH Digital Hub)
 */
export const SHOP_DETAILS = {
  name: 'DESH Digital Hub',
  tagline: 'YOUR ONE STEP DIGITAL SOLUTION',
  address: '204/1, Pitapahamuna, Melsiripura',
  phone: '071 998 9000',
  email: 'deshdigitalhub@gmail.com',
  website: 'https://desh.s.gy/desh-digital-hub',
  linkInBio: 'https://linktr.ee/deshonlinee',
  systemVersion: APP_SYSTEM_NAME
};

const parseTimestamp = (ts) => {
  if (!ts) return new Date();
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  const parsed = new Date(ts);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

/**
 * Format currency with tabular numerals
 */
export const formatLKR = (amount) => {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Normalizes any transaction data (POS sale, Utility Bill, Repair Job/Estimate, Sales Record)
 * into a single unified Structured Invoice Data schema.
 */
export const normalizeToInvoiceData = (source = {}, options = {}) => {
  if (source.__isNormalized) return source;

  const dateObj = parseTimestamp(
    source.date || source.timestamp || source.createdAt || source.created_at
  );
  const dateStr = format(dateObj, 'dd MMM yyyy');
  const timeStr = format(dateObj, 'hh:mm a');

  const isUtility = Boolean(
    options.isUtility ||
    source.isUtility ||
    (source.cartItems && source.cartItems.some(i => i.isUtility)) ||
    (source.description && source.description.toLowerCase().startsWith('utility bill'))
  );

  const isRepair = Boolean(options.isRepair || source.isRepair || source.jobNo || source.deviceType);
  const isEstimate = Boolean(options.isEstimate || source.isEstimate);

  // Determine Title
  let title = 'INVOICE';
  if (isEstimate) {
    title = 'REPAIR ESTIMATE';
  } else if (isUtility) {
    title = 'UTILITY RECEIPT';
  } else if (isRepair) {
    title = 'REPAIR INVOICE';
  }

  // Invoice Number
  let invoiceNo = source.invoiceNo || source.jobNo || '';
  if (!invoiceNo && source.id) {
    const rawId = String(source.id);
    invoiceNo = rawId.length > 8 ? rawId.slice(0, 8).toUpperCase() : rawId.toUpperCase();
  }
  if (!invoiceNo) {
    invoiceNo = Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  if (!invoiceNo.startsWith('#')) {
    if (!invoiceNo.startsWith('INV-') && !invoiceNo.startsWith('DDH-') && !invoiceNo.startsWith('EST-') && !invoiceNo.startsWith('JOB-')) {
      invoiceNo = `#DDH-${invoiceNo}`;
    } else {
      invoiceNo = `#${invoiceNo}`;
    }
  }

  // Customer info
  const customerName = (source.customerName || source.name || source.clientName || 'Valued Customer').trim();
  const customerPhone = source.customerPhone || source.phone || source.whatsappNumber || '';
  const customerArea = source.customerArea || source.area || 'Melsiripura';

  // Payment Status & Method (initial variables, resolved fully after grandTotal)
  let isCredit = Boolean(source.isCredit);
  let advancePaid = Number(source.advance ?? source.advancePaid ?? source.advancePayment ?? source.paidAmount ?? 0);
  let balanceDue = Number(source.balanceDue ?? source.balance ?? 0);
  let paymentMethod = source.paymentMethod || '';
  let paymentStatus = source.paymentStatus || '';

  // Service Category & Reference Text
  let serviceCategory = 'Digital Hub & Retail Services';
  let referenceText;

  if (isUtility) {
    serviceCategory = 'Utility & Bill Payments';
    const acc = source.accountNo || source.accountNumber || source.refNumber || source.refNo || '';
    referenceText = acc ? `Account / Ref: #${acc}` : 'Online Verified Utility Settlement';
  } else if (isRepair) {
    serviceCategory = 'Computer & Hardware Repair';
    const dev = source.brandModel || `${source.brand || ''} ${source.model || ''}`.trim() || source.deviceType || '';
    const ser = source.serialNo || source.serial || '';
    referenceText = dev ? `Device: ${dev}${ser ? ` / S/N: ${ser}` : ''}` : 'Hardware Diagnostic & Repair';
  } else {
    referenceText = source.referenceText || `Ref: #${invoiceNo.replace('#', '')} / Verified Order`;
  }

  // Parse Items
  let items = [];

  if (isUtility) {
    // Utility item from cartItems if present
    const utilityItem = (source.cartItems && source.cartItems.find(i => i.isUtility)) || 
                        (source.items && source.items.find(i => i.isUtility)) || 
                        {};

    const provider = source.provider || utilityItem.provider || source.serviceProvider || source.title || 'CEB / Utility Provider';
    const accNo = source.accountNo || source.accountNumber || utilityItem.accountNumber || utilityItem.accountNo || source.refNumber || source.refNo || utilityItem.referenceNumber || '';
    
    // Extract actual Bill Amount: check source.billAmount, utilityItem.billAmount, or parse from description "(Bill: Rs 1500.00)"
    let billAmount = Number(source.billAmount || utilityItem.billAmount || 0);
    if (!billAmount && source.description) {
      const match = source.description.match(/(?:Bill:\s*Rs\.?\s*|Amount:\s*Rs\.?\s*)(\d+(?:\.\d+)?)/i);
      if (match) {
        billAmount = Number(match[1]);
      }
    }
    if (!billAmount && Number(source.amount || 0) > 0) {
      billAmount = Number(source.amount);
    }

    // Requirement: Do NOT add service charge to the bill! Put ONLY the Bill Amount (Rs)
    items.push({
      name: `${provider} Bill Payment`,
      subline: accNo ? `Account / Ref No: ${accNo} | Online Verified Settlement` : 'Online Verified Settlement',
      category: 'Utility Bill',
      qty: 1,
      unitPrice: billAmount,
      total: billAmount
    });
  } else if (isRepair) {
    if (Array.isArray(source.parts) && source.parts.length > 0) {
      source.parts.forEach(p => {
        const unit = Number(p.sellingPrice ?? p.price ?? p.unitPrice ?? 0);
        const qty = Number(p.qty || 1);
        items.push({
          name: p.name || 'Replacement Hardware Part',
          subline: p.warranty ? `Warranty: ${p.warranty}` : (p.serialNo ? `S/N: ${p.serialNo}` : ''),
          category: 'Hardware Part',
          qty,
          unitPrice: unit,
          total: unit * qty
        });
      });
    }

    if (Array.isArray(source.calcItems) && source.calcItems.length > 0) {
      source.calcItems
        .filter((ci) => ci && (ci.desc?.trim() || Number(ci.amount || 0) > 0))
        .forEach((ci) => {
          const unit = Number(ci.amount || 0);
          items.push({
            name: ci.desc?.trim() || 'Repair Component / Service',
            subline: 'Component / Technical Service',
            category: 'Repair Item',
            qty: 1,
            unitPrice: unit,
            total: unit
          });
        });
    }

    if (Array.isArray(source.services) && source.services.length > 0) {
      source.services.forEach(s => {
        items.push({
          name: s.name || 'Repair Technical Labor',
          subline: s.description || 'Diagnosis & Workmanship',
          category: 'Service Labor',
          qty: 1,
          unitPrice: Number(s.price || s.cost || 0),
          total: Number(s.price || s.cost || 0)
        });
      });
    }

    if (items.length === 0) {
      const devName = source.brandModel
        ? `${source.deviceCategory || source.deviceType || 'Computer'} Repair - ${source.brandModel}`
        : `${source.deviceType || 'Computer / Device'} Repair - ${source.brand || ''} ${source.model || ''}`.trim();
      const issue = source.repairEstimation || source.issueDescription || source.issue || source.problem || 'Hardware Diagnostic & Repair';
      const serialPart = (source.serialNo || source.serial) ? `S/N: ${source.serialNo || source.serial}` : '';
      const sublineParts = [issue, serialPart].filter(Boolean).join(' | ');
      const subtotalAmt = Number(source.subTotal || (isEstimate ? source.estCost : (source.finalTotal || source.estCost)) || source.amount || source.price || 0);

      items.push({
        name: devName || 'Technical Service & Repair',
        subline: sublineParts,
        category: isEstimate ? 'Repair Estimate' : 'Hardware Service',
        qty: 1,
        unitPrice: subtotalAmt,
        total: subtotalAmt
      });
    }
  } else {
    // POS Cart / Sales History
    const rawItems = source.cartItems || source.items || [];
    if (Array.isArray(rawItems) && rawItems.length > 0) {
      items = rawItems.map(item => {
        const itemCat = item.category || (item.isUtility ? 'Utility Bill' : 'Retail / Service');
        let sub = item.description || item.subline || '';
        if (!sub && item.refNo) sub = `Ref No: ${item.refNo}`;
        if (!sub && item.serial) sub = `Serial: ${item.serial}`;

        return {
          name: item.name || 'Product / Service Item',
          subline: sub,
          category: itemCat,
          qty: Number(item.qty || 1),
          unitPrice: Number(item.price || item.unitPrice || 0),
          total: Number(item.price || item.unitPrice || 0) * Number(item.qty || 1)
        };
      });
    } else {
      const desc = source.description || 'General POS Sale / Service Order';
      const totalAmt = Number(source.amount || 0);
      items.push({
        name: desc,
        subline: 'Electronic transaction record',
        category: serviceCategory,
        qty: 1,
        unitPrice: totalAmt,
        total: totalAmt
      });
    }
  }

  // Calculate items sum
  const itemsSum = items.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);

  // Discount parsing
  const discount = Number(source.discount || 0);
  let discountPercent = source.discountPercent !== undefined && source.discountPercent !== null ? Number(source.discountPercent) : null;
  if (!discountPercent && source.description) {
    const match = source.description.match(/(?:\[Discount:\s*|Discount:\s*)(\d+(?:\.\d+)?)\s*%/i) ||
                  source.description.match(/(\d+(?:\.\d+)?)\s*%\s*(?:OFF|Discount)/i);
    if (match) {
      discountPercent = Number(match[1]);
    }
  }

  // Subtotal before discount
  let subtotal;
  if (itemsSum > 0) {
    subtotal = itemsSum;
  } else if (Number(source.subtotal || source.subTotal || 0) > 0) {
    subtotal = Number(source.subtotal || source.subTotal);
  } else {
    subtotal = Math.max(0, Number(source.amount || 0) + discount);
  }

  const grandTotal = Math.max(0, subtotal - discount);

  // Partial Payment and Balance Due resolution across POS, Repairs, & Services
  if (!advancePaid && source.paidAmount !== undefined && Number(source.paidAmount) > 0) {
    advancePaid = Number(source.paidAmount);
  }
  if (!advancePaid && source.description) {
    const pMatch = source.description.match(/(?:Partial:\s*Rs\.?\s*|Advance:\s*Rs\.?\s*)(\d+(?:\.\d+)?)/i);
    if (pMatch) advancePaid = Number(pMatch[1]);
  }

  if (source.balanceDue === undefined && source.balance === undefined) {
    if (advancePaid > 0 && advancePaid < grandTotal) {
      balanceDue = Math.max(0, grandTotal - advancePaid);
    } else if (isCredit && advancePaid === 0) {
      balanceDue = grandTotal;
    }
  }
  if (!balanceDue && source.description) {
    const dMatch = source.description.match(/(?:Due:\s*Rs\.?\s*|Balance:\s*Rs\.?\s*)(\d+(?:\.\d+)?)/i);
    if (dMatch) balanceDue = Number(dMatch[1]);
  }

  // Final Payment Status & Method determination
  if (!paymentStatus) {
    if (isEstimate) {
      paymentStatus = 'ESTIMATE';
      paymentMethod = paymentMethod || 'Repair Diagnostic & Estimate';
    } else if (advancePaid > 0 && balanceDue > 0) {
      paymentStatus = 'PARTIAL PAYMENT';
      paymentMethod = paymentMethod || 'Partial Cash / Balance Pending';
    } else if (balanceDue > 0 || (isCredit && advancePaid === 0)) {
      paymentStatus = 'PAYMENT PENDING';
      paymentMethod = paymentMethod || 'Credit Bill';
    } else {
      paymentStatus = 'PAID IN FULL';
      paymentMethod = paymentMethod || 'Cash Paid';
    }
  } else if (!paymentMethod) {
    paymentMethod = isCredit ? 'Credit Bill' : 'Cash Paid';
  }

  // Warranty
  let warranty = source.warranty || '';
  if (!warranty && source.warrantyDays && Number(source.warrantyDays) > 0) {
    warranty = `Hardware warranty valid for ${source.warrantyDays} days from invoice date. Please present this invoice for warranty claim.`;
  }

  // Payment Notes & Terms
  let notes = source.notes || '';
  if (!notes) {
    if (isUtility) {
      notes = 'Official printed bill and verified transaction receipt handed over in person. All electronic softcopies and receipts are also delivered directly to your WhatsApp. Please verify reference numbers on the receipt. Thank you for choosing DESH Digital Hub!';
    } else if (isRepair) {
      notes = isEstimate
        ? 'This repair estimate is prepared based on initial diagnostics and remains valid for 14 days. Final costs may vary if uninspected hardware damages are discovered during internal repairs.'
        : 'Official printed bill and repaired devices handed over in person. All digital softcopies (PDF/JPG/DOCX) and repair service receipts are also delivered directly to your WhatsApp. Please verify reference numbers on the receipt. Thank you for choosing DESH Digital Hub!';
    } else {
      notes = 'Official printed bill handed over in person. All softcopies (PDF/JPG/DOCX) and application receipts are delivered directly to your WhatsApp. Please verify reference numbers on the receipt. Thank you for choosing DESH Digital Hub!';
    }
  }

  return {
    __isNormalized: true,
    title,
    invoiceNo,
    date: dateObj,
    dateStr,
    timeStr,
    customerName,
    customerPhone,
    customerArea,
    paymentStatus,
    paymentMethod,
    serviceCategory,
    referenceText,
    items,
    subtotal,
    discount,
    discountPercent,
    advancePaid,
    balanceDue,
    grandTotal,
    warranty,
    notes,
    isEstimate,
    isUtility,
    isRepair,
    isCredit
  };
};

/**
 * Generates the standardized invoice filename matching:
 * "INVOICE - #DDH-RFF7E7 _ DESH Digital Hub"
 */
export const getInvoiceFilename = (source, options = {}) => {
  const data = source?.__isNormalized ? source : normalizeToInvoiceData(source, options);
  const title = data.title || 'INVOICE';
  let invNo = data.invoiceNo || '#DDH-INV';
  if (!invNo.startsWith('#')) {
    invNo = `#${invNo}`;
  }
  return `${title} - ${invNo} _ ${SHOP_DETAILS.name}`;
};

/**
 * Generates the Centralized, Modern A4 Invoice HTML (210mm x 297mm)
 * Exact match to user uploaded design reference images.
 */
export const generateA4InvoiceHtml = (rawSource, options = {}) => {
  const data = normalizeToInvoiceData(rawSource, options);
  const docFilename = getInvoiceFilename(data);

  // Status Badge colors
  let statusBadgeBg = '#ecfdf5';
  let statusBadgeColor = '#047857';
  let statusBadgeBorder = '#a7f3d0';

  if (data.paymentStatus === 'PAYMENT PENDING') {
    statusBadgeBg = '#fff1f2';
    statusBadgeColor = '#be123c';
    statusBadgeBorder = '#fecdd3';
  } else if (data.paymentStatus === 'ADVANCE PAID') {
    statusBadgeBg = '#fffbeb';
    statusBadgeColor = '#b45309';
    statusBadgeBorder = '#fde68a';
  } else if (data.paymentStatus === 'ESTIMATE') {
    statusBadgeBg = '#eff6ff';
    statusBadgeColor = '#1d4ed8';
    statusBadgeBorder = '#bfdbfe';
  }

  // Discount Label
  const discountLabel = data.discountPercent
    ? `Discount (${data.discountPercent}%):`
    : (data.discount > 0 ? 'Discount (LKR)' : 'Discount (LKR)');

  const discountValFormatted = data.discount > 0
    ? Number(data.discount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';

  const subtotalFormatted = Number(data.subtotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const advanceFormatted = Number(data.advancePaid).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const balanceFormatted = Number(data.balanceDue).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const grandTotalFormatted = Number(data.grandTotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Item Rows
  const itemsHtml = data.items.map((item, idx) => {
    const isEven = idx % 2 === 1;
    const rowBg = isEven ? '#f8fafc' : '#ffffff';

    return `
      <tr style="background-color: ${rowBg}; border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 7px 8px; text-align: center; color: #64748b; font-weight: 600; font-size: 11px; width: 34px;">
          ${(idx + 1).toString().padStart(2, '0')}
        </td>
        <td style="padding: 7px 10px; text-align: left;">
          <div style="font-weight: 700; color: #0f172a; font-size: 12px; line-height: 1.3;">
            ${item.name}
          </div>
          ${item.subline ? `
            <div style="font-size: 10px; color: #64748b; margin-top: 1.5px; font-weight: 500;">
              ${item.subline}
            </div>
          ` : ''}
        </td>
        <td style="padding: 7px 8px; text-align: center; width: 110px;">
          <span style="display: inline-block; padding: 2px 7px; background: #f1f5f9; color: #334155; border-radius: 4px; font-size: 9.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px;">
            ${item.category || 'Service'}
          </span>
        </td>
        <td style="padding: 7px 8px; text-align: center; font-weight: 700; color: #1e293b; font-size: 12px; font-variant-numeric: tabular-nums; width: 45px;">
          ${item.qty}
        </td>
        <td style="padding: 7px 10px; text-align: right; color: #334155; font-weight: 600; font-size: 11.5px; font-variant-numeric: tabular-nums; width: 95px;">
          ${Number(item.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td style="padding: 7px 12px; text-align: right; font-weight: 800; color: #0f172a; font-size: 12px; font-variant-numeric: tabular-nums; width: 105px;">
          ${Number(item.total).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${docFilename}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=Noto+Sans+Sinhala:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    /* ==========================================================================
       STRICT A4 PRINT SPECIFICATIONS (210mm x 297mm)
       ========================================================================== */
    @page {
      size: A4 portrait;
      margin: 0;
    }

    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 210mm;
      height: 297mm;
      background: #e2e8f0;
      font-family: 'Plus Jakarta Sans', 'Noto Sans Sinhala', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    body {
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 10px 0;
    }

    /* A4 Sheet Container */
    .a4-sheet {
      width: 210mm;
      height: 297mm;
      max-height: 297mm;
      background: #ffffff;
      padding: 12mm 15mm 10mm 15mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
      overflow: hidden;
      page-break-inside: avoid;
      page-break-after: avoid;
    }

    /* Print View Media Query */
    @media print {
      html, body {
        width: 210mm;
        height: 297mm;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body {
        display: block !important;
      }
      .a4-sheet {
        position: relative !important;
        width: 210mm !important;
        height: 297mm !important;
        max-height: 297mm !important;
        margin: 0 !important;
        padding: 11mm 14mm 9mm 14mm !important;
        box-shadow: none !important;
        border: none !important;
        overflow: hidden !important;
      }
      .no-print {
        display: none !important;
      }
      .page-accent-top, .page-accent-bottom {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }

    /* Top & Bottom Page Decorative Accent Bars (Matching User Reference Images) */
    .page-accent-top {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 5px;
      background: linear-gradient(90deg, #0b132b 0%, #2563eb 55%, #06b6d4 100%);
      z-index: 50;
    }

    .page-accent-bottom {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 5px;
      background: linear-gradient(90deg, #06b6d4 0%, #2563eb 45%, #0b132b 100%);
      z-index: 50;
    }

    /* Header Section (Matching Image 1) */
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 12px;
      border-bottom: 1px solid #e2e8f0;
    }

    .brand-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-container {
      width: 58px;
      height: 58px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .logo-container img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 4px 6px rgba(15, 23, 42, 0.25));
    }

    .brand-info h1 {
      font-size: 21px;
      font-weight: 900;
      letter-spacing: -0.3px;
      line-height: 1.1;
    }

    .brand-info h1 .name-dark {
      color: #0f172a;
    }

    .brand-info h1 .name-blue {
      color: #2563eb;
    }

    .brand-tagline {
      font-size: 10px;
      font-weight: 800;
      color: #0284c7;
      letter-spacing: 0.5px;
      margin-top: 1px;
      text-transform: uppercase;
    }

    .contact-chips {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 12px;
      margin-top: 5px;
      font-size: 10px;
      color: #475569;
      font-weight: 500;
    }

    .contact-chips .chip-badge {
      display: inline-block;
      padding: 1px 6px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 700;
      margin-left: 4px;
    }

    .contact-chips strong {
      color: #0f172a;
    }

    /* Invoice Meta Block (Matching Image 1 Right) */
    .invoice-meta {
      text-align: right;
    }

    .invoice-title {
      font-size: 28px;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.5px;
      line-height: 1;
    }

    .title-underline {
      height: 3.5px;
      width: 100%;
      background: linear-gradient(90deg, #2563eb 0%, #06b6d4 100%);
      border-radius: 2px;
      margin-top: 4px;
      margin-bottom: 6px;
    }

    .meta-line {
      font-size: 10.5px;
      color: #64748b;
      font-weight: 600;
      line-height: 1.35;
    }

    .meta-line strong {
      color: #0f172a;
      font-weight: 800;
    }

    .meta-line .inv-number {
      color: #0f172a;
      font-family: 'Plus Jakarta Sans', monospace;
      font-weight: 900;
    }

    .status-badge {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 12px;
      border-radius: 9999px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      background: ${statusBadgeBg};
      color: ${statusBadgeColor};
      border: 1px solid ${statusBadgeBorder};
    }

    /* Customer & Category Card (Matching Image 1 Bottom) */
    .customer-card {
      margin-top: 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 14px;
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      gap: 16px;
    }

    .card-col-title {
      font-size: 9px;
      font-weight: 800;
      color: #2563eb;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      margin-bottom: 2px;
    }

    .card-col-title.gray {
      color: #64748b;
    }

    .cust-name {
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.2;
    }

    .cust-sub {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 10.5px;
      font-weight: 600;
      color: #475569;
      margin-top: 3px;
    }

    .cust-sub strong {
      color: #0f172a;
    }

    .ref-line {
      font-size: 11.5px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
    }

    .payment-mode-line {
      margin-top: 5px;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      font-weight: 600;
      color: #475569;
    }

    .payment-pill {
      display: inline-block;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #0f172a;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.2px;
    }

    /* Services Table */
    .table-container {
      margin-top: 10px;
      flex: 1;
      min-height: 140px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }

    th {
      background: #0f172a;
      color: #ffffff;
      padding: 8px 10px;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      border: none;
    }

    th:first-child {
      border-top-left-radius: 6px;
    }

    th:last-child {
      border-top-right-radius: 6px;
    }

    /* Summary & Totals (Matching Image 2 Top) */
    .summary-section {
      margin-top: 10px;
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 14px;
      align-items: start;
    }

    .guarantee-box {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 10px;
      color: #334155;
      line-height: 1.45;
    }

    .guarantee-header {
      display: flex;
      align-items: center;
      gap: 5px;
      color: #0f172a;
      font-size: 10.5px;
      font-weight: 800;
      margin-bottom: 4px;
    }

    .warranty-note {
      margin-top: 6px;
      padding: 4px 8px;
      background: #fef2f2;
      border-left: 3px solid #ef4444;
      color: #991b1b;
      font-size: 9px;
      font-weight: 700;
      border-radius: 3px;
    }

    /* Signatures Row */
    .signatures-row {
      margin-top: 14px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      text-align: center;
    }

    .sig-col {
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
    }

    .sig-col .sig-placeholder {
      font-size: 9px;
      margin-bottom: 2px;
      visibility: hidden;
      line-height: 1.2;
    }

    .sig-col .sig-shop {
      font-size: 9px;
      font-weight: 800;
      color: #2563eb;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
      line-height: 1.2;
    }

    .sig-col .sig-line {
      border-top: 1px dashed #94a3b8;
      width: 100%;
      margin: 4px 0;
    }

    .sig-col .sig-lbl {
      font-size: 9px;
      font-weight: 700;
      color: #475569;
    }

    /* Totals Card */
    .totals-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    }

    .t-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 2.5px 0;
      font-size: 11px;
      color: #475569;
      font-weight: 600;
    }

    .t-row .t-val {
      font-weight: 700;
      color: #0f172a;
      font-variant-numeric: tabular-nums;
    }

    .t-row.grand {
      font-weight: 800;
      color: #0f172a;
      margin-top: 4px;
      margin-bottom: 6px;
      font-size: 11.5px;
    }

    .t-divider {
      height: 1px;
      border-top: 1px dashed #e2e8f0;
      margin: 4px 0;
    }

    /* NET TOTAL Dark Box (Matching Image 2) */
    .net-total-box {
      margin-top: 4px;
      background: #0f172a;
      border-radius: 8px;
      padding: 8px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #ffffff;
    }

    .net-left .net-title {
      font-size: 10px;
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: 0.5px;
    }

    .net-left .net-sub {
      font-size: 8px;
      color: #94a3b8;
      font-weight: 600;
      margin-top: 1px;
    }

    .net-amt {
      font-size: 16px;
      font-weight: 900;
      color: #ffffff;
      font-variant-numeric: tabular-nums;
    }

    /* 5-Pillar Core Services Strip (Matching Image 2 Middle) */
    .services-strip {
      margin-top: 10px;
      background: #0b132b;
      border-radius: 10px;
      padding: 8px 10px;
    }

    .services-strip-title {
      font-size: 9px;
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      text-align: center;
      margin-bottom: 6px;
    }

    .services-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 6px;
    }

    .s-card {
      background: #151e34;
      border: 1px solid #233152;
      border-radius: 6px;
      padding: 5px 4px;
      text-align: center;
    }

    .s-card-title {
      font-size: 9.5px;
      font-weight: 800;
      color: #ffffff;
    }

    .s-card-desc {
      font-size: 7.5px;
      color: #94a3b8;
      margin-top: 2px;
      line-height: 1.25;
    }

    /* Smart Footer Card (Matching Image 2 Bottom) */
    .smart-footer {
      margin-top: 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 8px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .sf-qr {
      width: 58px;
      height: 58px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 2px;
      flex-shrink: 0;
    }

    .sf-qr img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: contain;
    }

    .sf-center {
      flex: 1;
    }

    .sf-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #0f172a;
    }

    .sf-desc {
      font-size: 8.5px;
      color: #64748b;
      margin-top: 1px;
    }

    .sf-links {
      margin-top: 3px;
      font-size: 9px;
      font-weight: 700;
      color: #2563eb;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .sf-links .sf-sep {
      color: #cbd5e1;
      font-weight: 400;
    }

    .sf-whatsapp {
      margin-top: 2px;
      font-size: 9px;
      font-weight: 800;
      color: #047857;
    }

    .sf-meta {
      text-align: right;
      flex-shrink: 0;
    }

    .sf-sys {
      font-size: 8px;
      font-weight: 800;
      color: #94a3b8;
      letter-spacing: 0.5px;
    }

    .sf-ver {
      font-size: 13px;
      font-weight: 900;
      color: #0f172a;
      margin-top: 1px;
    }
  </style>
</head>
<body>
  <div class="a4-sheet">
    <!-- Top Decorative Gradient Accent Bar (Matching User Image 1) -->
    <div class="page-accent-top"></div>

    <!-- UPPER CONTAINER -->
    <div>
      <!-- 1. HEADER SECTION (Exact Image 1) -->
      <header class="header-row">
        <!-- Brand & Details -->
        <div class="brand-group">
          <div class="logo-container">
            <img src="${LOGO_DATA_URL}" alt="DESH Logo" />
          </div>

          <div class="brand-info">
            <h1>
              <span class="name-dark">DESH</span> <span class="name-blue">Digital Hub</span>
            </h1>
            <div class="brand-tagline">${SHOP_DETAILS.tagline}</div>
            
            <div class="contact-chips">
              <span>📍 ${SHOP_DETAILS.address}</span>
            </div>
            <div class="contact-chips">
              <span>📞 <strong>${SHOP_DETAILS.phone}</strong> <span class="chip-badge">Call / WhatsApp</span></span>
              <span>✉️ ${SHOP_DETAILS.email}</span>
            </div>
            <div class="contact-chips">
              <span>🌐 ${SHOP_DETAILS.website}</span>
            </div>
          </div>
        </div>

        <!-- Invoice Title & Meta (Exact Image 1 Right) -->
        <div class="invoice-meta">
          <div class="invoice-title">${data.title}</div>
          <div class="title-underline"></div>
          
          <div class="meta-line">
            Invoice No: <span class="inv-number">${data.invoiceNo}</span>
          </div>
          <div class="meta-line">
            Date: <strong>${data.dateStr}</strong>
          </div>
          <div class="meta-line">
            Time: <strong>${data.timeStr}</strong>
          </div>
          
          <div>
            <span class="status-badge">● ${data.paymentStatus}</span>
          </div>
        </div>
      </header>

      <!-- 2. CUSTOMER & REFERENCE CARD (Exact Image 1 Bottom) -->
      <section class="customer-card">
        <!-- Left: Customer -->
        <div>
          <div class="card-col-title">BILLED TO (CUSTOMER DETAILS)</div>
          <div class="cust-name">${data.customerName}</div>
          <div class="cust-sub">
            ${data.customerPhone ? `<span>📱 WhatsApp / Tel: <strong>${data.customerPhone}</strong></span>` : ''}
            <span>📍 ${data.customerArea || 'Melsiripura'}</span>
          </div>
        </div>

        <!-- Right: Reference & Payment Mode -->
        <div style="text-align: right;">
          <div class="card-col-title gray">SERVICE / APPLICATION REFERENCE</div>
          <div class="ref-line">${data.referenceText}</div>
          <div class="payment-mode-line" style="justify-content: flex-end;">
            <span>Payment Mode:</span>
            <span class="payment-pill">${data.paymentMethod}</span>
          </div>
        </div>
      </section>

      <!-- 3. SERVICES TABLE -->
      <section class="table-container">
        <table>
          <thead>
            <tr>
              <th style="width: 34px; text-align: center;">#</th>
              <th style="text-align: left;">Service / Item Description</th>
              <th style="width: 110px; text-align: center;">Category</th>
              <th style="width: 45px; text-align: center;">Qty</th>
              <th style="width: 95px; text-align: right;">Unit Price</th>
              <th style="width: 105px; text-align: right;">Amount (LKR)</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
      </section>

      <!-- 4. SUMMARY & TOTALS SECTION (Exact Image 2 Top) -->
      <section class="summary-section">
        <!-- Left: Guarantee Box & Signatures -->
        <div>
          <div class="guarantee-box">
            <div class="guarantee-header">
              <span>🗨️</span>
              <strong>Digital Delivery & Service Guarantee</strong>
            </div>
            <p>${data.notes}</p>
            ${data.warranty ? `
              <div class="warranty-note">
                🛡️ <strong>Warranty Coverage:</strong> ${data.warranty}
              </div>
            ` : ''}
          </div>

          <!-- Signatures (Exact Image 2) -->
          <div class="signatures-row">
            <div class="sig-col">
              <div class="sig-placeholder">&nbsp;</div>
              <div class="sig-line"></div>
              <div class="sig-lbl">Customer Signature</div>
            </div>
            <div class="sig-col">
              <div class="sig-shop">DESH DIGITAL HUB</div>
              <div class="sig-line"></div>
              <div class="sig-lbl">Authorized Signature / Stamp</div>
            </div>
          </div>
        </div>

        <!-- Right: Totals Card (Exact Image 2) -->
        <div class="totals-card">
          <div class="t-row">
            <span>Subtotal</span>
            <span class="t-val">${subtotalFormatted}</span>
          </div>

          <div class="t-row">
            <span>${discountLabel}</span>
            <span class="t-val" style="${data.discount > 0 ? 'color: #dc2626;' : ''}">
              ${data.discount > 0 ? `-${discountValFormatted}` : '0.00'}
            </span>
          </div>

          ${(data.advancePaid > 0 || data.balanceDue > 0) ? `
            <div class="t-row" style="${data.advancePaid > 0 ? 'color: #0284c7; font-weight: 700;' : ''}">
              <span>Paid / Advance (LKR)</span>
              <span class="t-val" style="${data.advancePaid > 0 ? 'color: #0284c7;' : ''}">${advanceFormatted}</span>
            </div>
          ` : `
            <div class="t-row">
              <span>Advance Paid (LKR)</span>
              <span class="t-val">0.00</span>
            </div>
          `}

          ${data.balanceDue > 0 ? `
            <div class="t-row" style="color: #ea580c; font-weight: 700;">
              <span>Balance Due (LKR)</span>
              <span class="t-val" style="color: #ea580c;">${balanceFormatted}</span>
            </div>
          ` : ''}

          <div class="t-divider"></div>

          <div class="t-row grand">
            <span>Grand Total</span>
            <span class="t-val">LKR ${grandTotalFormatted}</span>
          </div>

          <!-- NET TOTAL Dark Box (Exact Image 2) -->
          <div class="net-total-box">
            <div class="net-left">
              <div class="net-title">NET TOTAL</div>
              <div class="net-sub">Sri Lankan Rupees</div>
            </div>
            <div class="net-amt">LKR ${grandTotalFormatted}</div>
          </div>
        </div>
      </section>
    </div>

    <!-- LOWER CONTAINER: 5-PILLARS STRIP & SMART FOOTER (Exact Image 2 Bottom) -->
    <div>
      <!-- 5. 5-PILLAR CORE SERVICES STRIP (Exact Image 2) -->
      <section class="services-strip">
        <div class="services-strip-title">COMPLETE RANGE OF SERVICES AVAILABLE AT DESH DIGITAL HUB</div>
        <div class="services-grid">
          <div class="s-card">
            <div class="s-card-title">📄 Govt & Jobs</div>
            <div class="s-card-desc">Police, Exams, Passport, License, TIN</div>
          </div>
          <div class="s-card">
            <div class="s-card-title">🎨 CV & Graphics</div>
            <div class="s-card-desc">ATS CVs, Flyers, Cards & Softcopies</div>
          </div>
          <div class="s-card">
            <div class="s-card-title">💻 Remote Support</div>
            <div class="s-card-desc">AnyDesk Setup, Office, Drivers & Virus</div>
          </div>
          <div class="s-card">
            <div class="s-card-title">🌐 Web & Software</div>
            <div class="s-card-desc">Business Sites, E-Com & Cloud Apps</div>
          </div>
          <div class="s-card">
            <div class="s-card-title">🖨️ Hub & Print</div>
            <div class="s-card-desc">PC Repair, Print, Lamination & Bills</div>
          </div>
        </div>
      </section>

      <!-- 6. SMART FOOTER CARD (Exact Image 2 Bottom with Uploaded QR Code) -->
      <footer class="smart-footer">
        <!-- Uploaded QR Code -->
        <div class="sf-qr">
          <img src="${QR_CODE_DATA_URL}" alt="Scan QR Code" />
        </div>

        <!-- Center Information -->
        <div class="sf-center">
          <div class="sf-title">Scan for Online Services, Portfolio & Instant WhatsApp Chat</div>
          <div class="sf-desc">Need an online application, CV, or remote PC fix? Message us anytime — courier & online delivery available!</div>
          <div class="sf-links">
            <span>🔗 linktr.ee/deshonlinee</span>
            <span class="sf-sep">|</span>
            <span>🌐 desh.s.gy/desh-digital-hub</span>
          </div>
          <div class="sf-whatsapp">
            💬 WhatsApp: <strong>071 998 9000</strong>
          </div>
        </div>

        <!-- System Version & Seal -->
        <div class="sf-meta">
          <div class="sf-sys">SYSTEM GENERATED</div>
          <div class="sf-ver">${SHOP_DETAILS.systemVersion}</div>
        </div>
      </footer>
    </div>

    <!-- Bottom Decorative Gradient Accent Bar (Matching User Image 2) -->
    <div class="page-accent-bottom"></div>
  </div>
</body>
</html>`;
};

/**
 * Legacy Adapter Named Exports for Backwards-Compatibility
 */
export const generateInvoiceHtml = (sale) => {
  return generateA4InvoiceHtml(sale);
};

export const generateUtilityReceiptHtml = (sale) => {
  return generateA4InvoiceHtml(sale, { isUtility: true });
};

export const generateRepairInvoiceHtml = (job, isEstimate = false) => {
  return generateA4InvoiceHtml(job, { isRepair: true, isEstimate });
};

/**
 * Trigger window.print() preview cleanly using the single centralized A4 template.
 */
export const printInvoice = (source, options = {}) => {
  const invoiceData = normalizeToInvoiceData(source, options);
  const html = generateA4InvoiceHtml(invoiceData);
  const docFilename = getInvoiceFilename(invoiceData);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    if (typeof window !== 'undefined' && window.alert) {
      alert("Please allow popups to open the print preview.");
    }
    return false;
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.title = docFilename;
  printWindow.document.close();
  printWindow.focus();

  setTimeout(() => {
    printWindow.document.title = docFilename;
    printWindow.print();
    printWindow.close();
  }, 350);

  return true;
};
