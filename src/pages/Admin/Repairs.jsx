import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { supabase } from '../../config/supabase';
import { salesService, customerService } from '../../services/supabaseService';
import { validateTextLkPhone } from '../../services/smsService';
import { format, isToday } from 'date-fns';
import { parseTimestamp } from '../../utils/helpers';
import { notify } from '../../utils/toast';
import DeleteConfirmModal from '../../components/DeleteConfirmModal';
import { RepairIntakeForm } from './RepairsComponents';
import RepairFinalBillModal from './RepairFinalBillModal';
import { computeJobFinancials } from './repairDirectoryUtils';
import {
  RepairHeader,
  RepairKpiCards,
  RepairFiltersBar,
  RepairJobsTable
} from './RepairDirectoryComponents';
const InvoicePreviewModal = lazy(() => import('../../components/common/InvoicePreviewModal'));
const SendSmsBillModal = lazy(() => import('../../components/common/SendSmsBillModal'));

/** Persists a repair insert/update with extended columns and falls back to parts_used JSONB if migrations are not yet applied. */
async function saveToRepairsTable(mode, id, basePayload, extendedColumns = {}) {
  const query = mode === 'insert'
    ? supabase.from('repairs').insert({ ...basePayload, ...extendedColumns }).select().single()
    : supabase.from('repairs').update({ ...basePayload, ...extendedColumns }).eq('id', id);

  const res = await query;
  if (!res.error) return res;

  const isMissingCol =
    res.error.code === '42703' ||
    res.error.code === 'PGRST204' ||
    /column .* does not exist|could not find the .* column/i.test(res.error.message || '');

  if (!isMissingCol) throw res.error;

  const fallbackQuery = mode === 'insert'
    ? supabase.from('repairs').insert(basePayload).select().single()
    : supabase.from('repairs').update(basePayload).eq('id', id);
  const fallbackRes = await fallbackQuery;
  if (fallbackRes.error) throw fallbackRes.error;
  return fallbackRes;
}

