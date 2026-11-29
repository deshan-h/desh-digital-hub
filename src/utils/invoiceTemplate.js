/**
 * Centralized Single Source of Truth for Invoice & Bill Printing
 * Re-exports the unified A4 print template from printService.js
 */
import { 
  generateA4InvoiceHtml, 
  normalizeToInvoiceData, 
  printInvoice,
  formatLKR,
  SHOP_DETAILS,
  CORE_SERVICES_PILLARS 
} from '../services/printService';

export {
  generateA4InvoiceHtml,
  normalizeToInvoiceData,
  printInvoice,
  formatLKR,
  SHOP_DETAILS,
  CORE_SERVICES_PILLARS
};

/**
 * Standard Sales & POS Invoice Generator (Centralized A4)
 */
export const generateInvoiceHtml = (sale) => {
  return generateA4InvoiceHtml(sale);
};

/**
 * Dedicated Utility Bill Payment Receipt Generator (Centralized A4)
 */
export const generateUtilityReceiptHtml = (sale) => {
  return generateA4InvoiceHtml(sale, { isUtility: true });
};

/**
 * Dedicated PC & Device Repair Invoice & Estimate Generator (Centralized A4)
 */
export const generateRepairInvoiceHtml = (job, isEstimate = false) => {
  return generateA4InvoiceHtml(job, { isRepair: true, isEstimate });
};
