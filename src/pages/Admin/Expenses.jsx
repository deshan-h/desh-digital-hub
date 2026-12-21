import { useState, useEffect, useMemo } from 'react';
import { expenseService } from '../../services/supabaseService';
import { parseTimestamp } from '../../utils/helpers';
import {
  Search,
  Plus,
  Trash2,
  Wallet,
  DollarSign,
  ChevronDown,
  RotateCcw,
  RefreshCw,
  X,
  Download,
  Clock,
  Receipt,
  TrendingUp,
  Layers,
  Tag
} from 'lucide-react';
import {
  format,
  addMonths,
  subMonths,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  formatDistanceToNow
} from 'date-fns';
import { notify } from '../../utils/toast';
import DeleteConfirmModal from '../../components/DeleteConfirmModal';
import { PeriodCalendarDropdown, SingleDateCalendarPicker } from '../../components/common/SystemCalendarDropdown';

const QUICK_EXPENSE_ITEMS = [
  { name: "A4 Paper Bundle", tag: "Stationery" },
  { name: "Laminating Rolls", tag: "Stationery" },
  { name: "Printer Ink Bottle", tag: "Printer" },
  { name: "Electricity Bill", tag: "Utility" },
  { name: "Dialog WiFi Bill", tag: "Utility" },
  { name: "Shop Refreshments", tag: "Food" },
  { name: "Hardware Tools", tag: "Hardware" }
];

function getExpenseCategory(record) {
  if (record.category && record.category !== 'General') {
    return record.category;
  }
  const normalizedName = (record.itemName || '').toLowerCase().trim();
  const matched = QUICK_EXPENSE_ITEMS.find(
    (item) => item.name.toLowerCase() === normalizedName || normalizedName.includes(item.tag.toLowerCase())
  );
  return matched ? matched.tag : (record.category || 'General');
}

