import { format, isToday, isYesterday } from 'date-fns';
import { parseTimestamp } from '../../utils/helpers';

export const STATUS_STYLE_MAP = {
  Pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'In Diagnostics': 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  'In Progress': 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
  Completed: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
  Paid: 'bg-slate-700/40 text-slate-300 border-slate-600/40'
};

export const PRIORITY_STYLE_MAP = {
  Low: 'bg-slate-700/35 text-slate-300 border-slate-600/40',
  Standard: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
  Urgent: 'bg-red-500/15 text-red-400 border-red-500/30'
};

/** Computes net total, advance, discount, and remaining balance for a repair job. */
export function computeJobFinancials(job) {
  const partsTotal = (job.parts || []).reduce((sum, p) => sum + Number(p.sellingPrice || 0), 0);
  const calcTotal = (job.calcItems || []).reduce((sum, i) => sum + Number(i.amount || 0), 0);
  const total = (partsTotal + calcTotal) > 0
    ? (partsTotal + calcTotal)
    : Number(job.finalTotal || job.estCost || job.directEstCost || 0);
  const advance = Number(job.advancePayment || 0);
  const discount = Number(job.discount || 0);
  const finalPaid = Number(job.finalPayment || 0);
  const netTotal = Math.max(0, total - discount);
  const balance = Math.max(0, netTotal - advance - finalPaid);
  return { total: netTotal, advance, discount, balance };
}

/** Formats ticket timestamp into relative Today/Yesterday labels or dd MMM yyyy. */
export function formatTicketDate(createdAt) {
  if (!createdAt) return '-';
  try {
    const d = parseTimestamp(createdAt);
    if (isToday(d)) return `Today, ${format(d, 'HH:mm')}`;
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'dd MMM yyyy');
  } catch {
    return '-';
  }
}
