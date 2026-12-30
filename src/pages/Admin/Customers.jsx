import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { customerService, duesService, salesService } from '../../services/supabaseService';
import { computeAutoStarredCustomers } from '../../utils/helpers';
import {
  buildDueReminderSms,
  buildCustomerFollowUpSms,
  formatLkRecipient,
  validateTextLkPhone,
  findDuplicateCustomer
} from '../../services/smsService';
import { notify } from '../../utils/toast';
import DeleteConfirmModal from '../../components/DeleteConfirmModal';
const SendSmsBillModal = lazy(() => import('../../components/common/SendSmsBillModal'));
const ImportContactsCsvModal = lazy(() => import('../../components/common/ImportContactsCsvModal'));
import {
  CustomersHeader,
  CustomersKpiCards,
  CustomersFiltersBar,
  CustomersBulkActionBar,
  AddCustomerForm,
  CustomersTable,
  CustomerHistoryModal,
  CustomerPhoneModal,
  MergeCustomersModal
} from './CustomersComponents';

const ITEMS_PER_PAGE = 20;

export default function Customers({ isAdmin, salesHistory: propSalesHistory = null }) {
  const [records, setRecords] = useState([]);
  const [directoryRecords, setDirectoryRecords] = useState([]);
  const [fallbackSalesHistory, setFallbackSalesHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Navigation & Sub-Tab: 'dues' (Customer Balances) or 'all' (Customer Directory)
  const [activeCustomersTab, setActiveCustomersTab] = useState(() => {
    try {
      const pending = sessionStorage.getItem('desh_pending_customer_tab');
      if (pending === 'all' || pending === 'dues') {
        sessionStorage.removeItem('desh_pending_customer_tab');
        return pending;
      }
    } catch {
      // Ignore storage errors
    }
    return 'dues';
  });

  // Search & Filter States
  const [searchCustomer, setSearchCustomer] = useState('');
  const [searchArea, setSearchArea] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [duesStatusFilter, setDuesStatusFilter] = useState('ALL'); // 'ALL', 'PENDING', 'ADVANCE', 'SETTLED'
  const [sortBy, setSortBy] = useState(() => (activeCustomersTab === 'all' ? 'name-asc' : 'due-desc')); // 'due-desc', 'advance-desc', 'name-asc', 'fav-desc'

  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [selectedCustomerForModal, setSelectedCustomerForModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const handleNavigate = (e) => {
      const nextTab = e?.detail?.tab;
      if (nextTab === 'all' || nextTab === 'dues') {
        try {
          sessionStorage.removeItem('desh_pending_customer_tab');
        } catch {
          // Ignore storage errors
        }
        setActiveCustomersTab(nextTab);
        setSortBy(nextTab === 'all' ? 'name-asc' : 'due-desc');
        setCurrentPage(1);
      }
    };
    window.addEventListener('customers-navigate', handleNavigate);
    return () => window.removeEventListener('customers-navigate', handleNavigate);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('customers-view-sync', { detail: { tab: activeCustomersTab } }));
  }, [activeCustomersTab]);

  const handleToggleSelect = (nameKey) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(nameKey)) next.delete(nameKey);
      else next.add(nameKey);
      return next;
    });
  };

  const handleToggleSelectPage = (pageKeys) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      const allOnPage = pageKeys.length > 0 && pageKeys.every((k) => next.has(k));
      if (allOnPage) {
        pageKeys.forEach((k) => next.delete(k));
      } else {
        pageKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  };

  // Inline edit state for Area / Phone
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [editingField, setEditingField] = useState('');
  const [editingValue, setEditingValue] = useState('');

  // Partial Payment State
  const [payingRecordId, setPayingRecordId] = useState(null);
  const [payingAmount, setPayingAmount] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('Pending');
  const [isPosArrears, setIsPosArrears] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal State
  const [deleteRecordId, setDeleteRecordId] = useState(null);
  const [deleteGroupData, setDeleteGroupData] = useState(null);
  const [deleteCustomerData, setDeleteCustomerData] = useState(null);

  // WhatsApp & SMS Reminder Modals State
  const [phoneModalCustomer, setPhoneModalCustomer] = useState(null);
  const [phoneModalInput, setPhoneModalInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [smsReminderTarget, setSmsReminderTarget] = useState(null);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);

  // Multi-select Bulk Actions (Merge, Star, Delete)
  const [selectedKeys, setSelectedKeys] = useState(() => new Set());
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

  const loadRecordsData = useCallback(async ({ force = false } = {}) => {
    const needsSalesFetch = !Array.isArray(propSalesHistory);
    const [dues, dirData, salesData] = await Promise.all([
      duesService.getCustomerDues({ force }),
      customerService.getCustomers({ force }),
      needsSalesFetch ? salesService.getSales({ limit: 3000, force }) : Promise.resolve(null)
    ]);
    return {
      dues: dues || [],
      dirData: dirData || [],
      salesData: Array.isArray(salesData) ? salesData : null
    };
  }, [propSalesHistory]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { dues, dirData, salesData } = await loadRecordsData({ force: true });
      setRecords(dues);
      setDirectoryRecords(dirData);
      if (salesData) setFallbackSalesHistory(salesData);
    } catch (error) {
      console.error('Error fetching records:', error);
      notify.error('Failed to load customer records.');
    } finally {
      setLoading(false);
    }
  }, [loadRecordsData]);

  useEffect(() => {
    let active = true;
    loadRecordsData()
      .then(({ dues, dirData, salesData }) => {
        if (active) {
          setRecords(dues);
          setDirectoryRecords(dirData);
          if (salesData) setFallbackSalesHistory(salesData);
        }
      })
      .catch((error) => {
        console.error('Error fetching records:', error);
        if (active) notify.error('Failed to load customer records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadRecordsData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      notify.error('Customer Name is required.');
      return;
    }

    const phoneCheck = validateTextLkPhone(phone, { required: true });
    if (!phoneCheck.valid) {
      notify.error(phoneCheck.error || 'Please enter a valid Text.lk phone number.');
      return;
    }

    const { duplicateNameCustomer, duplicatePhoneCustomer } = findDuplicateCustomer(
      [...(directoryRecords || []), ...(records || [])],
      {
        name: activeCustomersTab === 'all' ? trimmedName : '',
        phone: phoneCheck.formatted,
        excludeNameKey: activeCustomersTab === 'dues' ? trimmedName : null
      }
    );

    if (activeCustomersTab === 'all' && duplicateNameCustomer) {
      notify.error(`Customer "${duplicateNameCustomer.name}" already exists!`);
      return;
    }
    if (duplicatePhoneCustomer) {
      notify.error(`Phone number ${phoneCheck.formatted} is already registered to "${duplicatePhoneCustomer.name}".`);
      return;
    }

    setIsSubmitting(true);
    try {
      let custId = null;
      if (activeCustomersTab === 'all') {
        const created = await customerService.createCustomer({
          name: trimmedName,
          phone: phoneCheck.formatted,
          area: area.trim()
        });
        custId = created?.id || null;
      } else {
        custId = await customerService.findOrCreateCustomerByName(
          trimmedName,
          phoneCheck.formatted,
          area.trim()
        );
      }

      if (amount && Number(amount) > 0) {
        await duesService.createDue({
          customerId: custId,
          customerName: trimmedName,
          phone: phoneCheck.formatted,
          area: area.trim(),
          amount: Number(amount),
          status,
          isPosArrears,
          description: 'Manual Due Entry'
        });
      }
      notify.success('Record added successfully!');
      setName('');
      setPhone('');
      setArea('');
      setAmount('');
      setStatus('Pending');
      setIsPosArrears(false);
      setIsAddFormOpen(false);
      fetchRecords();
    } catch (error) {
      console.error('Error adding record:', error);
      notify.error(error.message || 'Failed to add record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleStatus = async (record, group) => {
    try {
      if (record.status === 'Pending') {
        const newStatus = 'Paid';
        let saleRefId = null;

        const customerPayments = group ? group.records.filter((r) => r.type === 'Payment') : [];
        const totalPaymentsAmount = customerPayments.reduce((sum, r) => sum + r.amount, 0);

        let amountToConsume = Math.min(record.amount, totalPaymentsAmount);
        const actualCashReceived = record.amount - amountToConsume;

        if (amountToConsume > 0) {
          for (const payment of customerPayments) {
            if (amountToConsume <= 0) break;
            if (payment.amount <= amountToConsume) {
              await duesService.deleteDue(payment.id);
              amountToConsume -= payment.amount;
            } else {
              await duesService.updateDue(payment.id, {
                amount: payment.amount - amountToConsume
              });
              amountToConsume = 0;
            }
          }
        }

        if (record.isPosArrears !== false && actualCashReceived > 0) {
          const sale = await salesService.createSale({
            amount: actualCashReceived,
            discount: 0,
            description: `Account Settled: ${record.name}`,
            cartItems: [
              { name: 'Account Settlement (Balance)', price: actualCashReceived, cost: 0, qty: 1 }
            ],
            userId: 'system',
            customerName: record.name,
            isCredit: false,
            isAccountSettlement: true
          });
          saleRefId = sale.id;
        }

        await duesService.updateDue(record.id, {
          status: newStatus,
          linkedSaleId: saleRefId || null
        });

        if (actualCashReceived > 0) {
          notify.success(`Marked as Paid. Rs ${actualCashReceived.toFixed(2)} added to Sales.`);
        } else {
          notify.success('Marked as Paid. Covered by existing payments.');
        }
      } else {
        const newStatus = 'Pending';
        if (record.linkedSaleId) {
          await salesService.deleteSale(record.linkedSaleId);
        }

        if (record.consumedPaymentAmount && record.consumedPaymentAmount > 0) {
          await duesService.createDue({
            customerId: record.customerId,
            customerName: record.name,
            phone: record.phone || '',
            area: record.area || '',
            amount: record.consumedPaymentAmount,
            status: 'Paid',
            type: 'Payment',
            description: 'Restored Payment from Undo'
          });
        }

        await duesService.updateDue(record.id, {
          status: newStatus,
          linkedSaleId: null
        });

        notify.success('Undone Paid status & Removed from Sales');
      }
      fetchRecords();
    } catch (error) {
      console.error('Error updating status:', error);
      notify.error('Failed to update status.');
    }
  };

  const handleGroupPayment = async (group) => {
    try {
      const paymentAmount = Number(payingAmount);
      if (!paymentAmount || paymentAmount <= 0) {
        setPayingRecordId(null);
        return;
      }

      if (group.hasPosArrears) {
        await salesService.createSale({
          amount: paymentAmount,
          discount: 0,
          description: `Account Payment: ${group.name}`,
          cartItems: [{ name: 'Account Settlement', price: paymentAmount, cost: 0, qty: 1 }],
          userId: 'system',
          customerName: group.name,
          isCredit: false,
          isAccountSettlement: true
        });
      }

      await duesService.createDue({
        customerId: group.directoryId || null,
        customerName: group.name,
        phone: group.phone || '',
        area: group.area || '',
        amount: paymentAmount,
        status: 'Paid',
        type: 'Payment',
        description: 'Account Payment'
      });

      notify.success(`Payment of Rs ${paymentAmount.toFixed(2)} recorded.`);
      setPayingRecordId(null);
      setPayingAmount('');
      fetchRecords();
    } catch (err) {
      console.error(err);
      notify.error('Failed to process payment');
    }
  };

  const handlePartialDuePayment = async (record, amountValue, group) => {
    const payAmt = Number(amountValue);
    if (!payAmt || payAmt <= 0) {
      setPayingRecordId(null);
      setPayingAmount('');
      return;
    }

    try {
      if (payAmt >= Number(record.amount || 0)) {
        await toggleStatus(record, group);
      } else {
        if (record.isPosArrears !== false) {
          await salesService.createSale({
            amount: payAmt,
            discount: 0,
            description: `Account Payment: ${group.name}`,
            cartItems: [{ name: 'Account Settlement', price: payAmt, cost: 0, qty: 1 }],
            userId: 'system',
            customerName: group.name,
            isCredit: false,
            isAccountSettlement: true
          });
        }

        await duesService.createDue({
          customerId: group.directoryId || record.customerId || null,
          customerName: group.name,
          phone: group.phone || record.phone || '',
          area: group.area || record.area || '',
          amount: payAmt,
          status: 'Paid',
          type: 'Payment',
          description: 'Partial Account Payment'
        });

        notify.success(`Payment of Rs ${payAmt.toFixed(2)} recorded.`);
        fetchRecords();
      }
      setPayingRecordId(null);
      setPayingAmount('');
    } catch (error) {
      console.error('Error processing partial payment:', error);
      notify.error('Failed to process payment.');
    }
  };

  const confirmDeleteRecord = async () => {
    if (!deleteRecordId) return;
    try {
      await duesService.deleteDue(deleteRecordId);
      notify.success('Record deleted successfully.');
      fetchRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
      notify.error('Failed to delete record.');
    } finally {
      setDeleteRecordId(null);
    }
  };

  const confirmDeleteGroup = async () => {
    if (!deleteGroupData) return;
    try {
      for (const record of deleteGroupData.records) {
        if (record.id) {
          await duesService.deleteDue(record.id);
        }
      }
      notify.success('All dues for this customer deleted.');
      fetchRecords();
    } catch (error) {
      console.error('Error deleting group:', error);
      notify.error('Failed to delete dues.');
    } finally {
      setDeleteGroupData(null);
    }
  };

  const confirmDeleteCustomerDirectory = async () => {
    if (!deleteCustomerData) return;
    try {
      if (deleteCustomerData.directoryId) {
        await customerService.deleteCustomer(deleteCustomerData.directoryId);
      }
      for (const record of deleteCustomerData.records) {
        if (record.id) {
          await duesService.deleteDue(record.id);
        }
      }
      notify.success('Customer deleted successfully.');
      fetchRecords();
    } catch (error) {
      console.error('Error deleting customer:', error);
      notify.error('Failed to delete customer.');
    } finally {
      setDeleteCustomerData(null);
    }
  };

  const handleSaveInlineEdit = async (group, field) => {
    try {
      let nextValue = editingValue.trim();

      if (field === 'phone' && nextValue) {
        const phoneCheck = validateTextLkPhone(nextValue, { required: false });
        if (!phoneCheck.valid) {
          notify.error(phoneCheck.error || 'Invalid Text.lk phone number format.');
          return;
        }
        nextValue = phoneCheck.formatted;

        const { duplicatePhoneCustomer } = findDuplicateCustomer(
          [...(directoryRecords || []), ...(records || [])],
          {
            phone: nextValue,
            excludeId: group.directoryId || null,
            excludeNameKey: group.nameKey
          }
        );
        if (duplicatePhoneCustomer) {
          notify.error(`Phone number ${nextValue} is already registered to "${duplicatePhoneCustomer.name}".`);
          return;
        }
      }

      const custId =
        group.directoryId ||
        (await customerService.findOrCreateCustomerByName(
          group.name,
          field === 'phone' ? nextValue : group.phone,
          field === 'area' ? nextValue : group.area
        ));
      if (group.directoryId) {
        await customerService.updateCustomer(custId, { [field]: nextValue });
      }
      setEditingRecordId(null);
      fetchRecords();
      notify.success(`${field === 'phone' ? 'Phone' : 'Area'} updated!`);
    } catch (err) {
      console.error(`Failed to update ${field}:`, err);
      notify.error(err.message || `Failed to update ${field}`);
    }
  };

  const openWhatsAppMessage = (customerName, customerPhone, dueAmount) => {
    let clean = (customerPhone || '').replace(/[^0-9]/g, '');
    if (clean.startsWith('0')) {
      clean = '94' + clean.slice(1);
    } else if (clean.length === 9) {
      clean = '94' + clean;
    }

    const formattedAmount = Number(dueAmount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    const text = `*DESH Digital Hub - Payment Reminder*\n\nDear ${customerName},\nThis is a friendly reminder that you have an outstanding balance of *Rs. ${formattedAmount}* in your account.\nKindly settle this amount at your earliest convenience.\n\nThank you!\n*DESH Digital Hub*\nInquiries: 071 998 9000`;

    const url = `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleWhatsAppReminder = (group) => {
    if (!group) return;
    const cleanPhone = (group.phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.length >= 9) {
      openWhatsAppMessage(group.name, group.phone, group.totalPending);
    } else {
      setPhoneModalCustomer(group);
      setPhoneModalInput(group.phone || '');
    }
  };

  const handleDirectoryWhatsApp = (group) => {
    const check = formatLkRecipient(group?.phone || '');
    if (!check.valid) {
      notify.error('Please add a valid phone number first.');
      return;
    }
    window.open(`https://wa.me/${check.numbers[0]}`, '_blank', 'noopener,noreferrer');
  };

  const handleDirectorySms = (group) => {
    if (!group) return;
    const hasPhone = formatLkRecipient(group.phone || '').valid;
    setSmsReminderTarget({
      group,
      name: group.name,
      phone: group.phone || '',
      dueAmount: null,
      modalTitle: 'Send SMS to Customer',
      modalSubtitle: hasPhone
        ? `${group.name} • ${group.phone}`
        : `${group.name} • Enter mobile number to save & send`,
      messageLabel: 'Customer SMS',
      submitLabel: hasPhone ? 'Send SMS' : 'Save & Send SMS',
      message: buildCustomerFollowUpSms(group.name)
    });
  };

  const handleSmsReminder = (group) => {
    if (!group) return;
    const hasPhone = formatLkRecipient(group.phone || '').valid;
    setSmsReminderTarget({
      group,
      name: group.name,
      phone: group.phone || '',
      dueAmount: group.totalPending,
      modalSubtitle: hasPhone
        ? `${group.name} • Due: Rs. ${Number(group.totalPending || 0).toFixed(2)}`
        : `${group.name} • Due: Rs. ${Number(group.totalPending || 0).toFixed(2)} • No phone saved`,
      submitLabel: hasPhone ? 'Send SMS Reminder' : 'Save & Send SMS',
      message: buildDueReminderSms(group.name, group.totalPending)
    });
  };

  const savePhoneAndSendReminder = async () => {
    if (!phoneModalCustomer) return;
    const phoneCheck = validateTextLkPhone(phoneModalInput, { required: true });
    if (!phoneCheck.valid) {
      notify.error(phoneCheck.error || 'Please enter a valid Text.lk phone number (e.g. 0719989000 or 94719989000).');
      return;
    }

    const formattedPhone = phoneCheck.formatted;
    const { duplicatePhoneCustomer } = findDuplicateCustomer(
      [...(directoryRecords || []), ...(records || [])],
      {
        phone: formattedPhone,
        excludeId: phoneModalCustomer.directoryId || null,
        excludeNameKey: phoneModalCustomer.nameKey
      }
    );
    if (duplicatePhoneCustomer) {
      notify.error(`Phone number ${formattedPhone} is already registered to "${duplicatePhoneCustomer.name}".`);
      return;
    }

    setIsSavingPhone(true);
    try {
      const updated = phoneModalCustomer.directoryId
        ? await customerService.updateCustomer(phoneModalCustomer.directoryId, { phone: formattedPhone })
        : null;
      if (!updated && phoneModalCustomer.name) {
        await customerService.findOrCreateCustomerByName(
          phoneModalCustomer.name,
          formattedPhone,
          phoneModalCustomer.area || ''
        );
      }
      notify.success('Phone number saved successfully.');
      openWhatsAppMessage(phoneModalCustomer.name, formattedPhone, phoneModalCustomer.totalPending);
      setPhoneModalCustomer(null);
      setPhoneModalInput('');
      fetchRecords();
    } catch (err) {
      console.error(err);
      notify.error(err.message || 'Failed to update phone number.');
    } finally {
      setIsSavingPhone(false);
    }
  };

  const effectiveSalesHistory = useMemo(
    () => (Array.isArray(propSalesHistory) ? propSalesHistory : fallbackSalesHistory),
    [propSalesHistory, fallbackSalesHistory]
  );

  // Auto-star top 10 customers by bill count over the trailing 3 months
  const autoStarredInfo = useMemo(
    () => computeAutoStarredCustomers(effectiveSalesHistory, { months: 3, limit: 10 }),
    [effectiveSalesHistory]
  );

  // Group Records logic
  const allGrouped = useMemo(() => {
    const acc = {};

    (directoryRecords || []).forEach((dir) => {
      const key = dir.name?.trim().toLowerCase() || 'unnamed';
      acc[key] = {
        nameKey: key,
        name: dir.name,
        phone: dir.phone || '',
        area: dir.area || '',
        mostVisited: autoStarredInfo.starredKeys.has(key),
        recentBillCount: autoStarredInfo.billCounts.get(key) || 0,
        records: [],
        totalPending: 0,
        advanceBalance: 0,
        hasPending: false,
        hasAdvance: false,
        hasPosArrears: false,
        directoryId: dir.id,
        isOnlyDirectory: true
      };
    });

    (records || []).forEach((record) => {
      const key = record.name?.trim().toLowerCase() || 'unnamed';
      if (!acc[key]) {
        acc[key] = {
          nameKey: key,
          name: record.name,
          phone: record.phone || '',
          area: record.area || '',
          mostVisited: autoStarredInfo.starredKeys.has(key),
          recentBillCount: autoStarredInfo.billCounts.get(key) || 0,
          records: [],
          totalPending: 0,
          advanceBalance: 0,
          hasPending: false,
          hasAdvance: false,
          hasPosArrears: false,
          directoryId: null,
          isOnlyDirectory: false
        };
      }
      acc[key].isOnlyDirectory = false;
      acc[key].records.push(record);
      if (record.isPosArrears) acc[key].hasPosArrears = true;
      if (!acc[key].phone && record.phone) acc[key].phone = record.phone;
      if (!acc[key].area && record.area) acc[key].area = record.area;
    });

    Object.values(acc).forEach((group) => {
      let pendingTotal = 0;
      let paymentTotal = 0;

      group.records.forEach((r) => {
        if (r.type === 'Payment') {
          paymentTotal += Number(r.amount || 0);
        } else if (r.status === 'Pending') {
          pendingTotal += Number(r.amount || 0);
        }
      });

      const netBalance = pendingTotal - paymentTotal;
      if (netBalance > 0) {
        group.totalPending = netBalance;
        group.advanceBalance = 0;
        group.hasPending = true;
        group.hasAdvance = false;
      } else if (netBalance < 0) {
        group.totalPending = 0;
        group.advanceBalance = Math.abs(netBalance);
        group.hasPending = false;
        group.hasAdvance = true;
      } else {
        group.totalPending = 0;
        group.advanceBalance = 0;
      }
    });

    return Object.values(acc);
  }, [records, directoryRecords, autoStarredInfo]);

  // Extract unique areas
  const uniqueAreas = useMemo(() => {
    const areas = new Set();
    allGrouped.forEach((g) => {
      if (g.area && g.area.trim()) areas.add(g.area.trim());
    });
    return Array.from(areas).sort();
  }, [allGrouped]);

  // Filter & Sort
  const filteredGroups = useMemo(() => {
    const q = searchCustomer.toLowerCase().trim();
    const qArea = searchArea.toLowerCase().trim();
    const qPhone = searchPhone.trim();

    const list = allGrouped.filter((g) => {
      if (
        q &&
        !(g.name || '').toLowerCase().includes(q) &&
        !(g.phone || '').toLowerCase().includes(q) &&
        !(g.area || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (qArea && !(g.area || '').toLowerCase().includes(qArea)) return false;
      if (qPhone && !(g.phone || '').includes(qPhone)) return false;

      if (activeCustomersTab === 'dues') {
        if (duesStatusFilter === 'PENDING' && !g.hasPending) return false;
        if (duesStatusFilter === 'ADVANCE' && !g.hasAdvance) return false;
        if (duesStatusFilter === 'SETTLED' && (g.hasPending || g.hasAdvance)) return false;
        if (duesStatusFilter === 'ALL' && !g.hasPending && !g.hasAdvance) return false;
      }

      return true;
    });

    const effectiveSortBy =
      activeCustomersTab === 'all' && (sortBy === 'due-desc' || sortBy === 'advance-desc')
        ? 'name-asc'
        : sortBy;

    const compareNames = (a, b) =>
      (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });

    list.sort((a, b) => {
      if (effectiveSortBy === 'due-desc') return b.totalPending - a.totalPending || compareNames(a, b);
      if (effectiveSortBy === 'advance-desc') return b.advanceBalance - a.advanceBalance || compareNames(a, b);
      if (effectiveSortBy === 'fav-desc') {
        const starDiff = (b.mostVisited ? 1 : 0) - (a.mostVisited ? 1 : 0);
        if (starDiff !== 0) return starDiff;
        return compareNames(a, b);
      }
      if (effectiveSortBy === 'name-asc') return compareNames(a, b);
      return compareNames(a, b);
    });

    return list;
  }, [allGrouped, searchCustomer, searchArea, searchPhone, activeCustomersTab, duesStatusFilter, sortBy]);

  // Summary metrics
  const kpiStats = useMemo(() => {
    let totalPendingDues = 0;
    let totalAdvanceDues = 0;
    let pendingAccountsCount = 0;
    let advanceAccountsCount = 0;
    let settledAccountsCount = 0;
    let favoriteCount = 0;
    let withPhoneCount = 0;

    allGrouped.forEach((g) => {
      totalPendingDues += g.totalPending || 0;
      totalAdvanceDues += g.advanceBalance || 0;
      if (g.hasPending) pendingAccountsCount += 1;
      else if (g.hasAdvance) advanceAccountsCount += 1;
      else settledAccountsCount += 1;
      if (g.mostVisited) favoriteCount += 1;
      if (g.phone && g.phone.trim()) withPhoneCount += 1;
    });

    return {
      totalPendingDues,
      totalAdvanceDues,
      pendingAccountsCount,
      advanceAccountsCount,
      settledAccountsCount,
      favoriteCount,
      withPhoneCount
    };
  }, [allGrouped]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedGroups = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredGroups.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredGroups, safeCurrentPage]);

  const selectedGroups = useMemo(
    () => allGrouped.filter((g) => selectedKeys.has(g.nameKey)),
    [allGrouped, selectedKeys]
  );

  const handleSelectAllFiltered = () => {
    setSelectedKeys(new Set(filteredGroups.map((g) => g.nameKey)));
  };

  const handleConfirmMerge = async (payload) => {
    setIsMerging(true);
    try {
      await customerService.mergeCustomers(payload);
      notify.success(`Merged ${selectedGroups.length} customers into "${payload.targetName}"`);
      setIsMergeModalOpen(false);
      setSelectedKeys(new Set());
      fetchRecords();
    } catch (err) {
      console.error('Merge failed:', err);
      notify.error(err.message || 'Failed to merge selected customers.');
    } finally {
      setIsMerging(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedGroups.length === 0) return;
    try {
      const dirIds = selectedGroups.map((g) => g.directoryId).filter(Boolean);
      if (dirIds.length > 0) {
        await customerService.bulkDeleteCustomers(dirIds);
      }
      // Also remove orphan dues records for any selected groups that had no directoryId
      for (const group of selectedGroups) {
        if (!group.directoryId) {
          for (const rec of group.records || []) {
            if (rec.id) await duesService.deleteDue(rec.id);
          }
        }
      }
      notify.success(`Deleted ${selectedGroups.length} selected customer(s).`);
      setSelectedKeys(new Set());
      setIsBulkDeleteOpen(false);
      fetchRecords();
    } catch (err) {
      console.error('Bulk delete failed:', err);
      notify.error('Failed to delete selected customers.');
    }
  };

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const start = Math.max(1, Math.min(safeCurrentPage - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [totalPages, safeCurrentPage]);

  const hasActiveFilters = Boolean(
    searchCustomer.trim() ||
      searchArea ||
      searchPhone.trim() ||
      (activeCustomersTab === 'dues' && (duesStatusFilter !== 'ALL' || sortBy !== 'due-desc')) ||
      (activeCustomersTab === 'all' && sortBy !== 'name-asc' && sortBy !== 'due-desc' && sortBy !== 'advance-desc')
  );

  // Reset Filters
  const handleResetFilters = () => {
    setSearchCustomer('');
    setSearchArea('');
    setSearchPhone('');
    setDuesStatusFilter('ALL');
    setSortBy(activeCustomersTab === 'all' ? 'name-asc' : 'due-desc');
    setCurrentPage(1);
    notify.info('Filters reset to default');
  };

  const handleKpiSelect = (cardId) => {
    setCurrentPage(1);
    setActiveCustomersTab('dues');
    if (cardId === 'net') {
      setDuesStatusFilter('ALL');
    } else if (cardId === 'pending') {
      setDuesStatusFilter((prev) => (activeCustomersTab === 'dues' && prev === 'PENDING' ? 'ALL' : 'PENDING'));
    } else if (cardId === 'advance') {
      setDuesStatusFilter((prev) => (activeCustomersTab === 'dues' && prev === 'ADVANCE' ? 'ALL' : 'ADVANCE'));
    } else if (cardId === 'settled') {
      setDuesStatusFilter((prev) => (activeCustomersTab === 'dues' && prev === 'SETTLED' ? 'ALL' : 'SETTLED'));
    }
  };

  return (
    <div className="w-full h-full bg-[#0B0F17] text-[#F8FAFC] flex flex-col gap-3.5 min-h-0">
      <CustomersHeader
        activeCustomersTab={activeCustomersTab}
        loading={loading}
        onRefresh={fetchRecords}
        onOpenCsvImport={() => setIsCsvImportOpen(true)}
        isAddFormOpen={isAddFormOpen}
        onToggleAddForm={() => setIsAddFormOpen((prev) => !prev)}
      />

      <CustomersKpiCards
        totalCustomersCount={allGrouped.length}
        favoriteCount={kpiStats.favoriteCount}
        withPhoneCount={kpiStats.withPhoneCount}
        areasCount={uniqueAreas.length}
        totalPendingDues={kpiStats.totalPendingDues}
        pendingAccountsCount={kpiStats.pendingAccountsCount}
        totalAdvanceDues={kpiStats.totalAdvanceDues}
        advanceAccountsCount={kpiStats.advanceAccountsCount}
        settledAccountsCount={kpiStats.settledAccountsCount}
        activeCustomersTab={activeCustomersTab}
        duesStatusFilter={duesStatusFilter}
        onSelectCard={handleKpiSelect}
      />

      <CustomersFiltersBar
        searchCustomer={searchCustomer}
        onSearchCustomerChange={(val) => {
          setSearchCustomer(val);
          setCurrentPage(1);
        }}
        searchArea={searchArea}
        onSearchAreaChange={(val) => {
          setSearchArea(val);
          setCurrentPage(1);
        }}
        uniqueAreas={uniqueAreas}
        searchPhone={searchPhone}
        onSearchPhoneChange={(val) => {
          setSearchPhone(val);
          setCurrentPage(1);
        }}
        sortBy={sortBy}
        onSortByChange={(val) => {
          setSortBy(val);
          setCurrentPage(1);
        }}
        activeCustomersTab={activeCustomersTab}
        duesStatusFilter={duesStatusFilter}
        onDuesStatusFilterChange={(val) => {
          setDuesStatusFilter(val);
          setCurrentPage(1);
        }}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        filteredCount={filteredGroups.length}
      />

      <CustomersBulkActionBar
        selectedCount={selectedGroups.length}
        totalFilteredCount={filteredGroups.length}
        onSelectAllFiltered={handleSelectAllFiltered}
        onClearSelection={() => setSelectedKeys(new Set())}
        onOpenMerge={() => setIsMergeModalOpen(true)}
        onOpenBulkDelete={() => setIsBulkDeleteOpen(true)}
      />

      {isAddFormOpen && (
        <AddCustomerForm
          name={name}
          setName={setName}
          phone={phone}
          setPhone={setPhone}
          area={area}
          setArea={setArea}
          amount={amount}
          setAmount={setAmount}
          isPosArrears={isPosArrears}
          setIsPosArrears={setIsPosArrears}
          isSubmitting={isSubmitting}
          handleSubmit={handleSubmit}
          activeCustomersTab={activeCustomersTab}
          directoryRecords={directoryRecords}
          onClose={() => setIsAddFormOpen(false)}
        />
      )}

      <CustomersTable
        loading={loading}
        paginatedGroups={paginatedGroups}
        totalFilteredCount={filteredGroups.length}
        safeCurrentPage={safeCurrentPage}
        totalPages={totalPages}
        pageSize={ITEMS_PER_PAGE}
        pageNumbers={pageNumbers}
        activeCustomersTab={activeCustomersTab}
        editingRecordId={editingRecordId}
        editingField={editingField}
        editingValue={editingValue}
        setEditingValue={setEditingValue}
        onStartEdit={(nameKey, field, currentVal) => {
          setEditingRecordId(nameKey);
          setEditingField(field);
          setEditingValue(currentVal);
        }}
        onCancelEdit={() => setEditingRecordId(null)}
        onSaveEdit={handleSaveInlineEdit}
        payingRecordId={payingRecordId}
        payingAmount={payingAmount}
        setPayingAmount={setPayingAmount}
        onStartPay={(group) => {
          setPayingRecordId(group.nameKey);
          setPayingAmount(group.totalPending > 0 ? group.totalPending : '');
        }}
        onCancelPay={() => {
          setPayingRecordId(null);
          setPayingAmount('');
        }}
        onConfirmPay={handleGroupPayment}
        onSelectCustomer={setSelectedCustomerForModal}
        onWhatsAppReminder={handleWhatsAppReminder}
        onSmsReminder={handleSmsReminder}
        onDirectWhatsApp={handleDirectoryWhatsApp}
        onDirectSms={handleDirectorySms}
        selectedKeys={selectedKeys}
        onToggleSelect={handleToggleSelect}
        onToggleSelectPage={handleToggleSelectPage}
        onDeleteCustomerOrGroup={(group) => {
          if (activeCustomersTab === 'all') {
            setDeleteCustomerData(group);
          } else {
            setDeleteGroupData(group);
          }
        }}
        onResetFilters={handleResetFilters}
        onPageChange={setCurrentPage}
      />

      {/* Customer History Modal */}
      {selectedCustomerForModal && (
        <CustomerHistoryModal
          customer={selectedCustomerForModal}
          onClose={() => setSelectedCustomerForModal(null)}
          isAdmin={isAdmin}
          payingRecordId={payingRecordId}
          setPayingRecordId={setPayingRecordId}
          payingAmount={payingAmount}
          setPayingAmount={setPayingAmount}
          handlePartialPayment={handlePartialDuePayment}
          toggleStatus={toggleStatus}
          handleDelete={(recordId) => setDeleteRecordId(recordId)}
          onSendWhatsAppReminder={handleWhatsAppReminder}
          onSendSmsReminder={handleSmsReminder}
        />
      )}

      {/* Missing Phone Modal (WhatsApp) */}
      <CustomerPhoneModal
        isOpen={!!phoneModalCustomer}
        customer={phoneModalCustomer}
        phoneInput={phoneModalInput}
        setPhoneInput={setPhoneModalInput}
        onClose={() => {
          setPhoneModalCustomer(null);
          setPhoneModalInput('');
        }}
        onSaveAndSend={savePhoneAndSendReminder}
        isSaving={isSavingPhone}
        existingCustomers={allGrouped}
      />

      {/* Send SMS Due Reminder Modal */}
      <Suspense fallback={null}>
        {smsReminderTarget && (
          <SendSmsBillModal
            isOpen={!!smsReminderTarget}
            onClose={() => setSmsReminderTarget(null)}
            initialPhone={smsReminderTarget.phone}
            presetMessage={smsReminderTarget.message}
            modalTitle={smsReminderTarget.modalTitle || 'Send SMS Payment Reminder'}
            modalSubtitle={
              smsReminderTarget.modalSubtitle ||
              `${smsReminderTarget.name} • Due: Rs. ${Number(smsReminderTarget.dueAmount || 0).toFixed(2)}`
            }
            messageLabel={smsReminderTarget.messageLabel || 'Reminder SMS'}
            submitLabel={smsReminderTarget.submitLabel || 'Send SMS Reminder'}
            onSent={async (res, usedPhone) => {
              const grp = smsReminderTarget.group;
              const normalizedPhone = res?.recipient || validateTextLkPhone(usedPhone).formatted || usedPhone;
              if (normalizedPhone && !formatLkRecipient(smsReminderTarget.phone || '').valid) {
                try {
                  const updated = grp?.directoryId
                    ? await customerService.updateCustomer(grp.directoryId, { phone: normalizedPhone })
                    : null;
                  if (!updated && (grp?.name || smsReminderTarget.name)) {
                    await customerService.findOrCreateCustomerByName(
                      grp?.name || smsReminderTarget.name,
                      normalizedPhone,
                      grp?.area || ''
                    );
                  }
                  notify.success('Customer phone saved!');
                  fetchRecords();
                } catch (err) {
                  console.error('Failed to save customer phone:', err);
                  notify.error(err.message || 'Could not save phone number to customer account.');
                }
              }
            }}
          />
        )}
        {isCsvImportOpen && (
          <ImportContactsCsvModal
            isOpen={isCsvImportOpen}
            onClose={() => setIsCsvImportOpen(false)}
            existingCustomers={directoryRecords}
            onImported={fetchRecords}
          />
        )}
      </Suspense>

      {/* Delete Single Due/Payment Record Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteRecordId}
        onClose={() => setDeleteRecordId(null)}
        onConfirm={confirmDeleteRecord}
        title="Delete Record?"
        message="Are you sure you want to delete this transaction record? This action cannot be undone."
      />

      {/* Clear Group Dues Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteGroupData}
        onClose={() => setDeleteGroupData(null)}
        onConfirm={confirmDeleteGroup}
        title="Clear All Dues for Customer?"
        message={`Are you sure you want to delete all dues for ${deleteGroupData?.name}? This action cannot be undone.`}
      />

      {/* Delete Customer from Directory Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteCustomerData}
        onClose={() => setDeleteCustomerData(null)}
        onConfirm={confirmDeleteCustomerDirectory}
        title="Delete Customer from Directory?"
        message={`Are you sure you want to completely delete ${deleteCustomerData?.name} and all their records?`}
      />

      {/* Merge Selected Customers Modal */}
      <MergeCustomersModal
        isOpen={isMergeModalOpen}
        selectedGroups={selectedGroups}
        onClose={() => !isMerging && setIsMergeModalOpen(false)}
        onConfirmMerge={handleConfirmMerge}
        isMerging={isMerging}
      />

      {/* Bulk Delete Selected Customers Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        onConfirm={handleConfirmBulkDelete}
        title={`Delete ${selectedGroups.length} Selected Customers?`}
        message={`Are you sure you want to delete ${selectedGroups.length} selected customer(s) and their linked records? This action cannot be undone.`}
      />
    </div>
  );
}