export default function Expenses({ isAdmin }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  // Month Navigation & Period Filter States
  const [monthFilterType, setMonthFilterType] = useState('this-month'); // 'this-month', 'last-month', 'all-time', 'today', 'yesterday', 'this-week', 'this-year', 'custom-month', 'custom-day', 'custom-range'
  const [currentSelectedMonth, setCurrentSelectedMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [customRange, setCustomRange] = useState({ start: new Date(), end: new Date() });

  // Filter & Sort States
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date-desc'); // 'date-desc', 'date-asc', 'amount-desc', 'amount-asc', 'name-asc'
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  // Add Expense State
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal State
  const [deleteRecordId, setDeleteRecordId] = useState(null);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await expenseService.getExpenses();
      setRecords(data || []);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      notify.error("Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    expenseService.getExpenses()
      .then((data) => {
        if (active) setRecords(data || []);
      })
      .catch((error) => {
        console.error("Error fetching expenses:", error);
        notify.error("Failed to load expenses.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  // Month Navigation Handlers
  const handlePrevMonth = () => {
    const prev = subMonths(currentSelectedMonth, 1);
    setCurrentSelectedMonth(prev);
    setMonthFilterType('custom-month');
  };

  const handleNextMonth = () => {
    const next = addMonths(currentSelectedMonth, 1);
    setCurrentSelectedMonth(next);
    setMonthFilterType('custom-month');
  };

  const handleMonthTypeChange = (type) => {
    setMonthFilterType(type);
    if (type === 'this-month') {
      setCurrentSelectedMonth(new Date());
    } else if (type === 'last-month') {
      setCurrentSelectedMonth(subMonths(new Date(), 1));
    }
  };

  // Compute Active Date Range based on Period Filter
  const { startDate, endDate, periodLabel, triggerLabel } = useMemo(() => {
    const now = new Date();
    let start = null;
    let end = null;
    let label = 'This Month';
    let shortLabel = `This month (${format(now, 'MMM yyyy')})`;

    if (monthFilterType === 'today') {
      start = startOfDay(now);
      end = endOfDay(now);
      label = `Today (${format(now, 'MMM dd, yyyy')})`;
      shortLabel = `Today (${format(now, 'dd MMM')})`;
    } else if (monthFilterType === 'yesterday') {
      const y = subDays(now, 1);
      start = startOfDay(y);
      end = endOfDay(y);
      label = `Yesterday (${format(y, 'MMM dd, yyyy')})`;
      shortLabel = `Yesterday (${format(y, 'dd MMM')})`;
    } else if (monthFilterType === 'this-week') {
      const day = now.getDay();
      const diffToMonday = day === 0 ? 6 : day - 1;
      start = new Date(now);
      start.setDate(now.getDate() - diffToMonday);
      start.setHours(0, 0, 0, 0);
      end = endOfDay(now);
      label = `This Week (${format(start, 'MMM dd')} - ${format(end, 'MMM dd')})`;
      shortLabel = `This Week`;
    } else if (monthFilterType === 'this-month') {
      start = startOfMonth(now);
      end = endOfMonth(now);
      label = `This Month (${format(now, 'MMMM yyyy')})`;
      shortLabel = `This month (${format(now, 'MMM yyyy')})`;
    } else if (monthFilterType === 'last-month') {
      const lm = subMonths(now, 1);
      start = startOfMonth(lm);
      end = endOfMonth(lm);
      label = `Last Month (${format(lm, 'MMMM yyyy')})`;
      shortLabel = `Last month (${format(lm, 'MMM yyyy')})`;
    } else if (monthFilterType === 'this-year') {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
      end = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
      label = `This Year (${now.getFullYear()})`;
      shortLabel = `This Year (${now.getFullYear()})`;
    } else if (monthFilterType === 'custom-month') {
      start = startOfMonth(currentSelectedMonth);
      end = endOfMonth(currentSelectedMonth);
      label = format(currentSelectedMonth, 'MMMM yyyy');
      shortLabel = format(currentSelectedMonth, 'MMMM yyyy');
    } else if (monthFilterType === 'custom-day') {
      start = startOfDay(selectedDate);
      end = endOfDay(selectedDate);
      label = format(selectedDate, 'dd MMM yyyy');
      shortLabel = format(selectedDate, 'dd MMM yyyy');
    } else if (monthFilterType === 'custom-range' && customRange?.start && customRange?.end) {
      start = startOfDay(customRange.start);
      end = endOfDay(customRange.end);
      label = `${format(start, 'dd MMM yyyy')} - ${format(end, 'dd MMM yyyy')}`;
      shortLabel = `${format(start, 'dd MMM')} – ${format(end, 'dd MMM')}`;
    } else if (monthFilterType === 'all-time') {
      start = new Date(2020, 0, 1);
      end = new Date(now.getFullYear() + 2, 11, 31);
      label = 'All Time';
      shortLabel = 'All Time';
    }

    return { startDate: start, endDate: end, periodLabel: label, triggerLabel: shortLabel };
  }, [monthFilterType, currentSelectedMonth, selectedDate, customRange]);

  // Dates that have recorded expenses (shown as subtle markers on the calendar)
  const markedDateKeys = useMemo(() => {
    const keys = new Set();
    records.forEach((r) => {
      const d = r.timestamp ? parseTimestamp(r.timestamp) : (r.expenseDate ? new Date(r.expenseDate) : null);
      if (d && !isNaN(d.getTime())) {
        keys.add(format(d, 'yyyy-MM-dd'));
      }
    });
    return keys;
  }, [records]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!itemName.trim() || !amount) {
      notify.error("Item name and amount are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await expenseService.createExpense({
        itemName: itemName.trim(),
        amount: Number(amount),
        expenseDate
      });
      notify.success("Expense recorded successfully!");
      setItemName('');
      setAmount('');
      setExpenseDate(new Date().toLocaleDateString('en-CA'));
      setIsAddFormOpen(false);
      fetchRecords();
    } catch (error) {
      console.error("Error adding expense:", error);
      notify.error("Failed to add expense.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    if (!isAdmin) return;
    setDeleteRecordId(id);
  };

  const confirmDelete = async () => {
    if (!deleteRecordId) return;
    try {
      await expenseService.deleteExpense(deleteRecordId);
      notify.success("Expense record deleted.");
      fetchRecords();
    } catch (error) {
      console.error("Error deleting expense:", error);
      notify.error("Failed to delete record.");
    } finally {
      setDeleteRecordId(null);
    }
  };

  // Filter & Sort Expenses
  const filteredRecords = useMemo(() => {
    let list = records.filter(r => {
      const recordDate = r.timestamp ? parseTimestamp(r.timestamp) : (r.expenseDate ? new Date(r.expenseDate) : null);

      // Period interval check
      if (startDate && endDate && recordDate) {
        if (recordDate < startDate || recordDate > endDate) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (r.itemName || '').toLowerCase().includes(q);
        const matchesCategory = getExpenseCategory(r).toLowerCase().includes(q);
        if (!matchesName && !matchesCategory) return false;
      }

      // Min/Max Amount
      if (minAmount !== '' && r.amount < Number(minAmount)) return false;
      if (maxAmount !== '' && r.amount > Number(maxAmount)) return false;

      return true;
    });

    // Sorting
    list.sort((a, b) => {
      const dateA = a.timestamp ? parseTimestamp(a.timestamp).getTime() : 0;
      const dateB = b.timestamp ? parseTimestamp(b.timestamp).getTime() : 0;

      if (sortBy === 'date-desc') return dateB - dateA;
      if (sortBy === 'date-asc') return dateA - dateB;
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
      if (sortBy === 'name-asc') return (a.itemName || '').localeCompare(b.itemName || '');
      return 0;
    });

    return list;
  }, [records, startDate, endDate, searchQuery, minAmount, maxAmount, sortBy]);

  // Overall Period Summary KPIs & Category Totals
  const periodSummary = useMemo(() => {
    const totalCount = filteredRecords.length;
    const totalAmount = filteredRecords.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const avgExpense = totalCount > 0 ? totalAmount / totalCount : 0;

    let maxExpense = 0;
    let topItemName = '';
    const categoryTotalsMap = {};

    filteredRecords.forEach((r) => {
      const val = Number(r.amount || 0);
      if (val > maxExpense) {
        maxExpense = val;
        topItemName = r.itemName || '';
      }
      const cat = getExpenseCategory(r);
      categoryTotalsMap[cat] = (categoryTotalsMap[cat] || 0) + val;
    });

    const categoryTotals = Object.entries(categoryTotalsMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    return {
      totalCount,
      totalAmount,
      avgExpense,
      maxExpense,
      topItemName,
      categoryTotals
    };
  }, [filteredRecords]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    sortBy !== 'date-desc' ||
    minAmount !== '' ||
    maxAmount !== '' ||
    monthFilterType !== 'this-month';

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSortBy('date-desc');
    setMinAmount('');
    setMaxAmount('');
    setMonthFilterType('this-month');
    setCurrentSelectedMonth(new Date());
    notify.info('Filters reset to default');
  };

  // Export to CSV
  const exportToCSV = () => {
    if (filteredRecords.length === 0) {
      notify.error('No expense records to export');
      return;
    }

    const headers = ['Date', 'Item / Description', 'Amount (LKR)'];
    const rows = filteredRecords.map(r => {
      const d = r.timestamp ? parseTimestamp(r.timestamp) : (r.expenseDate ? new Date(r.expenseDate) : new Date());
      return [
        `"${format(d, 'yyyy-MM-dd HH:mm')}"`,
        `"${(r.itemName || '').replace(/"/g, '""')}"`,
        Number(r.amount || 0).toFixed(2)
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Expenses_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify.success('Expenses exported as CSV');
  };

  return (
    <div className="w-full h-full bg-[#0B0F17] text-[#F8FAFC] flex flex-col gap-3.5 min-h-0">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
            Shop Expenses
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Record, categorize, and track operational expenses and period spending
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddFormOpen((prev) => !prev)}
            className="px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {isAddFormOpen ? <X className="w-3.5 h-3.5 stroke-[2.5]" /> : <Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
            <span>{isAddFormOpen ? 'Close Form' : 'Add Expense'}</span>
          </button>

          <button
            type="button"
            onClick={exportToCSV}
            className="px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleResetFilters}
            className={`px-3.5 py-2 rounded-lg border font-medium text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0 ${
              hasActiveFilters
                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                : 'bg-[#1A2234] hover:bg-[#232D44] border-[#2A354D] text-[#F8FAFC]'
            }`}
            title="Reset all filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filter</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 shrink-0">
        <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Total Spent</span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-rose-400 font-mono mt-1.5 truncate">
            -Rs. {periodSummary.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-[#64748B] mt-1 truncate" title={periodLabel}>
            {periodLabel}
          </span>
        </div>

        <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Expense Entries</span>
            <Receipt className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#F8FAFC] font-mono mt-1.5">
            {periodSummary.totalCount}
          </div>
          <span className="text-[11px] text-[#64748B] mt-1">
            {records.length} total all-time records
          </span>
        </div>

        <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Average Expense</span>
            <TrendingUp className="w-4 h-4 text-[#60A5FA]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#F8FAFC] font-mono mt-1.5 truncate">
            Rs. {periodSummary.avgExpense.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-[#64748B] mt-1">
            Per recorded transaction
          </span>
        </div>

        <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Top Category / Peak</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#F8FAFC] font-mono mt-1.5 truncate">
            {periodSummary.categoryTotals.length > 0
              ? `Rs. ${periodSummary.categoryTotals[0].total.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
              : 'Rs. 0'}
          </div>
          <span className="text-[11px] text-[#64748B] mt-1 truncate">
            {periodSummary.categoryTotals.length > 0
              ? `${periodSummary.categoryTotals[0].category} • Peak: Rs. ${periodSummary.maxExpense.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
              : 'No expenses in period'}
          </span>
        </div>
      </div>

      {/* Inline Add Expense Card */}
      {isAddFormOpen && (
        <div className="relative z-20 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] shrink-0">
          <div className="bg-[#0F1521] border-b border-[#1E293B] rounded-t-[12px] px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#3B82F6]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                Record New Shop Expense
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsAddFormOpen(false)}
              className="p-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer"
              title="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-2.5 items-end">
              <div className="flex-1 w-full space-y-1">
                <label className="text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                  Item / Expense Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. A4 Paper Box, Printer Ink, Tea & Refreshments..."
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-1.5 rounded-lg focus:outline-none transition-colors duration-150"
                />
              </div>

              <div className="w-full md:w-44 space-y-1">
                <label className="text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                  Amount (Rs) *
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] font-mono font-semibold text-xs px-3 py-1.5 rounded-lg focus:outline-none text-right transition-colors duration-150"
                />
              </div>

              <div className="w-full md:w-44 space-y-1">
                <label className="text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                  Expense Date
                </label>
                <SingleDateCalendarPicker
                  value={expenseDate}
                  onChange={setExpenseDate}
                  variant="obsidian"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full md:w-auto px-4 py-1.5 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0 h-[30px]"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isSubmitting ? 'Saving...' : 'Save Expense'}</span>
              </button>
            </form>

            {/* Quick Fill Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap pt-2.5 border-t border-[#1F2A3F]">
              <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider mr-1">
                Quick Fill:
              </span>
              {QUICK_EXPENSE_ITEMS.map((q) => (
                <button
                  key={q.name}
                  type="button"
                  onClick={() => setItemName(q.name)}
                  className="px-2.5 py-1 rounded-md bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[11px] font-medium text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  + {q.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filters & Period Control Bar */}
      <div className="relative z-30 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-2.5 space-y-2.5 shrink-0">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2">
          {/* Period Calendar Dropdown */}
          <PeriodCalendarDropdown
            monthFilterType={monthFilterType}
            onSelectPreset={handleMonthTypeChange}
            currentSelectedMonth={currentSelectedMonth}
            onSelectMonth={(m) => {
              setCurrentSelectedMonth(m);
              setMonthFilterType('custom-month');
            }}
            selectedDate={selectedDate}
            onSelectSingleDay={(day) => {
              setSelectedDate(day);
              setCurrentSelectedMonth(day);
              setMonthFilterType('custom-day');
            }}
            customRange={customRange}
            onSelectRange={(start, end) => {
              setCustomRange({ start, end });
              setCurrentSelectedMonth(start);
              setMonthFilterType('custom-range');
            }}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            triggerLabel={triggerLabel}
            markedDateKeys={markedDateKeys}
            variant="obsidian"
          />

          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search expenses (e.g. Paper, Ink, Bills)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-8 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort By Select */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
            >
              <option value="date-desc">Time (Newest First)</option>
              <option value="date-asc">Time (Oldest First)</option>
              <option value="amount-desc">Amount (Highest First)</option>
              <option value="amount-asc">Amount (Lowest First)</option>
              <option value="name-asc">Description (A-Z)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Min / Max Amount Range */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder="Min Rs"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="w-24 bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none font-mono"
            />
            <span className="text-[#64748B] text-xs">–</span>
            <input
              type="number"
              placeholder="Max Rs"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              className="w-24 bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none font-mono"
            />
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={fetchRecords}
            disabled={loading}
            className="p-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] transition-colors duration-150 cursor-pointer shrink-0"
            title="Refresh expense records"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#3B82F6]' : ''}`} />
          </button>
        </div>

        {/* Common Expense Quick Filters & Category Totals */}
        <div className="pt-2 border-t border-[#1F2A3F] flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider mr-0.5">
              Quick Filter:
            </span>
            {QUICK_EXPENSE_ITEMS.map((q) => {
              const isActive = searchQuery.toLowerCase().trim() === q.name.toLowerCase();
              return (
                <button
                  key={q.name}
                  type="button"
                  onClick={() => setSearchQuery(isActive ? '' : q.name)}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                      : 'bg-[#1A2234] hover:bg-[#232D44] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {q.name}
                </button>
              );
            })}
          </div>

          {periodSummary.categoryTotals.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider inline-flex items-center gap-1">
                <Tag className="w-3 h-3" />
                <span>By Category:</span>
              </span>
              {periodSummary.categoryTotals.slice(0, 4).map((ct) => (
                <button
                  key={ct.category}
                  type="button"
                  onClick={() => setSearchQuery(searchQuery.toLowerCase().trim() === ct.category.toLowerCase() ? '' : ct.category)}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-mono transition-colors cursor-pointer ${
                    searchQuery.toLowerCase().trim() === ct.category.toLowerCase()
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                      : 'bg-[#0F1521] border-[#1E293B] text-[#CBD5E1] hover:border-[#2A354D]'
                  }`}
                  title={`Filter by ${ct.category}`}
                >
                  <span className="font-sans text-[#94A3B8]">{ct.category}:</span>{' '}
                  <span className="text-[#F8FAFC] font-semibold">Rs.{ct.total.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Expense Records Table Container */}
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden flex-1 min-h-[280px] flex flex-col">
        <div className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#0F1521] border-b border-[#1E293B]">
              <tr className="text-[#64748B] text-[10px] uppercase font-semibold tracking-wider">
                <th className="px-4 py-3 whitespace-nowrap w-48">DATE &amp; TIME</th>
                <th className="px-4 py-3">EXPENSE DESCRIPTION</th>
                <th className="px-4 py-3 whitespace-nowrap w-36">CATEGORY</th>
                <th className="px-4 py-3 text-right whitespace-nowrap w-44">AMOUNT (LKR)</th>
                {isAdmin && <th className="px-4 py-3 text-center whitespace-nowrap w-24">ACTIONS</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A3F] text-xs">
              {loading && filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="px-6 py-14 text-center text-[#94A3B8]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[#3B82F6]" />
                      <span className="text-xs font-medium">Loading expense records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Wallet className="w-8 h-8 stroke-[1.5] text-[#64748B]" />
                      <span className="text-sm font-semibold text-[#CBD5E1]">No expense records found</span>
                      <p className="text-xs text-[#64748B]">
                        Try adjusting your date range, amount filter, or search query.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-1 px-3 py-1.5 bg-[#1A2234] hover:bg-[#232D44] text-[#F8FAFC] rounded-lg text-xs font-medium border border-[#2A354D] transition-colors cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => {
                  const d = record.timestamp
                    ? parseTimestamp(record.timestamp)
                    : (record.expenseDate ? new Date(record.expenseDate) : new Date());
                  const categoryLabel = getExpenseCategory(record);

                  return (
                    <tr
                      key={record.id}
                      className="hover:bg-[#1A2234]/50 transition-colors duration-150"
                    >
                      {/* Date Column */}
                      <td className="px-4 py-2.5 whitespace-nowrap align-middle">
                        <div className="font-semibold text-[#F8FAFC] text-xs">
                          {format(d, 'dd MMM yyyy')}
                        </div>
                        <div className="text-[11px] text-[#64748B] font-mono flex items-center gap-1 mt-0.5">
                          <Clock className="w-2.5 h-2.5 text-[#64748B]" />
                          <span>{format(d, 'HH:mm')} • {formatDistanceToNow(d, { addSuffix: true })}</span>
                        </div>
                      </td>

                      {/* Expense Name Column */}
                      <td className="px-4 py-2.5 align-middle">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-rose-400 shrink-0">
                            <DollarSign className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-semibold text-[#F8FAFC] text-xs">
                            {record.itemName}
                          </span>
                        </div>
                      </td>

                      {/* Category Column */}
                      <td className="px-4 py-2.5 whitespace-nowrap align-middle">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#2A354D] bg-[#1A2234] text-[11px] font-medium text-[#CBD5E1]">
                          {categoryLabel}
                        </span>
                      </td>

                      {/* Amount Column */}
                      <td className="px-4 py-2.5 text-right whitespace-nowrap align-middle font-mono font-semibold text-rose-400 text-xs">
                        -Rs. {Number(record.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Actions Column */}
                      {isAdmin && (
                        <td className="px-4 py-2.5 text-center whitespace-nowrap align-middle">
                          <button
                            type="button"
                            onClick={() => handleDelete(record.id)}
                            className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-rose-500/15 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/40 transition-colors duration-150 cursor-pointer"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer: Summary Status */}
        <div className="px-4 py-2.5 bg-[#0F1521] border-t border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#94A3B8] shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span>
              Active Period: <strong className="text-[#F8FAFC] font-semibold">{periodLabel}</strong>
            </span>
          </div>
          <div className="font-mono text-[#94A3B8]">
            Showing {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'} • Total:{' '}
            <strong className="text-rose-400 font-semibold">
              -Rs. {periodSummary.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </div>
        </div>
      </div>

      {/* Delete Expense Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteRecordId}
        onClose={() => setDeleteRecordId(null)}
        onConfirm={confirmDelete}
        title="Delete Expense Record?"
        message="Are you sure you want to delete this expense record? This action cannot be undone."
      />
    </div>
  );
}