export default function Repairs({ user, fetchSales, isAdmin: propIsAdmin }) {
  const isAdmin = propIsAdmin ?? (user?.email === 'admin@desh.lk' || user?.email?.toLowerCase().includes('admin'));
  const [repairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [technicianFilter, setTechnicianFilter] = useState('All');
  const [dateRangeFilter, setDateRangeFilter] = useState('all'); // 'all' | '30' | '7' | 'today'
  const [showFiltersBar, setShowFiltersBar] = useState(true);
  const [isCompactView, setIsCompactView] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [openMenuJobId, setOpenMenuJobId] = useState(null);
  const menuContainerRef = useRef(null);
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [finalBillModalJob, setFinalBillModalJob] = useState(null);
  const [savingFinalBill, setSavingFinalBill] = useState(false);
  const [deleteModalJobId, setDeleteModalJobId] = useState(null);

  // Unified Job Form State
  const [selectedRepair, setSelectedRepair] = useState(null);
  const [modalStatus, setModalStatus] = useState('Pending');
  const [warrantyDays, setWarrantyDays] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [editAdvancePayment, setEditAdvancePayment] = useState(0);
  const [editFinalPayment, setEditFinalPayment] = useState(0);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editDeviceType, setEditDeviceType] = useState('Laptop');
  const [editSerial, setEditSerial] = useState('');
  const [editIssue, setEditIssue] = useState('');
  const [editCalcItems, setEditCalcItems] = useState([{ desc: '', amount: '', buyingPrice: '' }]);

  // Additional Intake Form Fields (Stored seamlessly inside parts_used JSONB)
  const [customerEmail, setCustomerEmail] = useState('');
  const [enableWhatsappUpdates, setEnableWhatsappUpdates] = useState(true);
  const [brandModel, setBrandModel] = useState('');
  const [securityPasscode, setSecurityPasscode] = useState('');
  const [physicalCondition, setPhysicalCondition] = useState('');
  const [assignedTechnician, setAssignedTechnician] = useState('DESH Digital Hub');
  const [repairEstimation, setRepairEstimation] = useState('');
  const [directEstCost, setDirectEstCost] = useState('');
  const [estimatedCompletion, setEstimatedCompletion] = useState('');
  const [accessories, setAccessories] = useState([]);
  const [commonFaults, setCommonFaults] = useState([]);
  const [draftTicketNumber, setDraftTicketNumber] = useState(() => `DESH-REP-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`);

  const loadRepairsData = useCallback(async () => {
    const { data: repData, error } = await supabase
      .from('view_repairs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) console.error("Error fetching repairs:", error);

    return (repData || []).map(r => {
      const extra = (r.parts_used && typeof r.parts_used === 'object' && !Array.isArray(r.parts_used))
        ? { ...r.parts_used }
        : { parts: r.parts_used || [] };
      delete extra.salutation;

      const calcItems = Array.isArray(r.calc_items) && r.calc_items.length > 0
        ? r.calc_items
        : (extra.calcItems || []);
      const parts = extra.parts || [];

      const cost = Number(r.cost || 0);
      const estCost = Number(r.estimated_cost ?? r.cost ?? 0);
      const finalTotal = Number(r.final_total ?? extra.finalTotal ?? r.cost ?? 0);

      const pSelling = parts.reduce((sum, p) => sum + Number(p.sellingPrice || 0), 0);
      const cSelling = calcItems.reduce((sum, i) => sum + Number(i.amount || 0), 0);
      const totalSelling = (pSelling + cSelling) > 0 ? (pSelling + cSelling) : finalTotal;
      const pCost = parts.reduce((sum, p) => sum + Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0), 0);
      const cCost = calcItems.reduce((sum, i) => sum + Number(i.buyingPrice ?? i.cost ?? i.buyCost ?? 0), 0);
      const disc = Number(r.discount ?? extra.discount ?? 0);
      const dynamicProfit = Math.max(0, totalSelling - (pCost + cCost) - disc);

      const rawProfit = r.profit ?? extra.profit;
      const profit = rawProfit !== undefined && rawProfit !== null && Number(rawProfit) > 0
        ? Number(rawProfit)
        : dynamicProfit;

      return {
        ...extra,
        id: r.id,
        customerId: r.customer_id,
        customerName: r.customer_name || 'Repair Customer',
        whatsapp: r.phone || '',
        customerEmail: r.customer_email ?? extra.customerEmail ?? '',
        enableWhatsappUpdates: r.enable_whatsapp_updates ?? extra.enableWhatsappUpdates ?? true,
        deviceCategory: r.device_category ?? extra.deviceCategory ?? 'Laptop',
        brandModel: r.brand_model ?? extra.brandModel ?? '',
        deviceType: extra.deviceType || r.device_model || 'PC',
        serial: r.serial_number ?? extra.serial ?? '',
        securityPasscode: r.security_passcode ?? extra.securityPasscode ?? '',
        physicalCondition: r.physical_condition ?? extra.physicalCondition ?? '',
        assignedTechnician: r.assigned_technician ?? extra.assignedTechnician ?? 'DESH Digital Hub',
        priority: r.priority ?? extra.priority ?? 'Standard',
        repairEstimation: r.repair_estimation ?? extra.repairEstimation ?? '',
        repairPerformed: r.repair_performed ?? extra.repairPerformed ?? '',
        estimatedCompletion: r.estimated_completion ?? extra.estimatedCompletion ?? '',
        accessories: Array.isArray(r.accessories) ? r.accessories : (extra.accessories || []),
        commonFaults: Array.isArray(r.common_faults) ? r.common_faults : (extra.commonFaults || []),
        issue: r.issue || '',
        status: r.status || 'Pending',
        isPaid: Boolean(r.is_paid),
        createdAt: r.created_at,
        timestamp: r.created_at,
        cost,
        estCost,
        finalTotal,
        profit,
        discount: disc,
        advancePayment: Number(r.advance_payment ?? extra.advancePayment ?? 0),
        finalPayment: Number(r.final_payment ?? extra.finalPayment ?? 0),
        warrantyDays: Number(r.warranty_days ?? extra.warrantyDays ?? 0),
        calcItems,
        parts
      };
    });
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const mapped = await loadRepairsData();
      setRepairs(mapped);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, [loadRepairsData]);

  const handleDeleteJob = async (id) => {
    setDeleteModalJobId(id);
  };

  const confirmDeleteJob = async () => {
    if (!deleteModalJobId) return;
    try {
      await supabase.from('repairs').delete().eq('id', deleteModalJobId);
      fetchData();
      notify.success("Job deleted successfully.");
    } catch (err) {
      console.error(err);
      notify.error("Failed to delete job.");
    } finally {
      setDeleteModalJobId(null);
    }
  };

  useEffect(() => {
    let active = true;
    loadRepairsData()
      .then((mapped) => {
        if (active) setRepairs(mapped);
      })
      .catch((err) => console.error("Error fetching data:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadRepairsData]);

  const openJobModal = (repair = null) => {
    if (repair && repair.status === 'Paid') {
      notify.error('Paid repair jobs are locked and cannot be updated.');
      return;
    }
    setSelectedRepair(repair);
    if (repair) {
      setEditCustomerName(repair.customerName || '');
      setEditWhatsapp(repair.whatsapp || '');
      setEditDeviceType(repair.deviceCategory || repair.deviceType || 'Laptop');
      setEditSerial(repair.serial || '');
      setEditIssue(repair.issue || '');
      setModalStatus(repair.status || 'Pending');
      setWarrantyDays(repair.warrantyDays || 0);
      setDiscount(Number(repair.discount) || 0);
      setEditAdvancePayment(repair.advancePayment || 0);
      setEditFinalPayment(repair.finalPayment || 0);
      setEditCalcItems(
        repair.calcItems && repair.calcItems.length > 0
          ? repair.calcItems.map(i => ({
              desc: i.desc || '',
              amount: i.amount ?? '',
              buyingPrice: i.buyingPrice ?? i.cost ?? i.buyCost ?? ''
            }))
          : [{ desc: '', amount: '', buyingPrice: '' }]
      );
      setCustomerEmail(repair.customerEmail || '');
      setEnableWhatsappUpdates(repair.enableWhatsappUpdates !== false);
      setBrandModel(repair.brandModel || '');
      setSecurityPasscode(repair.securityPasscode || '');
      setPhysicalCondition(repair.physicalCondition || '');
      setAssignedTechnician(repair.assignedTechnician || 'DESH Digital Hub');
      setRepairEstimation(repair.repairEstimation || '');
      setDirectEstCost(repair.directEstCost ?? repair.estCost ?? '');
      setEstimatedCompletion(repair.estimatedCompletion || '');
      setAccessories(Array.isArray(repair.accessories) ? repair.accessories : []);
      setCommonFaults(Array.isArray(repair.commonFaults) ? repair.commonFaults : []);
      setDraftTicketNumber(`DESH-REP-${repair.id.slice(0, 6).toUpperCase()}`);
    } else {
      setEditCustomerName('');
      setEditWhatsapp('');
      setEditDeviceType('Laptop');
      setEditSerial('');
      setEditIssue('');
      setModalStatus('Pending');
      setWarrantyDays(0);
      setDiscount(0);
      setEditAdvancePayment(0);
      setEditFinalPayment(0);
      setEditCalcItems([{ desc: '', amount: '', buyingPrice: '' }]);
      setCustomerEmail('');
      setEnableWhatsappUpdates(true);
      setBrandModel('');
      setSecurityPasscode('');
      setPhysicalCondition('');
      setAssignedTechnician('DESH Digital Hub');
      setRepairEstimation('');
      setDirectEstCost('');
      setEstimatedCompletion(format(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'));
      setAccessories([]);
      setCommonFaults([]);
      setDraftTicketNumber(`DESH-REP-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`);
    }
    setIsJobModalOpen(true);
  };

  const hasPendingBalanceToComplete = () => {
    return modalStatus === 'Paid' && currentFinalTotal > 0;
  };

  const handleSaveJob = async (e, shouldPrint = false) => {
    if (e) e.preventDefault();
    const effectiveIssue = editIssue.trim() || commonFaults.join(', ');
    if (!editCustomerName.trim() || !effectiveIssue) {
      return notify.error('Customer Name and Fault Description (or Common Fault) are required.');
    }
    
    if (selectedRepair && hasPendingBalanceToComplete()) {
      notify.error("Please mark the pending balance as paid before saving.");
      return;
    }

    const itemizedSubtotal = editCalcItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const normalizedCalcItems =
      itemizedSubtotal === 0 && selectedRepair && Number(directEstCost || 0) > 0
        ? [{ desc: selectedRepair.repairPerformed || effectiveIssue, amount: Number(directEstCost), buyingPrice: '' }]
        : editCalcItems;
    const estCostValue = itemizedSubtotal > 0 ? itemizedSubtotal : Number(directEstCost || 0);
    const displayDeviceType = brandModel.trim()
      ? `${editDeviceType} - ${brandModel.trim()}`
      : editDeviceType;

    let normalizedWhatsapp = '';
    if (editWhatsapp.trim()) {
      const phoneCheck = validateTextLkPhone(editWhatsapp, { required: false });
      if (!phoneCheck.valid) {
        return notify.error(phoneCheck.error || 'Please enter a valid Text.lk phone number (e.g. 0719989000 or 94719989000).');
      }
      normalizedWhatsapp = phoneCheck.formatted;
    }

    const jobData = {
      customerName: editCustomerName.trim(),
      whatsapp: normalizedWhatsapp,
      deviceType: displayDeviceType,
      serial: editSerial,
      issue: effectiveIssue,
      calcItems: normalizedCalcItems,
      warrantyDays: Number(warrantyDays) || 0,
      discount: Number(discount) || 0,
      advancePayment: Number(editAdvancePayment) || 0,
      finalPayment: Number(editFinalPayment) || 0,
      estCost: estCostValue
    };

    try {
      let customerId = selectedRepair?.customerId || null;
      if (!customerId && jobData.customerName) {
        customerId = await customerService.findOrCreateCustomerByName(jobData.customerName, jobData.whatsapp);
      } else if (customerId) {
        const nameChanged = jobData.customerName !== (selectedRepair.customerName || '').trim();
        const phoneChanged = (jobData.whatsapp || '').trim() !== (selectedRepair.whatsapp || '').trim();
        if (nameChanged || phoneChanged) {
          await customerService.updateCustomer(customerId, {
            name: jobData.customerName,
            phone: jobData.whatsapp
          });
        }
      }

      const partsSellingTotal = ((selectedRepair?.parts) || []).reduce((sum, p) => sum + Number(p.sellingPrice || 0), 0);
      const calcItemsSellingTotal = normalizedCalcItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const partsCostTotal = ((selectedRepair?.parts) || []).reduce((sum, p) => sum + Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0), 0);
      const calcItemsCostTotal = normalizedCalcItems.reduce((sum, item) => sum + Number(item.buyingPrice ?? item.cost ?? item.buyCost ?? 0), 0);
      
      const totalJobSelling = partsSellingTotal + calcItemsSellingTotal;
      const totalBuyingCost = partsCostTotal + calcItemsCostTotal;
      const discountVal = Number(jobData.discount || 0);
      const totalJobAmount = Math.max(0, totalJobSelling - discountVal);
      // Profit = Selling price of parts & services minus item costs minus discount
      const calculatedProfit = Math.max(0, totalJobSelling - totalBuyingCost - discountVal);

      jobData.finalTotal = totalJobAmount;
      jobData.profit = calculatedProfit;

      const intakeMetadata = {
        customerEmail: customerEmail.trim(),
        enableWhatsappUpdates: Boolean(enableWhatsappUpdates),
        deviceCategory: editDeviceType,
        brandModel: brandModel.trim(),
        securityPasscode: securityPasscode.trim(),
        physicalCondition: physicalCondition.trim(),
        assignedTechnician,
        priority: selectedRepair?.priority || 'Standard',
        repairEstimation: repairEstimation.trim(),
        repairPerformed: selectedRepair?.repairPerformed || '',
        directEstCost: Number(directEstCost || 0),
        estimatedCompletion,
        accessories,
        commonFaults
      };

      const extendedRepairColumns = {
        customer_email: intakeMetadata.customerEmail || null,
        enable_whatsapp_updates: intakeMetadata.enableWhatsappUpdates,
        device_category: intakeMetadata.deviceCategory,
        brand_model: intakeMetadata.brandModel || null,
        serial_number: jobData.serial || null,
        security_passcode: intakeMetadata.securityPasscode || null,
        physical_condition: intakeMetadata.physicalCondition || null,
        assigned_technician: intakeMetadata.assignedTechnician,
        priority: intakeMetadata.priority,
        repair_estimation: intakeMetadata.repairEstimation || null,
        repair_performed: intakeMetadata.repairPerformed || null,
        estimated_completion: intakeMetadata.estimatedCompletion || null,
        accessories: intakeMetadata.accessories,
        common_faults: intakeMetadata.commonFaults,
        advance_payment: jobData.advancePayment,
        final_payment: jobData.finalPayment,
        discount: discountVal,
        warranty_days: jobData.warrantyDays,
        profit: calculatedProfit,
        final_total: jobData.finalTotal,
        calc_items: jobData.calcItems || []
      };

      if (selectedRepair) {
        jobData.id = selectedRepair.id;
        jobData.status = modalStatus;

        if (modalStatus === 'Paid' && selectedRepair.status !== 'Paid') {
          let description = `Repair Payment: ${jobData.customerName} - ${jobData.deviceType} `;
          if ((selectedRepair.parts || []).length > 0) {
            description += `| Parts: ${(selectedRepair.parts || []).map(p => p.name).join(', ')} `;
          }
          if (normalizedCalcItems.length > 0) {
            const calcDescs = normalizedCalcItems.filter(i => i.desc).map(i => i.desc);
            if (calcDescs.length > 0) {
              description += `| Services: ${calcDescs.join(', ')} `;
            }
          }

          const repairCartItems = [
            ...((selectedRepair.parts) || []).map((p) => ({
              name: p.name,
              price: Number(p.sellingPrice || 0),
              cost: Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0),
              qty: 1,
              itemType: 'resale',
              isRepairItem: true
            })),
            ...normalizedCalcItems
              .filter((i) => i.desc && i.desc.trim())
              .map((i) => {
                const itemCost = Number(i.buyingPrice ?? i.cost ?? i.buyCost ?? 0);
                return {
                  name: i.desc.trim(),
                  price: Number(i.amount || 0),
                  cost: itemCost,
                  qty: 1,
                  itemType: itemCost > 0 ? 'resale' : 'service',
                  isRepairItem: true
                };
              })
          ];
          if (repairCartItems.length === 0 && totalJobAmount > 0) {
            repairCartItems.push({
              name: `PC Repair (${jobData.deviceType || 'PC'})`,
              price: totalJobAmount,
              cost: totalBuyingCost,
              qty: 1,
              itemType: totalBuyingCost > 0 ? 'resale' : 'service',
              isRepairItem: true
            });
          }

          await salesService.createSale({
            amount: totalJobAmount,
            discount: discountVal,
            description,
            cartItems: repairCartItems,
            customerName: jobData.customerName || 'Repair Customer',
            customerPhone: jobData.whatsapp || '',
            userId: user?.id || user?.email || 'system'
          });
        }

        const repairPayload = {
          customer_id: customerId,
          device_model: jobData.deviceType || 'PC',
          issue: jobData.issue || '',
          cost: Number(jobData.finalTotal || jobData.estCost || 0),
          estimated_cost: Number(jobData.estCost || 0),
          status: jobData.status,
          is_paid: jobData.status === 'Paid',
          parts_used: {
            parts: selectedRepair.parts || [],
            calcItems: jobData.calcItems || [],
            warrantyDays: jobData.warrantyDays,
            advancePayment: jobData.advancePayment,
            finalPayment: jobData.finalPayment,
            discount: discountVal,
            serial: jobData.serial,
            deviceType: jobData.deviceType,
            profit: calculatedProfit,
            finalTotal: jobData.finalTotal,
            ...intakeMetadata
          }
        };

        await saveToRepairsTable('update', selectedRepair.id, repairPayload, extendedRepairColumns);
        if (shouldPrint) {
          if (modalStatus === 'Completed' || modalStatus === 'Paid') {
            printFinalBill(jobData);
          } else {
            printEstimate(jobData);
          }
        }
      } else {
        jobData.status = 'Pending';
        jobData.parts = [];
        jobData.laborCharge = 0;

        const repairPayload = {
          customer_id: customerId,
          device_model: jobData.deviceType || 'PC',
          issue: jobData.issue || '',
          cost: Number(jobData.finalTotal || jobData.estCost || 0),
          estimated_cost: Number(jobData.estCost || 0),
          status: 'Pending',
          is_paid: false,
          parts_used: {
            parts: [],
            calcItems: jobData.calcItems || [],
            warrantyDays: jobData.warrantyDays,
            advancePayment: jobData.advancePayment,
            finalPayment: jobData.finalPayment,
            discount: discountVal,
            serial: jobData.serial,
            deviceType: jobData.deviceType,
            profit: calculatedProfit,
            finalTotal: jobData.finalTotal,
            ...intakeMetadata
          }
        };
        
        const { data: createdRepair } = await saveToRepairsTable('insert', null, repairPayload, extendedRepairColumns);
        jobData.id = createdRepair.id;
        
        if (shouldPrint) {
          printEstimate(jobData);
        }
      }

      setIsJobModalOpen(false);
      fetchData();
      if (fetchSales) fetchSales();
      notify.success(`Job ${selectedRepair ? 'updated' : 'created'} successfully!`);
    } catch (err) {
      console.error(err);
      notify.error(err?.message || 'Error saving job');
    }
  };

  // In-App Invoice Preview Modal state
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [previewOptions, setPreviewOptions] = useState({});
  const [smsTargetJob, setSmsTargetJob] = useState(null);

  const printEstimate = (jobData) => {
    setPreviewInvoice(jobData);
    setPreviewOptions({ isRepair: true, isEstimate: true });
  };

  const printFinalBill = (job) => {
    setPreviewInvoice(job);
    setPreviewOptions({ isRepair: true, isEstimate: false });
  };

  const handleSaveFinalBill = async (finalBillData, shouldPrint = false) => {
    if (!finalBillModalJob) return;
    setSavingFinalBill(true);
    try {
      const existingPartsUsed =
        finalBillModalJob.parts_used &&
        typeof finalBillModalJob.parts_used === 'object' &&
        !Array.isArray(finalBillModalJob.parts_used)
          ? finalBillModalJob.parts_used
          : {};

      const updatedPartsUsed = {
        ...existingPartsUsed,
        parts: finalBillModalJob.parts || [],
        calcItems: finalBillData.calcItems,
        discount: finalBillData.discount,
        warrantyDays: finalBillData.warrantyDays,
        finalTotal: finalBillData.finalTotal,
        profit: finalBillData.profit,
        repairPerformed: finalBillData.repairPerformed
      };

      await saveToRepairsTable(
        'update',
        finalBillModalJob.id,
        {
          status: 'Completed',
          is_paid: false,
          cost: Number(finalBillData.finalTotal || 0),
          parts_used: updatedPartsUsed
        },
        {
          calc_items: finalBillData.calcItems,
          discount: finalBillData.discount,
          warranty_days: finalBillData.warrantyDays,
          final_total: finalBillData.finalTotal,
          profit: finalBillData.profit,
          repair_performed: finalBillData.repairPerformed
        }
      );

      const updatedJob = {
        ...finalBillModalJob,
        status: 'Completed',
        isPaid: false,
        cost: Number(finalBillData.finalTotal || 0),
        calcItems: finalBillData.calcItems,
        discount: finalBillData.discount,
        warrantyDays: finalBillData.warrantyDays,
        finalTotal: finalBillData.finalTotal,
        profit: finalBillData.profit,
        repairPerformed: finalBillData.repairPerformed,
        parts_used: updatedPartsUsed
      };

      setRepairs((prev) => prev.map((r) => (r.id === updatedJob.id ? updatedJob : r)));
      setFinalBillModalJob(null);
      notify.success('Final bill saved — job marked Ready for Collection!');

      if (shouldPrint) {
        printFinalBill(updatedJob);
      }
    } catch (err) {
      console.error('Error saving final bill:', err);
      notify.error('Failed to save final repair bill.');
    } finally {
      setSavingFinalBill(false);
    }
  };

  const handleQuickStatusChange = async (job, newStatus) => {
    if (job.status === 'Paid') {
      notify.error('Paid repair jobs are locked and cannot be updated.');
      return;
    }
    if (job.status === newStatus) return;

    // Switching to Ready for Collection opens the Final Bill modal first
    if (newStatus === 'Completed') {
      setFinalBillModalJob(job);
      return;
    }

    try {
      const isPaid = newStatus === 'Paid';

      // Compute accurate profit and amounts (selling price - buying cost - discount)
      const pTotal = (job.parts || []).reduce((sum, p) => sum + Number(p.sellingPrice || 0), 0);
      const cTotal = (job.calcItems || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const calcCostTotal = (job.calcItems || []).reduce((sum, item) => sum + Number(item.buyingPrice ?? item.cost ?? item.buyCost ?? 0), 0);
      const partsBuyingTotal = (job.parts || []).reduce((sum, p) => sum + Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0), 0);
      const buyingTotal = partsBuyingTotal + calcCostTotal;
      const discountAmt = Number(job.discount || 0);

      const totalJobSelling = (pTotal + cTotal) > 0 
        ? (pTotal + cTotal) 
        : Number(job.finalTotal || job.estCost || 0);
      const calculatedProfit = Math.max(0, totalJobSelling - buyingTotal - discountAmt);
      let totalJobAmount = Math.max(0, totalJobSelling - discountAmt);

      // If marking as Paid and wasn't Paid before, record full sale + item costs for History, Today Sales & Profit
      if (newStatus === 'Paid' && job.status !== 'Paid') {
        let description = `Repair Payment: ${job.customerName || 'Customer'} - ${job.brandModel || job.deviceType || 'PC'} `;
        if ((job.parts || []).length > 0) {
          description += `| Parts: ${job.parts.map(p => p.name).join(', ')} `;
        }
        if ((job.calcItems || []).length > 0) {
          const calcDescs = job.calcItems.filter(i => i.desc).map(i => i.desc);
          if (calcDescs.length > 0) {
            description += `| Services: ${calcDescs.join(', ')} `;
          }
        }

        const repairCartItems = [
          ...(job.parts || []).map((p) => ({
            name: p.name,
            price: Number(p.sellingPrice || 0),
            cost: Number(p.buyingPrice ?? p.cost ?? p.buyCost ?? 0),
            qty: 1,
            itemType: 'resale',
            isRepairItem: true
          })),
          ...(job.calcItems || [])
            .filter((i) => i.desc && i.desc.trim())
            .map((i) => {
              const itemCost = Number(i.buyingPrice ?? i.cost ?? i.buyCost ?? 0);
              return {
                name: i.desc.trim(),
                price: Number(i.amount || 0),
                cost: itemCost,
                qty: 1,
                itemType: itemCost > 0 ? 'resale' : 'service',
                isRepairItem: true
              };
            })
        ];
        if (repairCartItems.length === 0 && totalJobAmount > 0) {
          repairCartItems.push({
            name: `PC Repair (${job.brandModel || job.deviceType || 'PC'})`,
            price: totalJobAmount,
            cost: buyingTotal,
            qty: 1,
            itemType: buyingTotal > 0 ? 'resale' : 'service',
            isRepairItem: true
          });
        }

        if (totalJobAmount > 0) {
          await salesService.createSale({
            amount: totalJobAmount,
            discount: discountAmt,
            description,
            cartItems: repairCartItems,
            customerName: job.customerName || 'Repair Customer',
            customerPhone: job.whatsapp || '',
            userId: user?.id || user?.email || 'system'
          });
        }
      }

      // Update in Supabase
      const existingPartsUsed = (job.parts_used && typeof job.parts_used === 'object' && !Array.isArray(job.parts_used))
        ? job.parts_used
        : {};
      const updatedPartsUsed = {
        ...existingPartsUsed,
        parts: job.parts || [],
        calcItems: job.calcItems || [],
        discount: discountAmt,
        profit: calculatedProfit,
        finalTotal: totalJobAmount
      };

      await saveToRepairsTable(
        'update',
        job.id,
        {
          status: newStatus,
          is_paid: isPaid,
          cost: totalJobAmount,
          parts_used: updatedPartsUsed
        },
        {
          discount: discountAmt,
          profit: calculatedProfit,
          final_total: totalJobAmount,
          calc_items: job.calcItems || []
        }
      );

      // Optimistically update local state
      setRepairs(prev => prev.map(r => r.id === job.id ? { ...r, status: newStatus, isPaid, cost: totalJobAmount, profit: calculatedProfit, finalTotal: totalJobAmount, parts_used: updatedPartsUsed } : r));
      if (fetchSales) fetchSales();
      notify.success(
        newStatus === 'Paid'
          ? `Payment recorded! Net profit Rs. ${calculatedProfit.toLocaleString()} added to Today's Sales & full bill to History.`
          : `Status updated to ${newStatus}`
      );
    } catch (err) {
      console.error("Error updating status:", err);
      notify.error("Failed to update status");
    }
  };

  const partsTotal = (selectedRepair?.parts || []).reduce((sum, p) => sum + p.sellingPrice, 0);
  const calcItemsTotal = editCalcItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const effectiveSubtotal = (partsTotal + calcItemsTotal) > 0 ? (partsTotal + calcItemsTotal) : Number(directEstCost || 0);
  const currentFinalTotal = Math.max(0, effectiveSubtotal - Number(discount || 0) - Number(editAdvancePayment || 0) - Number(editFinalPayment || 0));

  const handleQuickAdd = (service) => {
    let newItems = [...editCalcItems];
    if (newItems.length === 1 && newItems[0].desc === '' && !newItems[0].amount && !newItems[0].buyingPrice) {
      newItems = [{ desc: service.name, amount: service.price, buyingPrice: '' }];
    } else {
      newItems.push({ desc: service.name, amount: service.price, buyingPrice: '' });
    }
    setEditCalcItems(newItems);
  };

  const openJobModalRef = useRef(null);
  useEffect(() => {
    openJobModalRef.current = openJobModal;
  });

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setOpenMenuJobId(null);
      }
    };
    const handleRepairsNavigate = (e) => {
      const view = e?.detail?.view;
      if (view === 'intake') {
        openJobModalRef.current?.(null);
      } else if (view === 'diagnostics') {
        setIsJobModalOpen(false);
        setStatusFilter('In Diagnostics');
        setCurrentPage(1);
      } else if (view === 'list') {
        setIsJobModalOpen(false);
        setStatusFilter('All');
        setCurrentPage(1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('repairs-navigate', handleRepairsNavigate);
    if (window.__pendingRepairView) {
      const pending = window.__pendingRepairView;
      delete window.__pendingRepairView;
      handleRepairsNavigate({ detail: { view: pending } });
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('repairs-navigate', handleRepairsNavigate);
    };
  }, []);

  useEffect(() => {
    const activeView = isJobModalOpen
      ? 'intake'
      : statusFilter === 'In Diagnostics'
      ? 'diagnostics'
      : 'list';
    window.dispatchEvent(new CustomEvent('repairs-view-sync', { detail: { view: activeView } }));
  }, [isJobModalOpen, statusFilter]);

  const openWhatsAppChat = (e, phone, name, id) => {
    e.stopPropagation();
    if (!phone) return;
    let formattedNum = phone.replace(/\D/g, '');
    if (formattedNum.startsWith('0')) formattedNum = '94' + formattedNum.substring(1);
    const msg = `Hello ${name}, regarding your PC Repair Job #DESH-REP-${id.slice(0, 6).toUpperCase()} at DESH Digital Hub...`;
    window.open(`https://wa.me/${formattedNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  // Unique technicians list for filter dropdown
  const technicianFilterOptions = useMemo(() => {
    const set = new Set(['DESH Digital Hub']);
    repairs.forEach((r) => {
      if (r.assignedTechnician) set.add(r.assignedTechnician);
    });
    return Array.from(set);
  }, [repairs]);

  // KPI Calculations
  const kpiStats = useMemo(() => {
    const activeJobs = repairs.filter(r => r.status !== 'Paid');
    const todayNewCount = repairs.filter(r => {
      if (!r.createdAt) return false;
      try {
        return isToday(parseTimestamp(r.createdAt));
      } catch {
        return false;
      }
    }).length;
    const inProgressCount = repairs.filter(r => r.status === 'In Progress').length;
    const diagnosticsCount = repairs.filter(r => r.status === 'In Diagnostics').length;
    const pendingPartsCount = repairs.filter(r => r.status === 'Pending').length;
    const readyList = repairs.filter(r => r.status === 'Completed');
    const readyBalancePending = readyList.reduce((sum, r) => sum + computeJobFinancials(r).balance, 0);

    return {
      totalActive: activeJobs.length,
      todayNewCount,
      inProgressCount,
      diagnosticsCount,
      pendingPartsCount,
      readyCount: readyList.length,
      readyBalancePending
    };
  }, [repairs]);

  // Filtered Jobs
  const filteredRepairs = useMemo(() => {
    const now = new Date();
    return repairs.filter(job => {
      if (statusFilter !== 'All' && job.status !== statusFilter) return false;
      const jobPriority = job.priority || 'Standard';
      if (priorityFilter !== 'All' && jobPriority !== priorityFilter) return false;
      const jobTech = job.assignedTechnician || 'DESH Digital Hub';
      if (technicianFilter !== 'All' && jobTech !== technicianFilter) return false;

      if (dateRangeFilter !== 'all' && job.createdAt) {
        try {
          const d = parseTimestamp(job.createdAt);
          if (dateRangeFilter === 'today' && !isToday(d)) return false;
          if (dateRangeFilter === '7' && (now - d) > 7 * 24 * 60 * 60 * 1000) return false;
          if (dateRangeFilter === '30' && (now - d) > 30 * 24 * 60 * 60 * 1000) return false;
        } catch {
          // Keep record on invalid date parse
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const ticketStr = `desh-rep-${(job.id || '').slice(0, 6)}`.toLowerCase();
        const matchId = (job.id || '').toLowerCase().includes(q) || ticketStr.includes(q);
        const matchName = (job.customerName || '').toLowerCase().includes(q);
        const matchPhone = (job.whatsapp || '').toLowerCase().includes(q);
        const matchDevice = (job.deviceType || '').toLowerCase().includes(q) || (job.brandModel || '').toLowerCase().includes(q);
        const matchIssue = (job.issue || '').toLowerCase().includes(q) || (job.repairPerformed || '').toLowerCase().includes(q);
        const matchSerial = (job.serial || '').toLowerCase().includes(q);
        if (!matchId && !matchName && !matchPhone && !matchDevice && !matchIssue && !matchSerial) return false;
      }
      return true;
    });
  }, [repairs, statusFilter, priorityFilter, technicianFilter, dateRangeFilter, searchQuery]);

  // Pagination calculations
  const pageSize = isCompactView ? 8 : 6;
  const totalPages = Math.max(1, Math.ceil(filteredRepairs.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedRepairs = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredRepairs.slice(start, start + pageSize);
  }, [filteredRepairs, safeCurrentPage, pageSize]);

  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxButtons = 5;
    let startPage = Math.max(1, safeCurrentPage - 2);
    const endPage = Math.min(totalPages, startPage + maxButtons - 1);
    if (endPage - startPage + 1 < maxButtons) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }
    for (let i = startPage; i <= endPage; i += 1) pages.push(i);
    return pages;
  }, [safeCurrentPage, totalPages]);

  const handleExportCSV = () => {
    if (filteredRepairs.length === 0) {
      notify.error('No repair jobs to export.');
      return;
    }
    const headers = [
      'Ticket',
      'Created At',
      'Customer',
      'Phone',
      'Device',
      'Issue',
      'Priority',
      'Technician',
      'Status',
      'Total (LKR)',
      'Advance (LKR)',
      'Balance Due (LKR)'
    ];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredRepairs.map((job) => {
      const fin = computeJobFinancials(job);
      return [
        `#DESH-REP-${job.id.slice(0, 6).toUpperCase()}`,
        job.createdAt ? format(parseTimestamp(job.createdAt), 'yyyy-MM-dd HH:mm') : '',
        job.customerName || '',
        job.whatsapp || '',
        job.brandModel || job.deviceType || '',
        job.issue || '',
        job.priority || 'Standard',
        job.assignedTechnician || 'DESH Digital Hub',
        job.status || 'Pending',
        fin.total,
        fin.advance,
        fin.balance
      ].map(escapeCell).join(',');
    });
    const csv = `${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `desh_repair_jobs_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify.success(`Exported ${filteredRepairs.length} repair jobs to CSV!`);
  };

  const hasActiveFilters =
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    technicianFilter !== 'All' ||
    dateRangeFilter !== 'all' ||
    searchQuery.trim() !== '';

  const clearAllFilters = () => {
    setStatusFilter('All');
    setPriorityFilter('All');
    setTechnicianFilter('All');
    setDateRangeFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
  };

  return (
    <div className="w-full h-full flex flex-col space-y-2 overflow-hidden">
      {isJobModalOpen ? (
        <RepairIntakeForm
          selectedRepair={selectedRepair}
          ticketNumber={draftTicketNumber}
          onBackToJobs={() => setIsJobModalOpen(false)}
          handleSaveJob={handleSaveJob}
          editCustomerName={editCustomerName}
          setEditCustomerName={setEditCustomerName}
          editWhatsapp={editWhatsapp}
          setEditWhatsapp={setEditWhatsapp}
          customerEmail={customerEmail}
          setCustomerEmail={setCustomerEmail}
          enableWhatsappUpdates={enableWhatsappUpdates}
          setEnableWhatsappUpdates={setEnableWhatsappUpdates}
          editDeviceType={editDeviceType}
          setEditDeviceType={setEditDeviceType}
          brandModel={brandModel}
          setBrandModel={setBrandModel}
          editSerial={editSerial}
          setEditSerial={setEditSerial}
          securityPasscode={securityPasscode}
          setSecurityPasscode={setSecurityPasscode}
          physicalCondition={physicalCondition}
          setPhysicalCondition={setPhysicalCondition}
          assignedTechnician={assignedTechnician}
          setAssignedTechnician={setAssignedTechnician}
          repairEstimation={repairEstimation}
          setRepairEstimation={setRepairEstimation}
          directEstCost={directEstCost}
          setDirectEstCost={setDirectEstCost}
          estimatedCompletion={estimatedCompletion}
          setEstimatedCompletion={setEstimatedCompletion}
          accessories={accessories}
          setAccessories={setAccessories}
          commonFaults={commonFaults}
          setCommonFaults={setCommonFaults}
          editIssue={editIssue}
          setEditIssue={setEditIssue}
          modalStatus={modalStatus}
          setModalStatus={setModalStatus}
          warrantyDays={warrantyDays}
          setWarrantyDays={setWarrantyDays}
          discount={discount}
          setDiscount={setDiscount}
          editAdvancePayment={editAdvancePayment}
          setEditAdvancePayment={setEditAdvancePayment}
          editFinalPayment={editFinalPayment}
          editCalcItems={editCalcItems}
          setEditCalcItems={setEditCalcItems}
          handleQuickAdd={handleQuickAdd}
          partsTotal={partsTotal}
          printFinalBill={printFinalBill}
          hasPendingBalanceToComplete={hasPendingBalanceToComplete}
        />
      ) : (
        <div className="w-full h-full bg-[#0B0F17] text-[#F8FAFC] p-2 sm:p-3 flex flex-col gap-3.5 overflow-hidden">
          <RepairHeader
            onNewJob={() => openJobModal()}
            onExportCSV={handleExportCSV}
            hasActiveFilters={hasActiveFilters}
            showFiltersBar={showFiltersBar}
            onClearFilters={clearAllFilters}
            onToggleFilters={() => setShowFiltersBar((prev) => !prev)}
          />

          <RepairKpiCards
            kpiStats={kpiStats}
            totalCount={repairs.length}
            statusFilter={statusFilter}
            onSelectStatus={(nextStatus) => {
              setStatusFilter(nextStatus);
              setCurrentPage(1);
            }}
          />

          {showFiltersBar && (
            <RepairFiltersBar
              searchQuery={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              statusFilter={statusFilter}
              onStatusChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
              priorityFilter={priorityFilter}
              onPriorityChange={(val) => {
                setPriorityFilter(val);
                setCurrentPage(1);
              }}
              technicianFilter={technicianFilter}
              onTechnicianChange={(val) => {
                setTechnicianFilter(val);
                setCurrentPage(1);
              }}
              technicianOptions={technicianFilterOptions}
              dateRangeFilter={dateRangeFilter}
              onDateRangeChange={(val) => {
                setDateRangeFilter(val);
                setCurrentPage(1);
              }}
              loading={loading}
              onRefresh={fetchData}
              isCompactView={isCompactView}
              onToggleCompactView={() => setIsCompactView((prev) => !prev)}
            />
          )}

          <RepairJobsTable
            loading={loading}
            paginatedRepairs={paginatedRepairs}
            totalFilteredCount={filteredRepairs.length}
            safeCurrentPage={safeCurrentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            pageNumbers={pageNumbers}
            isCompactView={isCompactView}
            openMenuJobId={openMenuJobId}
            menuContainerRef={menuContainerRef}
            canDelete={isAdmin || user?.email === 'admin@desh.lk'}
            onToggleMenu={(jobId) => setOpenMenuJobId((prev) => (prev === jobId ? null : jobId))}
            onCloseMenu={() => setOpenMenuJobId(null)}
            onViewJob={(job) => (job.status === 'Completed' || job.status === 'Paid' ? printFinalBill(job) : printEstimate(job))}
            onEditJob={(job) => openJobModal(job)}
            onOpenFinalBill={(job) => setFinalBillModalJob(job)}
            onStatusChange={handleQuickStatusChange}
            onWhatsApp={openWhatsAppChat}
            onSendSms={(job) => setSmsTargetJob(job)}
            onDeleteJob={handleDeleteJob}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Ready for Collection Final Bill Modal */}
      <RepairFinalBillModal
        isOpen={!!finalBillModalJob}
        job={finalBillModalJob}
        saving={savingFinalBill}
        onClose={() => !savingFinalBill && setFinalBillModalJob(null)}
        onSaveFinalBill={handleSaveFinalBill}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal 
        isOpen={!!deleteModalJobId} 
        onClose={() => setDeleteModalJobId(null)} 
        onConfirm={confirmDeleteJob}
        title="Delete Job?"
        message="Are you sure you want to delete this repair job? This action cannot be undone."
      />

      {/* In-App Invoice Preview Modal */}
      <Suspense fallback={null}>
        {previewInvoice && (
          <InvoicePreviewModal
            isOpen={!!previewInvoice}
            onClose={() => setPreviewInvoice(null)}
            invoiceData={previewInvoice}
            options={previewOptions}
          />
        )}
        {smsTargetJob && (
          <SendSmsBillModal
            isOpen={!!smsTargetJob}
            onClose={() => setSmsTargetJob(null)}
            invoiceData={smsTargetJob}
            options={{
              isRepair: true,
              isEstimate: smsTargetJob.status !== 'Completed' && smsTargetJob.status !== 'Paid'
            }}
            initialPhone={smsTargetJob.whatsapp || ''}
            submitLabel={!smsTargetJob.whatsapp?.trim() ? 'Save & Send SMS' : 'Send SMS'}
            onSent={async (res, usedPhone) => {
              const normalizedPhone = res?.recipient || validateTextLkPhone(usedPhone).formatted || usedPhone;
              if (normalizedPhone && !smsTargetJob.whatsapp?.trim()) {
                try {
                  if (smsTargetJob.customerName) {
                    await customerService.findOrCreateCustomerByName(smsTargetJob.customerName, normalizedPhone);
                  }
                  if (smsTargetJob.id) {
                    await supabase
                      .from('repairs')
                      .update({ whatsapp: normalizedPhone })
                      .eq('id', smsTargetJob.id);
                  }
                  notify.success('Customer phone saved!');
                  fetchData();
                } catch (err) {
                  console.error('Failed to save repair customer phone:', err);
                  notify.error(err.message || 'Could not save phone number to customer account.');
                }
              }
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
