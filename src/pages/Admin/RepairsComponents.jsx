import { useState } from 'react';
import { format } from 'date-fns';
import {
  Save,
  Trash2,
  Plus,
  Printer,
  Send,
  Check,
  MessageSquare,
  Monitor,
  Cpu,
  ShieldCheck,
  Sparkles,
  Zap,
  Gauge,
  Droplets,
  Globe,
  Clock,
  ArrowLeft,
  ChevronDown,
  SlidersHorizontal
} from 'lucide-react';
import logo from '../../assets/logo.webp';
import { parseTimestamp } from '../../utils/helpers';
import { COMMON_REPAIR_SERVICES } from '../../constants';
import { notify } from '../../utils/toast';
import { SingleDateCalendarPicker } from '../../components/common/SystemCalendarDropdown';
import SendSmsBillModal from '../../components/common/SendSmsBillModal';
import { buildRepairIntakeSms, validateTextLkPhone } from '../../services/smsService';

export const RepairBillModal = ({
  isOpen,
  onClose,
  viewingJob,
  printEstimate,
  printFinalBill
}) => {
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  if (!isOpen || !viewingJob) return null;

  const isComplete = viewingJob.status === 'Completed' || viewingJob.status === 'Paid';
  const advance = Number(viewingJob.advancePayment || 0);
  const disc = Number(viewingJob.discount || 0);

  const handleWhatsAppSend = () => {
    const itemsText = [];
    if (viewingJob.parts && viewingJob.parts.length > 0) {
      viewingJob.parts.forEach(p => itemsText.push(`- ${p.name}: Rs ${p.sellingPrice.toFixed(2)}`));
    }
    if (viewingJob.calcItems && viewingJob.calcItems.length > 0) {
      viewingJob.calcItems.filter(i => i.desc).forEach(p => itemsText.push(`- ${p.desc}: Rs ${Number(p.amount || 0).toFixed(2)}`));
    }
    const itemsString = itemsText.length > 0 ? `\n\nServices & Items:\n${itemsText.join('\n')}\n` : '\n';

    let msg;
    if (isComplete) {
      const discountStr = disc > 0 ? `\nDiscount: Rs ${disc.toFixed(2)}` : '';
      msg = `Hello ${viewingJob.customerName},\n\nYour repair job (Job #${viewingJob.id.slice(0, 6).toUpperCase()}) for ${viewingJob.deviceType} is now ${viewingJob.status}.${itemsString}\nTotal Bill: Rs ${Number(viewingJob.finalTotal || 0).toFixed(2)}${discountStr}\n\nThank you for choosing DESH Digital Hub.`;
    } else {
      const balance = Math.max(0, Number(viewingJob.estCost || 0) - advance - disc);
      const discountStr = disc > 0 ? `\nDiscount: Rs ${disc.toFixed(2)}` : '';
      msg = `Hello ${viewingJob.customerName},\n\nHere is your repair estimate (Job #${viewingJob.id.slice(0, 6).toUpperCase()}) for ${viewingJob.deviceType}.${itemsString}\nEstimated Cost: Rs ${Number(viewingJob.estCost || 0).toFixed(2)}\nAdvance Paid: Rs ${advance.toFixed(2)}${discountStr}\nBalance: Rs ${balance.toFixed(2)}\n\nThank you for choosing DESH Digital Hub.`;
    }

    let formattedNum = viewingJob.whatsapp.replace(/\D/g, '');
    if (formattedNum.startsWith('0')) formattedNum = '94' + formattedNum.substring(1);
    window.open(`https://wa.me/${formattedNum}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white text-slate-900 border border-slate-200 rounded-xl w-full max-w-sm flex flex-col shadow-2xl overflow-hidden slide-in-from-bottom-8 font-mono">
        <div className="p-6 overflow-y-auto max-h-[75vh] custom-scrollbar">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-2">
              <img src={logo} alt="DESH Digital Hub" className="h-20 object-contain" />
            </div>
            <p className="text-sm">204/1, Pitapahamuna, Melsiripura</p>
            <p className="text-sm">Tel: 071 998 9000</p>
            <div className="mt-3 font-bold uppercase text-lg border-b-2 border-dashed border-slate-300 pb-2">
              {isComplete ? 'FINAL BILL' : 'REPAIR ESTIMATE'}
            </div>
          </div>

          <div className="text-sm space-y-1 mb-4 border-b-2 border-dashed border-slate-300 pb-4">
            <div className="flex justify-between">
              <span className="font-semibold">Job No:</span>
              <span>#{viewingJob.id.slice(0, 6).toUpperCase()}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Date:</span>
              <span>{viewingJob.createdAt ? format(parseTimestamp(viewingJob.createdAt), 'dd/MM/yyyy p') : ''}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Customer:</span>
              <span>{viewingJob.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Device:</span>
              <span>{viewingJob.deviceType}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Issue:</span>
              <span className="text-right max-w-[180px]">{viewingJob.issue}</span>
            </div>
          </div>

          <div className="mb-4 text-sm border-b-2 border-dashed border-slate-300 pb-4">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="text-left py-1">Description</th>
                  <th className="text-right py-1">Amount</th>
                </tr>
              </thead>
              <tbody>
                {isComplete ? (
                  <>
                    {(viewingJob.parts || []).map((p, idx) => (
                      <tr key={idx}>
                        <td className="py-1">{p.name}</td>
                        <td className="text-right py-1">{(Number(p.sellingPrice) || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                    {Number(viewingJob.laborCharge) > 0 && (
                      <tr>
                        <td className="py-1">Labor Charge</td>
                        <td className="text-right py-1">{(Number(viewingJob.laborCharge) || 0).toFixed(2)}</td>
                      </tr>
                    )}
                    {Number(viewingJob.discount) > 0 && (
                      <tr>
                        <td className="py-1">Discount</td>
                        <td className="text-right py-1">-{(Number(viewingJob.discount) || 0).toFixed(2)}</td>
                      </tr>
                    )}
                  </>
                ) : (
                  <>
                    {viewingJob.calcItems && viewingJob.calcItems.length > 0 && viewingJob.calcItems.some(i => i.desc) ? (
                      viewingJob.calcItems.filter(i => i.desc).map((p, idx) => (
                        <tr key={idx}>
                          <td className="py-1">{p.desc}</td>
                          <td className="text-right py-1">{(Number(p.amount) || 0).toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="2" className="py-2 text-slate-500 italic text-center">
                          Reason: {viewingJob.estCostReason || 'N/A'}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="text-sm space-y-1 mb-6">
            {isComplete ? (
              <>
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>Rs {((viewingJob.parts || []).reduce((sum, p) => sum + p.sellingPrice, 0) + Number(viewingJob.laborCharge || 0) - Number(viewingJob.discount || 0)).toFixed(2)}</span>
                </div>
                {Number(viewingJob.advancePayment) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Advance Paid:</span>
                    <span>- Rs {Number(viewingJob.advancePayment).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg mt-2 pt-2 border-t border-slate-300">
                  <span>FINAL TOTAL:</span>
                  <span>Rs {Number(viewingJob.finalTotal || 0).toFixed(2)}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between font-bold text-lg">
                  <span>EST. TOTAL:</span>
                  <span>Rs {Number(viewingJob.estCost || 0).toFixed(2)}</span>
                </div>
                {Number(viewingJob.advancePayment) > 0 && (
                  <div className="flex justify-between text-slate-600 mt-1">
                    <span>ADVANCE PAID:</span>
                    <span>- Rs {Number(viewingJob.advancePayment).toFixed(2)}</span>
                  </div>
                )}
                {Number(viewingJob.discount) > 0 && (
                  <div className="flex justify-between text-red-500 mt-1">
                    <span>DISCOUNT:</span>
                    <span>- Rs {Number(viewingJob.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg mt-2 pt-2 border-t border-slate-300">
                  <span>BALANCE:</span>
                  <span>Rs {Math.max(0, Number(viewingJob.estCost || 0) - Number(viewingJob.advancePayment || 0) - Number(viewingJob.discount || 0)).toFixed(2)}</span>
                </div>
              </>
            )}
          </div>

          <div className="text-center text-xs text-slate-500">
            {!(viewingJob.status === 'Completed' || viewingJob.status === 'Delivered') && (
              <div className="mb-2">*This is only an estimate.*</div>
            )}
            <div>Thank you for your business!</div>
          </div>
        </div>

        <div className="p-4 bg-slate-100 flex justify-end gap-3 border-t border-slate-200">
          <div className="flex gap-2">
            {viewingJob.whatsapp && (
              <button
                onClick={handleWhatsAppSend}
                className="px-4 py-2 font-sans font-bold bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center gap-2 transition-colors shadow-md cursor-pointer"
              >
                <Send className="w-4 h-4" /> WhatsApp
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsSmsModalOpen(true)}
              className="px-4 py-2 font-sans font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors shadow-md cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" /> Send SMS
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 font-sans font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
          <button
            onClick={() => {
              if (isComplete) {
                printFinalBill(viewingJob);
              } else {
                printEstimate(viewingJob);
              }
            }}
            className="px-4 py-2 font-sans font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-2 transition-colors shadow-md cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Bill
          </button>
        </div>
      </div>

      <SendSmsBillModal
        isOpen={isSmsModalOpen}
        onClose={() => setIsSmsModalOpen(false)}
        invoiceData={viewingJob}
        options={{ isRepair: true, isEstimate: !isComplete }}
        initialPhone={viewingJob.whatsapp || ''}
      />
    </div>
  );
};

const DEVICE_CATEGORIES = ['Laptop', 'Desktop', 'All-In-One', 'Component'];
const DEFAULT_TECHNICIANS = ['DESH Digital Hub'];
const BASE_ACCESSORIES = [
  'Charger / Adapter',
  'Laptop Bag',
  'Wireless Mouse',
  'Power Cord',
  'External Drive',
  'No Accessories'
];
const COMMON_FAULTS = [
  { id: 'No Power', label: 'No Power', icon: Zap },
  { id: 'Display Issue', label: 'Display Issue', icon: Monitor },
  { id: 'Slow / Performance', label: 'Slow / Performance', icon: Gauge },
  { id: 'Water Damage', label: 'Water Damage', icon: Droplets },
  { id: 'OS / Software', label: 'OS / Software', icon: Globe },
  { id: 'Hardware Upgrade', label: 'Hardware Upgrade', icon: Cpu }
];

const CARD_SURFACE_CLASS = 'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-3.5 sm:p-4 flex flex-col justify-between';
const LABEL_CLASS = 'block text-[11px] font-medium text-[#94A3B8] mb-1';
const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150';

const readSavedList = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

/**
 * Computer Repairing Intake Form matching flat Obsidian/Slate SaaS workspace aesthetic.
 * Integrates seamlessly with Repairs.jsx state, Supabase persistence, and print triggers.
 */
export const RepairIntakeForm = ({
  selectedRepair,
  ticketNumber,
  onBackToJobs,
  handleSaveJob,
  editCustomerName,
  setEditCustomerName,
  editWhatsapp,
  setEditWhatsapp,
  customerEmail,
  setCustomerEmail,
  enableWhatsappUpdates,
  setEnableWhatsappUpdates,
  editDeviceType,
  setEditDeviceType,
  brandModel,
  setBrandModel,
  editSerial,
  setEditSerial,
  securityPasscode,
  setSecurityPasscode,
  physicalCondition,
  setPhysicalCondition,
  assignedTechnician,
  setAssignedTechnician,
  repairEstimation,
  setRepairEstimation,
  directEstCost,
  setDirectEstCost,
  estimatedCompletion,
  setEstimatedCompletion,
  accessories,
  setAccessories,
  commonFaults,
  setCommonFaults,
  editIssue,
  setEditIssue,
  modalStatus,
  setModalStatus,
  warrantyDays,
  setWarrantyDays,
  discount,
  setDiscount,
  editAdvancePayment,
  setEditAdvancePayment,
  editFinalPayment,
  editCalcItems,
  setEditCalcItems,
  handleQuickAdd,
  partsTotal,
  printFinalBill,
  hasPendingBalanceToComplete
}) => {
  const [showAdvancedBilling, setShowAdvancedBilling] = useState(Boolean(selectedRepair));
  const [customTechnicians, setCustomTechnicians] = useState(() => readSavedList('desh_repair_technicians', []));
  const [addingTech, setAddingTech] = useState(false);
  const [newTechName, setNewTechName] = useState('');

  const [customAccessories, setCustomAccessories] = useState(() => readSavedList('desh_custom_accessories', []));
  const [addingAccessory, setAddingAccessory] = useState(false);
  const [newAccessoryName, setNewAccessoryName] = useState('');
  const [intakeSmsPreset, setIntakeSmsPreset] = useState(null);

  const technicianList = Array.from(
    new Set([...DEFAULT_TECHNICIANS, ...customTechnicians, ...(assignedTechnician ? [assignedTechnician] : [])])
  );
  const accessoryList = Array.from(
    new Set([...BASE_ACCESSORIES, ...customAccessories, ...accessories])
  );

  const handleAddTechnician = () => {
    const trimmed = newTechName.trim();
    if (!trimmed) return;
    const next = Array.from(new Set([...customTechnicians, trimmed]));
    setCustomTechnicians(next);
    try {
      localStorage.setItem('desh_repair_technicians', JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    setAssignedTechnician(trimmed);
    setNewTechName('');
    setAddingTech(false);
  };

  const handleAddCustomAccessory = () => {
    const trimmed = newAccessoryName.trim();
    if (!trimmed) return;
    const nextCustom = Array.from(new Set([...customAccessories, trimmed]));
    setCustomAccessories(nextCustom);
    try {
      localStorage.setItem('desh_custom_accessories', JSON.stringify(nextCustom));
    } catch {
      // Ignore quota errors
    }
    const withoutNone = accessories.filter(a => a !== 'No Accessories');
    if (!withoutNone.includes(trimmed)) {
      setAccessories([...withoutNone, trimmed]);
    }
    setNewAccessoryName('');
    setAddingAccessory(false);
  };

  // Keep balance calculation live across both direct intake estCost and itemized parts/services
  const itemizedSubtotal = editCalcItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const effectiveEstCost = itemizedSubtotal > 0
    ? (partsTotal || 0) + itemizedSubtotal
    : Number(directEstCost || 0);
  const advanceVal = Number(editAdvancePayment || 0);
  const discountVal = Number(discount || 0);
  const balanceDue = Math.max(0, effectiveEstCost - advanceVal - discountVal - Number(editFinalPayment || 0));

  const totalBuyingCost =
    editCalcItems.reduce((sum, item) => sum + Number(item.buyingPrice ?? item.cost ?? item.buyCost ?? 0), 0) +
    ((selectedRepair?.parts || []).reduce((sum, p) => sum + Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0), 0));
  const estimatedProfit = Math.max(0, effectiveEstCost - totalBuyingCost - discountVal);

  const activeCategory = DEVICE_CATEGORIES.includes(editDeviceType) ? editDeviceType : 'Laptop';

  const handleToggleAccessory = (item) => {
    if (item === 'No Accessories') {
      setAccessories(accessories.includes('No Accessories') ? [] : ['No Accessories']);
      return;
    }
    const withoutNone = accessories.filter(a => a !== 'No Accessories');
    if (withoutNone.includes(item)) {
      setAccessories(withoutNone.filter(a => a !== item));
    } else {
      setAccessories([...withoutNone, item]);
    }
  };

  const handleToggleFault = (faultId) => {
    if (commonFaults.includes(faultId)) {
      setCommonFaults(commonFaults.filter(f => f !== faultId));
    } else {
      setCommonFaults([...commonFaults, faultId]);
    }
  };

  const formattedDue = (() => {
    if (!estimatedCompletion) return 'TBD';
    try {
      return format(new Date(estimatedCompletion), 'dd MMM');
    } catch {
      return estimatedCompletion;
    }
  })();

  const colomboTimeStr = (() => {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Colombo',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(new Date()).toUpperCase();
    } catch {
      return '';
    }
  })();

  const handleSendIntakeWhatsApp = () => {
    const cleanPhone = (editWhatsapp || '').replace(/\D/g, '');
    if (!cleanPhone) {
      notify.error('Please enter a valid Contact Number (+94) first.');
      return;
    }
    const formattedPhone = cleanPhone.startsWith('0') ? `94${cleanPhone.slice(1)}` : cleanPhone;
    const customerDisplay = (editCustomerName || 'Customer').trim();
    const deviceDisplay = brandModel?.trim() ? `${activeCategory} - ${brandModel.trim()}` : activeCategory;
    const accText = accessories.length > 0 ? accessories.join(', ') : 'None';
    const faultText = editIssue?.trim() || commonFaults.join(', ') || 'Diagnostic Check';
    const estNotesText = repairEstimation?.trim() ? `\n*Estimation Details:*\n${repairEstimation.trim()}` : '';

    const message =
      `Hello ${customerDisplay},\n\n` +
      `Your device has been checked in at *DESH Digital Hub*.\n` +
      `*Ticket:* #${ticketNumber}\n` +
      `*Device:* ${deviceDisplay}\n` +
      `*Accessories:* ${accText}\n` +
      `*Reported Fault:* ${faultText}` +
      `${estNotesText}\n` +
      `*Estimated Cost:* LKR ${effectiveEstCost.toLocaleString()}\n` +
      `*Advance Paid:* LKR ${advanceVal.toLocaleString()}\n` +
      `*Balance Due:* LKR ${balanceDue.toLocaleString()}\n` +
      `*Est. Completion:* ${formattedDue}\n\n` +
      `Thank you for trusting DESH Digital Hub!`;

    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const handleOpenIntakeSmsModal = () => {
    const customerDisplay = (editCustomerName || 'Customer').trim();
    const deviceDisplay = brandModel?.trim() ? `${activeCategory} - ${brandModel.trim()}` : activeCategory;
    const faultText = editIssue?.trim() || commonFaults.join(', ') || 'Diagnostic Check';
    setIntakeSmsPreset(
      buildRepairIntakeSms({
        ticketNumber,
        customerName: customerDisplay,
        deviceDisplay,
        faultText,
        estCost: effectiveEstCost,
        advancePaid: advanceVal,
        balanceDue,
        dueDate: formattedDue
      })
    );
  };

  return (
    <div
      className={`w-full h-full bg-[#0B0F17] text-[#F8FAFC] p-2 sm:p-3 flex flex-col gap-3 ${
        showAdvancedBilling ? 'overflow-y-auto custom-scrollbar' : 'overflow-y-auto xl:overflow-hidden custom-scrollbar'
      }`}
    >
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-[#1E293B] pb-2.5 shrink-0">
        <div className="space-y-0.5">
          <h1 className="text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-tight">
            Computer Repairing Intake Form
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
            <span>Create a new repair job ticket and customer receipt</span>
            <span className="px-2 py-0.5 rounded bg-[#1A2234] border border-[#2A354D] font-mono text-[10px] font-medium text-[#CBD5E1]">
              TICKET #{ticketNumber}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#1A2234] border border-[#2A354D] text-[10px] font-medium text-[#94A3B8]">
              {selectedRepair ? modalStatus : 'Draft'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {colomboTimeStr && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F1521] border border-[#1E293B] text-[11px] font-mono text-[#94A3B8]">
              <Clock className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>{colomboTimeStr} - Colombo</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowAdvancedBilling(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
              showAdvancedBilling
                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#60A5FA]'
                : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Parts &amp; Status</span>
          </button>

          <button
            type="button"
            onClick={onBackToJobs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#F8FAFC] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span>Repair Jobs</span>
          </button>
        </div>
      </div>

      {/* Top Row: 3-Column Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {/* Card 1: Customer Information */}
        <section className={CARD_SURFACE_CLASS}>
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Customer Information</h2>

            <div>
              <label className={LABEL_CLASS}>
                Customer Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={editCustomerName}
                onChange={e => setEditCustomerName(e.target.value)}
                placeholder="Kasun Perera"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Contact Number</label>
              <input
                type="text"
                value={editWhatsapp}
                onChange={e => setEditWhatsapp(e.target.value)}
                placeholder="0771234567 or 94771234567"
                className={INPUT_CLASS}
              />
              {editWhatsapp.trim() && (() => {
                const check = validateTextLkPhone(editWhatsapp);
                return (
                  <p className={`mt-1 text-[10px] font-mono ${check.valid ? 'text-[#4ADE80]' : 'text-rose-400'}`}>
                    {check.valid ? `Text.lk: ${check.formatted}` : check.error}
                  </p>
                );
              })()}
            </div>

            <div>
              <label className={LABEL_CLASS}>Email</label>
              <input
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                placeholder="kasun.perera@gmail.com"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="mt-3 pt-1 flex items-center gap-2 cursor-pointer select-none">
            <button
              type="button"
              role="checkbox"
              aria-checked={enableWhatsappUpdates}
              onClick={() => setEnableWhatsappUpdates(!enableWhatsappUpdates)}
              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors duration-150 shrink-0 cursor-pointer ${
                enableWhatsappUpdates
                  ? 'bg-[#22C55E] border-[#22C55E] text-[#0B0F17]'
                  : 'bg-[#1A2234] border-[#2A354D]'
              }`}
            >
              {enableWhatsappUpdates && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
            <span className="text-xs text-[#94A3B8]">
              Enable WhatsApp updates &amp; automated receipt
            </span>
          </label>
        </section>

        {/* Card 2: Device Specifications */}
        <section className={CARD_SURFACE_CLASS}>
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Device Specifications</h2>

            <div>
              <label className={LABEL_CLASS}>Device Category</label>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#1A2234] border border-[#2A354D]">
                {DEVICE_CATEGORIES.map(cat => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEditDeviceType(cat)}
                      className={`py-1 px-2 rounded-md text-[11px] font-medium transition-colors duration-150 cursor-pointer truncate ${
                        active
                          ? 'bg-[#3B82F6]/25 border border-[#3B82F6]/50 text-[#F8FAFC]'
                          : 'border border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Brand &amp; Model</label>
              <input
                type="text"
                value={brandModel}
                onChange={e => setBrandModel(e.target.value)}
                placeholder="ASUS ROG Zephyrus G14 (2023)"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>Serial / Service Tag</label>
                <input
                  type="text"
                  value={editSerial}
                  onChange={e => setEditSerial(e.target.value)}
                  placeholder="SN-7489201-G14"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Security / Passcode</label>
                <input
                  type="text"
                  value={securityPasscode}
                  onChange={e => setSecurityPasscode(e.target.value)}
                  placeholder="PIN: 7482"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Physical Condition</label>
              <textarea
                rows={2}
                value={physicalCondition}
                onChange={e => setPhysicalCondition(e.target.value)}
                placeholder="Minor scratches on bottom casing, screen and keyboard intact."
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>
          </div>
        </section>

        {/* Card 3: Service & Cost Estimation */}
        <section className={`${CARD_SURFACE_CLASS} md:col-span-2 xl:col-span-1`}>
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Service &amp; Cost Estimation</h2>

            <div>
              <label className={LABEL_CLASS}>Assigned Technician</label>
              {addingTech ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    value={newTechName}
                    onChange={e => setNewTechName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTechnician();
                      }
                      if (e.key === 'Escape') setAddingTech(false);
                    }}
                    placeholder="Technician name..."
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={handleAddTechnician}
                    className="px-2.5 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium cursor-pointer shrink-0"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingTech(false)}
                    className="px-2 py-1.5 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] text-xs cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <select
                      value={assignedTechnician}
                      onChange={e => setAssignedTechnician(e.target.value)}
                      className={`${INPUT_CLASS} appearance-none pr-7 cursor-pointer`}
                    >
                      {technicianList.map(tech => (
                        <option key={tech} value={tech}>{tech}</option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingTech(true)}
                    className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] hover:border-[#3B82F6]/60 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
                    title="Add Technician"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Repair Estimation (Detailed Breakdown)</label>
              <textarea
                rows={3}
                value={repairEstimation}
                onChange={e => setRepairEstimation(e.target.value)}
                placeholder={'HDD replacement: Rs. 8,500\n8GB RAM upgrade: Rs. 6,500\nOS installation & service: Rs. 1,500'}
                className={`${INPUT_CLASS} resize-none font-mono leading-relaxed`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>Estimated Cost</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#94A3B8] pointer-events-none">
                    LKR
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={itemizedSubtotal > 0 ? itemizedSubtotal : (directEstCost === 0 ? '' : directEstCost)}
                    disabled={itemizedSubtotal > 0}
                    onChange={e => setDirectEstCost(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="12,500"
                    className={`${INPUT_CLASS} pl-9 font-mono disabled:opacity-80`}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Advance Paid</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#94A3B8] pointer-events-none">
                    LKR
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editAdvancePayment === 0 || editAdvancePayment === '0' ? '' : editAdvancePayment}
                    onChange={e => setEditAdvancePayment(e.target.value === '' ? 0 : Number(e.target.value))}
                    placeholder="3,000"
                    className={`${INPUT_CLASS} pl-9 font-mono`}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 items-end">
              <div>
                <label className={LABEL_CLASS}>Balance Due</label>
                <div className="w-full rounded-lg px-2.5 py-1.5 bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-[#60A5FA] font-mono text-xs font-semibold flex items-center justify-between">
                  <span>LKR {balanceDue.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Estimated Completion</label>
                <SingleDateCalendarPicker
                  value={estimatedCompletion}
                  onChange={setEstimatedCompletion}
                  variant="obsidian"
                  popupPosition="top"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: 3-Column Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {/* Card 4: Accessories Received */}
        <section className={CARD_SURFACE_CLASS}>
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Accessories Received</h2>

            <div className="flex flex-wrap gap-1.5">
              {accessoryList.map(item => {
                const isSelected = accessories.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleToggleAccessory(item)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#F8FAFC]'
                        : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3B82F6]/30'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-[#60A5FA]" />}
                    <span>{item}</span>
                  </button>
                );
              })}

              {addingAccessory ? (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    autoFocus
                    value={newAccessoryName}
                    onChange={e => setNewAccessoryName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomAccessory();
                      }
                      if (e.key === 'Escape') setAddingAccessory(false);
                    }}
                    placeholder="Accessory..."
                    className="w-28 bg-[#1A2234] border border-[#3B82F6] rounded-lg px-2 py-1 text-xs text-[#F8FAFC] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAccessory}
                    className="px-2 py-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingAccessory(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-[#2A354D] hover:border-[#3B82F6]/60 bg-[#1A2234]/60 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                  title="Add other accessory"
                >
                  <Plus className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>Add</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Card 5: Issue & Diagnostics */}
        <section className={CARD_SURFACE_CLASS}>
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Issue &amp; Diagnostics</h2>

            <div>
              <label className={LABEL_CLASS}>Common Fault</label>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_FAULTS.map(fault => {
                  const Icon = fault.icon;
                  const isSelected = commonFaults.includes(fault.id);
                  return (
                    <button
                      key={fault.id}
                      type="button"
                      onClick={() => handleToggleFault(fault.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#F8FAFC]'
                          : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3B82F6]/30'
                      }`}
                    >
                      <Icon className={`w-3 h-3 ${isSelected ? 'text-[#60A5FA]' : 'text-[#94A3B8]'}`} />
                      <span>{fault.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Detailed Fault Description <span className="text-rose-400">*</span>
              </label>
              <textarea
                rows={2}
                value={editIssue}
                onChange={e => setEditIssue(e.target.value)}
                placeholder="Device powers on but screen stays black. Fan runs at maximum speed."
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>
          </div>
        </section>

        {/* Card 6: Job Ticket Summary & Actions */}
        <section className={`${CARD_SURFACE_CLASS} md:col-span-2 xl:col-span-1`}>
          <div className="space-y-2.5">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Job Ticket Summary &amp; Actions</h2>
              <p className="text-[11px] font-medium text-[#CBD5E1] mt-1">
                Ticket Summary &bull; Job Tracking
              </p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                Device: <span className="text-[#F8FAFC] font-medium">{brandModel?.trim() || activeCategory}</span>
                {' '}&bull;{' '}
                Est. Cost: <span className="text-[#F8FAFC] font-mono">LKR {effectiveEstCost.toLocaleString()}</span>
                {' '}&bull;{' '}
                Due: <span className="text-[#F8FAFC]">{formattedDue}</span>
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={(e) => handleSaveJob(e, true)}
                className="w-full py-2 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{selectedRepair ? 'Update Job & Print Receipt' : 'Create Job & Print Receipt'}</span>
              </button>

              <button
                type="button"
                onClick={(e) => handleSaveJob(e, false)}
                className="w-full py-2 px-4 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>{selectedRepair ? 'Update Job Changes' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                onClick={handleSendIntakeWhatsApp}
                className="w-full py-2 px-4 rounded-lg bg-transparent hover:bg-[#1A2234] border border-[#2A354D] text-[#CBD5E1] text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Send WhatsApp Intake Alert</span>
              </button>

              <button
                type="button"
                onClick={handleOpenIntakeSmsModal}
                className="w-full py-2 px-4 rounded-lg bg-[#3B82F6]/10 hover:bg-[#3B82F6]/20 border border-[#3B82F6]/30 text-[#93C5FD] text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Send SMS Intake Alert</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <SendSmsBillModal
        isOpen={intakeSmsPreset !== null}
        onClose={() => setIntakeSmsPreset(null)}
        initialPhone={editWhatsapp || ''}
        presetMessage={intakeSmsPreset}
        modalTitle="Send SMS Intake Alert"
        modalSubtitle={`Ticket #${ticketNumber} • ${(editCustomerName || 'Customer').trim()}`}
        messageLabel="Intake Alert SMS"
        submitLabel="Send SMS Alert"
      />

      {/* Expandable Itemized Parts, Labor, Warranty & Status Management (Full Backend Support) */}
      {showAdvancedBilling && (
        <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E293B] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3B82F6]" />
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                Itemized Services, Parts Cost, Warranty &amp; Job Status
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#94A3B8] mr-1">Quick Add:</span>
              {COMMON_REPAIR_SERVICES.map(s => (
                <button
                  type="button"
                  key={s.name}
                  onClick={() => handleQuickAdd(s)}
                  className="bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] border border-[#2A354D] text-[11px] font-medium px-2.5 py-1 rounded-md transition-colors duration-150 cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-[#3B82F6]" />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className={LABEL_CLASS}>Job Status</label>
              <select
                value={modalStatus}
                onChange={e => setModalStatus(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="Pending">Pending (In Queue)</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed (Ready)</option>
                <option value="Paid">Paid (Closed)</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Warranty (Days)</label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-[#3B82F6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="number"
                  min="0"
                  value={warrantyDays === 0 || warrantyDays === '0' ? '' : warrantyDays}
                  onChange={e => setWarrantyDays(e.target.value === '' ? 0 : Number(e.target.value))}
                  placeholder="0"
                  className={`${INPUT_CLASS} pl-9 font-mono`}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Discount (LKR)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={discount === 0 || discount === '0' ? '' : discount}
                onChange={e => setDiscount(e.target.value === '' ? 0 : Number(e.target.value))}
                placeholder="0.00"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Estimated Profit</label>
              <div className="px-3 py-2 rounded-lg bg-[#1A2234] border border-[#2A354D] text-xs font-mono font-semibold text-[#22C55E]">
                LKR {estimatedProfit.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#1E293B] text-[11px] font-medium text-[#94A3B8]">
                  <th className="py-2 pr-2">Service / Part Description</th>
                  <th className="py-2 px-2 text-right w-28">Buy Cost (LKR)</th>
                  <th className="py-2 pl-2 text-right w-32">Selling Price (LKR)</th>
                  <th className="py-2 pl-2 text-right w-24">Profit</th>
                  <th className="py-2 pl-2 text-center w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]/60">
                {editCalcItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={item.desc}
                        onChange={e => {
                          const newItems = [...editCalcItems];
                          newItems[idx].desc = e.target.value;
                          setEditCalcItems(newItems);
                        }}
                        placeholder="e.g. Service charge, SSD replacement, RAM upgrade..."
                        className={INPUT_CLASS}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={
                          item.buyingPrice === 0 || item.buyingPrice === '0'
                            ? ''
                            : (item.buyingPrice ?? item.cost ?? item.buyCost ?? '')
                        }
                        onChange={e => {
                          const newItems = [...editCalcItems];
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          newItems[idx].buyingPrice = val;
                          newItems[idx].cost = val;
                          newItems[idx].buyCost = val;
                          setEditCalcItems(newItems);
                        }}
                        placeholder="0.00"
                        className={`${INPUT_CLASS} font-mono text-right`}
                      />
                    </td>
                    <td className="py-2 pl-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.amount === 0 || item.amount === '0' ? '' : item.amount || ''}
                        onChange={e => {
                          const newItems = [...editCalcItems];
                          newItems[idx].amount = e.target.value === '' ? '' : Number(e.target.value);
                          setEditCalcItems(newItems);
                        }}
                        placeholder="0.00"
                        className={`${INPUT_CLASS} font-mono text-right`}
                      />
                    </td>
                    <td className="py-2 pl-2 text-right font-mono font-semibold text-[#60A5FA]">
                      {((Number(item.amount) || 0) - (Number(item.buyingPrice ?? item.cost ?? item.buyCost) || 0)).toFixed(2)}
                    </td>
                    <td className="py-2 pl-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (editCalcItems.length === 1) {
                            setEditCalcItems([{ desc: '', amount: '', buyingPrice: '', cost: '', buyCost: '' }]);
                          } else {
                            setEditCalcItems(editCalcItems.filter((_, i) => i !== idx));
                          }
                        }}
                        className="text-[#94A3B8] hover:text-rose-400 p-1 rounded cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setEditCalcItems([...editCalcItems, { desc: '', amount: '', buyingPrice: '' }])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#CBD5E1] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Add Itemized Row</span>
            </button>

            {selectedRepair && (modalStatus === 'Completed' || modalStatus === 'Paid') && (
              <button
                type="button"
                onClick={() => {
                  if (hasPendingBalanceToComplete && hasPendingBalanceToComplete()) {
                    notify.error('Please mark the pending balance as paid before printing.');
                    return;
                  }
                  printFinalBill({
                    ...selectedRepair,
                    status: modalStatus,
                    calcItems: editCalcItems,
                    advancePayment: editAdvancePayment,
                    finalPayment: editFinalPayment,
                    discount,
                    finalTotal: balanceDue,
                    warrantyDays: Number(warrantyDays) || 0
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Final Bill</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
