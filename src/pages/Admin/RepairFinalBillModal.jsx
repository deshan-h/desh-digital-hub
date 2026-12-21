import { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Wrench,
  User,
  Monitor,
  FileText,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { COMMON_REPAIR_SERVICES } from '../../constants';
import { notify } from '../../utils/toast';

const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150';

function buildInitialRows(job) {
  const existing = (job?.calcItems || [])
    .filter((i) => i && (i.desc?.trim() || Number(i.amount || 0) > 0 || Number(i.buyingPrice ?? i.cost ?? 0) > 0))
    .map((i) => ({
      desc: i.desc || '',
      cost: i.buyingPrice ?? i.cost ?? i.buyCost ?? '',
      sellingPrice: i.amount ?? ''
    }));
  if (existing.length > 0) return existing;
  return [{ desc: '', cost: '', sellingPrice: '' }];
}

/**
 * Inner modal body keyed by job id so initial rows & totals reset cleanly per job.
 */
function FinalBillModalBody({
  job,
  saving,
  onClose,
  onSaveFinalBill
}) {
  const [rows, setRows] = useState(() => buildInitialRows(job));
  const [discount, setDiscount] = useState(() => Number(job.discount || 0));
  const [warrantyDays, setWarrantyDays] = useState(() => Number(job.warrantyDays || 0));

  const legacyParts = Array.isArray(job.parts) ? job.parts : [];
  const legacyPartsSelling = legacyParts.reduce((s, p) => s + Number(p.sellingPrice || 0), 0);
  const legacyPartsCost = legacyParts.reduce((s, p) => s + Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0), 0);

  const itemsSelling = rows.reduce((s, r) => s + Number(r.sellingPrice || 0), 0);
  const itemsCost = rows.reduce((s, r) => s + Number(r.cost || 0), 0);

  const subtotal = itemsSelling + legacyPartsSelling;
  const totalCost = itemsCost + legacyPartsCost;
  const discountVal = Math.max(0, Number(discount || 0));
  const finalTotal = Math.max(0, subtotal - discountVal);
  const advancePaid = Number(job.advancePayment || 0);
  const balanceDue = Math.max(0, finalTotal - advancePaid);
  const netProfit = finalTotal - totalCost;

  const updateRow = (idx, field, value) => {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, { desc: '', cost: '', sellingPrice: '' }]);
  };

  const handleRemoveRow = (idx) => {
    setRows((prev) => {
      if (prev.length === 1) return [{ desc: '', cost: '', sellingPrice: '' }];
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleQuickAddService = (service) => {
    setRows((prev) => {
      if (prev.length === 1 && !prev[0].desc.trim() && !prev[0].cost && !prev[0].sellingPrice) {
        return [{ desc: service.name, cost: '', sellingPrice: service.price }];
      }
      return [...prev, { desc: service.name, cost: '', sellingPrice: service.price }];
    });
  };

  const handleSubmit = (shouldPrint) => {
    const validRows = rows.filter(
      (r) => r.desc.trim() || Number(r.sellingPrice || 0) > 0 || Number(r.cost || 0) > 0
    );

    if (validRows.length === 0 && legacyParts.length === 0) {
      notify.error('Please add at least one Component or Service item for the final bill.');
      return;
    }

    const missingDesc = validRows.some((r) => !r.desc.trim());
    if (missingDesc) {
      notify.error('Please enter a Component / Service name for every billing row.');
      return;
    }

    const normalizedCalcItems = validRows.map((r) => {
      const c = Number(r.cost || 0);
      const s = Number(r.sellingPrice || 0);
      return {
        desc: r.desc.trim(),
        amount: s,
        buyingPrice: c,
        cost: c,
        buyCost: c
      };
    });

    const repairPerformedSummary = [
      ...legacyParts.map((p) => p.name).filter(Boolean),
      ...normalizedCalcItems.map((i) => i.desc)
    ].join(', ');

    onSaveFinalBill(
      {
        calcItems: normalizedCalcItems,
        discount: discountVal,
        warrantyDays: Math.max(0, Number(warrantyDays || 0)),
        totalCost,
        finalTotal,
        profit: Math.max(0, netProfit),
        repairPerformed: repairPerformedSummary
      },
      shouldPrint
    );
  };

  const deviceTitle = job.brandModel || job.deviceType || 'Computer';
  const ticketCode = `#DESH-REP-${(job.id || '').slice(0, 6).toUpperCase()}`;

  return (
    <div
      className="w-full max-w-4xl max-h-[92vh] bg-[#0F1521] border border-[#1F2A3F] rounded-[14px] shadow-2xl flex flex-col overflow-hidden text-[#F8FAFC]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal Header */}
      <div className="px-5 py-3.5 bg-[#141B2A] border-b border-[#1E293B] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] tracking-tight">
                Ready for Collection — Final Repair Bill
              </h3>
              <span className="px-2 py-0.5 rounded bg-[#1A2234] border border-[#2A354D] font-mono text-[11px] font-semibold text-[#CBD5E1]">
                {ticketCode}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/30 text-[10px] font-semibold text-[#4ADE80]">
                Ready for Collection
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              Enter completed components &amp; services below. Device &amp; technician details are locked from intake.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer shrink-0"
          title="Close modal"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-4 flex-1 min-h-0">
        {/* Read-Only Job Info Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-3.5 text-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <User className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold block">
                Customer
              </span>
              <span className="font-semibold text-[#F8FAFC] block truncate">{job.customerName}</span>
              <span className="text-[11px] text-[#94A3B8] font-mono">
                {job.whatsapp || 'No phone'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 min-w-0">
            <Monitor className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold block">
                Device &amp; Fault (Locked)
              </span>
              <span className="font-semibold text-[#F8FAFC] block truncate" title={deviceTitle}>
                {deviceTitle}
              </span>
              <span className="text-[11px] text-[#94A3B8] block truncate" title={job.issue}>
                {job.serial ? `S/N: ${job.serial} • ` : ''}{job.issue || 'Diagnostic'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 min-w-0">
            <Wrench className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold block">
                Technician &amp; Intake Quote
              </span>
              <span className="font-semibold text-[#F8FAFC] block truncate">
                {job.assignedTechnician || 'DESH Digital Hub'}
              </span>
              <span className="text-[11px] text-[#94A3B8] font-mono">
                Est: LKR {Number(job.estCost || job.directEstCost || 0).toLocaleString()} &bull; Adv: LKR {advancePaid.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Raw Intake Estimation Reference (If recorded during intake) */}
        {job.repairEstimation && job.repairEstimation.trim() && (
          <div className="bg-[#0B0F17] border border-[#1F2A3F] rounded-[10px] px-3.5 py-2.5 flex items-start gap-2.5">
            <FileText className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold block mb-0.5">
                Intake Estimation Notes (Reference Only)
              </span>
              <pre className="text-xs text-[#CBD5E1] font-mono whitespace-pre-wrap leading-relaxed">
                {job.repairEstimation}
              </pre>
            </div>
          </div>
        )}

        {/* Quick-Add Common Services */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#94A3B8] mr-1">Quick Add Service:</span>
          {COMMON_REPAIR_SERVICES.map((svc) => (
            <button
              key={svc.name}
              type="button"
              onClick={() => handleQuickAddService(svc)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[11px] font-medium text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3 text-[#3B82F6]" />
              <span>{svc.name}</span>
            </button>
          ))}
        </div>

        {/* Final Bill Items Table */}
        <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B0F17] border-b border-[#1F2A3F] text-[10px] uppercase font-semibold tracking-wider text-[#64748B]">
                  <th className="px-3.5 py-2.5">Component / Service</th>
                  <th className="px-3 py-2.5 text-right w-36">Cost (LKR)</th>
                  <th className="px-3 py-2.5 text-right w-40">Selling Price (LKR)</th>
                  <th className="px-3 py-2.5 text-right w-32">Profit (LKR)</th>
                  <th className="px-2 py-2.5 text-center w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A3F] text-xs">
                {legacyParts.map((p, i) => {
                  const pCost = Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0);
                  const pSell = Number(p.sellingPrice || 0);
                  return (
                    <tr key={`legacy-part-${i}`} className="bg-[#0B0F17]/40 text-[#94A3B8]">
                      <td className="px-3.5 py-2 font-medium text-[#CBD5E1]">{p.name} (Stock Part)</td>
                      <td className="px-3 py-2 text-right font-mono">{pCost.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right font-mono text-[#F8FAFC]">{pSell.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right font-mono text-[#22C55E]">
                        {(pSell - pCost).toLocaleString()}
                      </td>
                      <td className="px-2 py-2 text-center text-[10px] text-[#64748B]">Locked</td>
                    </tr>
                  );
                })}

                {rows.map((row, idx) => {
                  const c = Number(row.cost || 0);
                  const s = Number(row.sellingPrice || 0);
                  const rowProfit = s - c;

                  return (
                    <tr key={idx} className="hover:bg-[#1A2234]/40 transition-colors">
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={row.desc}
                          onChange={(e) => updateRow(idx, 'desc', e.target.value)}
                          placeholder="e.g. 500GB NVMe SSD / Keyboard / OS Install..."
                          className={INPUT_CLASS}
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.cost === 0 || row.cost === '0' ? '' : row.cost}
                          onChange={(e) =>
                            updateRow(idx, 'cost', e.target.value === '' ? '' : Number(e.target.value))
                          }
                          placeholder="0.00"
                          className={`${INPUT_CLASS} font-mono text-right`}
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.sellingPrice === 0 || row.sellingPrice === '0' ? '' : row.sellingPrice}
                          onChange={(e) =>
                            updateRow(idx, 'sellingPrice', e.target.value === '' ? '' : Number(e.target.value))
                          }
                          placeholder="0.00"
                          className={`${INPUT_CLASS} font-mono text-right`}
                        />
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-mono font-semibold whitespace-nowrap ${
                          rowProfit >= 0 ? 'text-[#22C55E]' : 'text-rose-400'
                        }`}
                      >
                        {rowProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="p-1.5 rounded-md text-[#64748B] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Remove row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-3.5 py-2.5 bg-[#0B0F17]/60 border-t border-[#1F2A3F] flex items-center justify-between">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Add Component / Service</span>
            </button>

            <span className="text-[11px] text-[#64748B]">
              {rows.length} {rows.length === 1 ? 'line item' : 'line items'}
            </span>
          </div>
        </div>

        {/* Bottom Adjustments + Live Totals / Advance / Profit Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
          {/* Left: Discount & Warranty */}
          <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 space-y-3">
            <h4 className="text-xs font-semibold text-[#F8FAFC]">Bill Adjustments &amp; Warranty</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#94A3B8] mb-1">
                  Discount (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={discount === 0 || discount === '0' ? '' : discount}
                  onChange={(e) => setDiscount(e.target.value === '' ? 0 : Number(e.target.value))}
                  placeholder="0.00"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#94A3B8] mb-1">
                  Warranty (Days)
                </label>
                <div className="relative">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    min="0"
                    value={warrantyDays === 0 || warrantyDays === '0' ? '' : warrantyDays}
                    onChange={(e) => setWarrantyDays(e.target.value === '' ? 0 : Number(e.target.value))}
                    placeholder="0"
                    className={`${INPUT_CLASS} pl-8 font-mono`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Financial Summary */}
          <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between text-[#94A3B8]">
              <span className="font-sans">Total Component Cost</span>
              <span>LKR {totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="font-sans">Selling Price Subtotal</span>
              <span>LKR {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            {discountVal > 0 && (
              <div className="flex items-center justify-between text-amber-400">
                <span className="font-sans">Discount</span>
                <span>- LKR {discountVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}

            <div className="border-t border-[#1F2A3F] pt-2 flex items-center justify-between text-[#F8FAFC] font-bold text-sm">
              <span className="font-sans">Final Bill Total</span>
              <span>LKR {finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>

            <div className="flex items-center justify-between text-[#94A3B8]">
              <span className="font-sans">Advance Paid</span>
              <span>- LKR {advancePaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="px-3 py-2 rounded-lg bg-[#3B82F6]/10 border border-[#3B82F6]/30 flex flex-col">
                <span className="text-[10px] font-sans font-medium text-[#94A3B8]">Balance Due</span>
                <span className="text-xs font-bold text-[#60A5FA]">
                  LKR {balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div
                className={`px-3 py-2 rounded-lg border flex flex-col ${
                  netProfit >= 0
                    ? 'bg-[#22C55E]/10 border-[#22C55E]/30'
                    : 'bg-rose-500/10 border-rose-500/30'
                }`}
              >
                <span className="text-[10px] font-sans font-medium text-[#94A3B8] inline-flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-[#22C55E]" />
                  <span>Net Profit</span>
                </span>
                <span className={`text-xs font-bold ${netProfit >= 0 ? 'text-[#4ADE80]' : 'text-rose-400'}`}>
                  LKR {netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Footer */}
      <div className="px-5 py-3.5 bg-[#141B2A] border-t border-[#1E293B] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#CBD5E1] cursor-pointer transition-colors"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit(false)}
          className="px-4 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#22C55E]/40 text-xs font-semibold text-[#4ADE80] cursor-pointer transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Ready for Collection'}</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit(true)}
          className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Save &amp; Print Final Bill</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Modal triggered when marking a repair job as Ready for Collection to finalize components, cost, and selling price.
 */
export default function RepairFinalBillModal({
  isOpen,
  job,
  saving = false,
  onClose,
  onSaveFinalBill
}) {
  if (!isOpen || !job) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <FinalBillModalBody
        key={`${job.id}-${job.updatedAt || job.status || ''}`}
        job={job}
        saving={saving}
        onClose={onClose}
        onSaveFinalBill={onSaveFinalBill}
      />
    </div>
  );
}
