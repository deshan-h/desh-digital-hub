import { useState, useEffect, useMemo, useCallback } from 'react';
import { customerService, duesService, salesService } from '../../services/supabaseService';
import { notify } from '../../utils/toast';
import DeleteConfirmModal from '../../components/DeleteConfirmModal';
import {
  CustomersHeader,
  CustomersKpiCards,
  CustomersFiltersBar,
  AddCustomerForm,
  CustomersTable,
  CustomerHistoryModal,
  CustomerPhoneModal
} from './CustomersComponents';

const ITEMS_PER_PAGE = 20;

export default function Customers({ isAdmin }) {
  const [records, setRecords] = useState([]);
  const [directoryRecords, setDirectoryRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  // Navigation & Sub-Tab: 'dues' (Customer Balances) or 'all' (Customer Directory)
  const [activeCustomersTab, setActiveCustomersTab] = useState('dues');

  // Search & Filter States
  const [searchCustomer, setSearchCustomer] = useState('');
  const [searchArea, setSearchArea] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [duesStatusFilter, setDuesStatusFilter] = useState('ALL'); // 'ALL', 'PENDING', 'ADVANCE', 'SETTLED'
  const [sortBy, setSortBy] = useState('due-desc'); // 'due-desc', 'advance-desc', 'name-asc', 'fav-desc'

  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [selectedCustomerForModal, setSelectedCustomerForModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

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

  // WhatsApp Reminder & Phone Modal State
  const [phoneModalCustomer, setPhoneModalCustomer] = useState(null);
  const [phoneModalInput, setPhoneModalInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);

  const loadRecordsData = useCallback(async () => {
    const [dues, dirData] = await Promise.all([
      duesService.getCustomerDues(),
      customerService.getCustomers()
    ]);
    return { dues: dues || [], dirData: dirData || [] };
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { dues, dirData } = await loadRecordsData();
      setRecords(dues);
      setDirectoryRecords(dirData);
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
      .then(({ dues, dirData }) => {
        if (active) {
          setRecords(dues);
          setDirectoryRecords(dirData);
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
    if (!name.trim()) {
      notify.error('Customer Name is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const custId = await customerService.findOrCreateCustomerByName(
        name.trim(),
        phone.trim(),
        area.trim()
      );

      if (amount && Number(amount) > 0) {
        await duesService.createDue({
          customerId: custId,
          customerName: name.trim(),
          phone: phone.trim(),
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
      notify.error('Failed to add record.');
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
      const custId =
        group.directoryId ||
        (await customerService.findOrCreateCustomerByName(
          group.name,
          field === 'phone' ? editingValue : group.phone,
          field === 'area' ? editingValue : group.area
        ));
      if (group.directoryId) {
        await customerService.updateCustomer(custId, { [field]: editingValue });
      }
      for (const r of group.records) {
        if (r.id) await duesService.updateDue(r.id, { [field]: editingValue });
      }
      setEditingRecordId(null);
      fetchRecords();
      notify.success(`${field === 'phone' ? 'Phone' : 'Area'} updated!`);
    } catch (err) {
      console.error(`Failed to update ${field}:`, err);
      notify.error(`Failed to update ${field}`);
    }
  };

  const toggleFavorite = async (group, e) => {
    if (e) e.stopPropagation();
    try {
      const isNowFavorite = !group.mostVisited;

      if (!group.directoryId) {
        await customerService.createCustomer({
          name: group.name,
          phone: group.phone || '',
          area: group.area || '',
          mostVisited: true
        });
        notify.success('Added to favorites');
      } else {
        await customerService.updateCustomer(group.directoryId, {
          mostVisited: isNowFavorite
        });
        notify.success(isNowFavorite ? 'Added to favorites' : 'Removed from favorites');
      }

      fetchRecords();
    } catch (error) {
      console.error('Error toggling favorite:', error);
      notify.error('Failed to update favorite status.');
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

  const savePhoneAndSendReminder = async () => {
    if (!phoneModalCustomer) return;
    const trimmedPhone = phoneModalInput.trim();
    const cleanDigits = trimmedPhone.replace(/[^0-9]/g, '');

    if (cleanDigits.length < 9) {
      notify.error('Please enter a valid phone number (at least 9 digits).');
      return;
    }

    setIsSavingPhone(true);
    try {
      if (phoneModalCustomer.directoryId) {
        await customerService.updateCustomer(phoneModalCustomer.directoryId, { phone: trimmedPhone });
      }
      for (const r of phoneModalCustomer.records) {
        if (r.id) {
          await duesService.updateDue(r.id, { phone: trimmedPhone });
        }
      }
      notify.success('Phone number saved successfully.');
      openWhatsAppMessage(phoneModalCustomer.name, trimmedPhone, phoneModalCustomer.totalPending);
      setPhoneModalCustomer(null);
      setPhoneModalInput('');
      fetchRecords();
    } catch (err) {
      console.error(err);
      notify.error('Failed to update phone number.');
    } finally {
      setIsSavingPhone(false);
    }
  };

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
        mostVisited: !!dir.mostVisited,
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
          mostVisited: false,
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
  }, [records, directoryRecords]);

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

    list.sort((a, b) => {
      if (sortBy === 'due-desc') return b.totalPending - a.totalPending;
      if (sortBy === 'advance-desc') return b.advanceBalance - a.advanceBalance;
      if (sortBy === 'fav-desc') return (b.mostVisited ? 1 : 0) - (a.mostVisited ? 1 : 0);
      if (sortBy === 'name-asc') return (a.name || '').localeCompare(b.name || '');
      return 0;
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

    allGrouped.forEach((g) => {
      totalPendingDues += g.totalPending || 0;
      totalAdvanceDues += g.advanceBalance || 0;
      if (g.hasPending) pendingAccountsCount += 1;
      else if (g.hasAdvance) advanceAccountsCount += 1;
      else settledAccountsCount += 1;
      if (g.mostVisited) favoriteCount += 1;
    });

    return {
      totalPendingDues,
      totalAdvanceDues,
      pendingAccountsCount,
      advanceAccountsCount,
      settledAccountsCount,
      favoriteCount
    };
  }, [allGrouped]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedGroups = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredGroups.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredGroups, safeCurrentPage]);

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
      duesStatusFilter !== 'ALL' ||
      sortBy !== 'due-desc'
  );

  // Reset Filters
  const handleResetFilters = () => {
    setSearchCustomer('');
    setSearchArea('');
    setSearchPhone('');
    setDuesStatusFilter('ALL');
    setSortBy('due-desc');
    setCurrentPage(1);
    notify.info('Filters reset to default');
  };

  const handleKpiSelect = (cardId) => {
    setCurrentPage(1);
    if (cardId === 'directory') {
      setActiveCustomersTab('all');
      return;
    }
    setActiveCustomersTab('dues');
    if (cardId === 'pending') {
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
        onTabChange={(tab) => {
          setActiveCustomersTab(tab);
          setCurrentPage(1);
        }}
        pendingCount={kpiStats.pendingAccountsCount}
        totalCustomersCount={allGrouped.length}
        loading={loading}
        onRefresh={fetchRecords}
        isAddFormOpen={isAddFormOpen}
        onToggleAddForm={() => setIsAddFormOpen((prev) => !prev)}
      />

      <CustomersKpiCards
        totalCustomersCount={allGrouped.length}
        favoriteCount={kpiStats.favoriteCount}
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
        onToggleFavorite={toggleFavorite}
        onSelectCustomer={setSelectedCustomerForModal}
        onWhatsAppReminder={handleWhatsAppReminder}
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
        />
      )}

      {/* Missing Phone WhatsApp Modal */}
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
      />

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
    </div>
  );
}
