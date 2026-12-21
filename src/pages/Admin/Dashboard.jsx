import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BarChart, Bar, Line, LineChart, ComposedChart, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Label, CartesianGrid } from 'recharts';
import { expenseService, inquiryService, customerService, settingsService } from '../../services/supabaseService';
import { visitTracker } from '../../services/visitTracker';
import { PublicVisitsBentoWidget, DailyNewCustomersWidget, BestDayOfWeekWidget, BarCustomTooltip, CustomTooltip } from './DashboardComponents';
import { formatDistanceToNow } from 'date-fns';
import { parseTimestamp, getSaleGrossIncome, getSaleDirectCost } from '../../utils/helpers';
import {
  RefreshCw, PieChart as PieChartIcon, ChevronDown, ChevronRight,
  Zap, AlertTriangle, MessageSquare, Wallet, TrendingUp, Clock, Users, Layers
} from 'lucide-react';

const SECTION_TONES = {
  purple: {
    bar: 'from-[#A855F7] to-[#6366F1]',
    iconBox: 'bg-[#A855F7]/15 border-[#A855F7]/30 text-[#C084FC]',
    badge: 'bg-[#A855F7]/15 border-[#A855F7]/30 text-[#C084FC]'
  },
  cyan: {
    bar: 'from-[#22D3EE] to-[#3B82F6]',
    iconBox: 'bg-[#22D3EE]/15 border-[#22D3EE]/30 text-[#22D3EE]',
    badge: 'bg-[#22D3EE]/15 border-[#22D3EE]/30 text-[#22D3EE]'
  },
  pink: {
    bar: 'from-[#EC4899] to-[#A855F7]',
    iconBox: 'bg-[#EC4899]/15 border-[#EC4899]/30 text-[#F472B6]',
    badge: 'bg-[#EC4899]/15 border-[#EC4899]/30 text-[#F472B6]'
  },
  emerald: {
    bar: 'from-[#22F3D1] to-[#0EA5E9]',
    iconBox: 'bg-[#22F3D1]/15 border-[#22F3D1]/30 text-[#22F3D1]',
    badge: 'bg-[#22F3D1]/15 border-[#22F3D1]/30 text-[#22F3D1]'
  }
};

function SectionHeader({ icon: Icon, title, subtitle, categoryLabel, widgetCount, tone = 'cyan' }) {
  const styles = SECTION_TONES[tone] || SECTION_TONES.cyan;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#1E2642]">
      <div className="flex items-center gap-3 min-w-0">
        <span className={`w-1 h-8 rounded-full bg-gradient-to-b ${styles.bar} shrink-0`} />
        <span className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${styles.iconBox}`}>
          <Icon className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-[#F8FAFC] tracking-tight truncate">{title}</h2>
          <p className="text-[11px] text-[#94A3B8] truncate">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 pl-4 sm:pl-0 shrink-0">
        <span className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${styles.badge}`}>
          {categoryLabel}
        </span>
        {widgetCount && (
          <span className="text-[10px] font-mono text-[#64748B] bg-[#14192E] border border-[#1E2642] px-2 py-0.5 rounded-full">
            {widgetCount}
          </span>
        )}
      </div>
    </div>
  );
}

const COLORS_EXTENDED = [
  '#22F3D1', '#0EA5E9', '#2563EB', '#1E607A', '#A855F7', '#EC4899', '#38BDF8', '#22C55E', '#F59E0B', '#F43F5E',
  '#475569', '#84CC16', '#F97316', '#EAB308', '#6366F1', '#06B6D4'
];

const safeSetStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn(`Storage write failed for ${key}:`, e);
  }
};

export default function Dashboard({ 
  salesHistory, 
  setActiveTab, 
  posCategories = [], 
  totalPendingDues = 0, 
  fetchSales, 
  fetchCustomerDues, 
  customerDuesList = [], 
  inquiries = [],
  customersList: propCustomersList = [],
  fetchCustomersList
}) {
  const [expenses, setExpenses] = useState(() => {
    try {
      const savedExpenses = localStorage.getItem('dashboardExpenses');
      return savedExpenses ? JSON.parse(savedExpenses) : [];
    } catch {
      return [];
    }
  });
  const [refreshedInquiries, setRefreshedInquiries] = useState(null);
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('dashboardExpenses');
    } catch {
      return true;
    }
  });
  const [lastRefreshed, setLastRefreshed] = useState(() => localStorage.getItem('dashboardLastRefreshed') || null);
  const [expandedCats, setExpandedCats] = useState({});
  const [summaryTimeFilter, setSummaryTimeFilter] = useState('this_month');
  const [publicVisits, setPublicVisits] = useState([]);
  const [internalCustomers, setInternalCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem('customersList');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [bestDayMetric, setBestDayMetric] = useState('sales'); // 'sales' | 'avg' | 'bills'
  const [widgetCategoryFilter, setWidgetCategoryFilter] = useState('all'); // 'all' | 'financials' | 'timing' | 'customers' | 'catalog'

  const activeCustomersList = (propCustomersList && propCustomersList.length > 0)
    ? propCustomersList
    : internalCustomers;

  const toggleCat = (catName) => {
    setExpandedCats(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  const activeInquiries = useMemo(
    () => refreshedInquiries ?? inquiries ?? [],
    [refreshedInquiries, inquiries]
  );
  const initialSyncPropsRef = useRef({
    fetchSales,
    hasSales: Boolean(salesHistory && salesHistory.length > 0)
  });

  useEffect(() => {
    // Lightweight initial mount sync (parent Admin already loads sales, dues, customers & inquiries)
    let active = true;
    const { fetchSales: loadSales, hasSales } = initialSyncPropsRef.current;

    const syncDashboardOnly = async () => {
      try {
        const tasks = [expenseService.getExpenses()];
        if (!hasSales && loadSales) {
          tasks.push(loadSales());
        }
        const [expensesData] = await Promise.all(tasks);
        if (!active) return;

        if (expensesData) {
          setExpenses(expensesData);
          safeSetStorage('dashboardExpenses', JSON.stringify(expensesData.slice(0, 250)));
        }
        const now = new Date().toISOString();
        setLastRefreshed(now);
        safeSetStorage('dashboardLastRefreshed', now);
      } catch (err) {
        console.error('Dashboard background sync error:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    syncDashboardOnly();
    return () => { active = false; };
  }, []);

  const handleManualRefresh = async () => {
    setLoading(true);
    try {
      const [expensesData, inqData, visitsHistory] = await Promise.all([
        expenseService.getExpenses(),
        inquiryService.getInquiries().catch(() => null),
        visitTracker.getDailyVisits(365),
        fetchSales ? fetchSales() : Promise.resolve(),
        fetchCustomerDues ? fetchCustomerDues() : Promise.resolve(),
        fetchCustomersList
          ? fetchCustomersList()
          : customerService.getCustomers().then((custsData) => {
              if (custsData) {
                setInternalCustomers(custsData);
                safeSetStorage('customersList', JSON.stringify(custsData.slice(0, 250)));
              }
            }).catch((err) => console.error('Error fetching customers:', err))
      ]);

      if (expensesData) {
        setExpenses(expensesData);
        safeSetStorage('dashboardExpenses', JSON.stringify(expensesData.slice(0, 250)));
      }
      if (inqData) setRefreshedInquiries(inqData);
      if (visitsHistory) setPublicVisits(visitsHistory);

      const now = new Date().toISOString();
      setLastRefreshed(now);
      safeSetStorage('dashboardLastRefreshed', now);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Realtime subscription for public site visits (365-day window to support any month selection)
  useEffect(() => {
    let isMounted = true;

    const refreshVisits = async () => {
      try {
        const data = await visitTracker.getDailyVisits(365);
        if (isMounted && data && data.length > 0) {
          setPublicVisits(data);
        }
      } catch (e) {
        console.error('Error refreshing visits:', e);
      }
    };

    // Initial load
    refreshVisits();

    // 1. Cross-tab immediate sync via BroadcastChannel
    let bc = null;
    try {
      if (typeof window !== 'undefined' && typeof window.BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('desh_visits_sync');
        bc.onmessage = (event) => {
          if (event.data?.type === 'VISIT_RECORDED') {
            refreshVisits();
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel error:', e);
    }

    // 2. Storage event listener (fires when localStorage changes in another tab)
    const handleStorageChange = (e) => {
      if (e.key === 'desh_public_visits_v2') {
        refreshVisits();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // 3. Supabase realtime subscription
    const unsubscribe = settingsService.subscribe('public_site_visits', () => {
      refreshVisits();
    });

    // 4. Lightweight 60-second fallback polling (Realtime + BroadcastChannel handle live updates)
    const interval = setInterval(refreshVisits, 60000);

    return () => {
      isMounted = false;
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorageChange);
      if (unsubscribe) unsubscribe();
      clearInterval(interval);
    };
  }, []);

  // Expense-Based True Net Profit Model:
  // Services carry 0 per-item cost; direct cost only applies to resale items & repairs.
  const getSaleIncome = getSaleGrossIncome;

  // -- MEMOIZED SALES & EXPENSE METRICS --
  const {
    today,
    startOfWeek,
    currentMonth,
    currentYear,
    lastMonthIndex,
    lastMonthYear,
    todaySales,
    weekSales,
    monthSales,
    lastMonthSales,
    monthExpensesList,
    lastMonthExpensesList
  } = useMemo(() => {
    const now = new Date();
    const sow = new Date(now);
    const dow = now.getDay();
    const distToMon = dow === 0 ? 6 : dow - 1;
    sow.setDate(now.getDate() - distToMon);
    sow.setHours(0, 0, 0, 0);

    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const prevMonthIdx = curMonth === 0 ? 11 : curMonth - 1;
    const prevMonthYr = curMonth === 0 ? curYear - 1 : curYear;
    const todayStr = now.toDateString();

    const tSales = [];
    const wSales = [];
    const mSales = [];
    const lmSales = [];

    (salesHistory || []).forEach((s) => {
      if (!s.timestamp) return;
      const d = parseTimestamp(s.timestamp);
      if (d.toDateString() === todayStr) tSales.push(s);
      if (d >= sow && d <= now) wSales.push(s);
      if (d.getMonth() === curMonth && d.getFullYear() === curYear) mSales.push(s);
      if (d.getMonth() === prevMonthIdx && d.getFullYear() === prevMonthYr) lmSales.push(s);
    });

    const mExpenses = [];
    const lmExpenses = [];
    let wExpTotal = 0;

    (expenses || []).forEach((e) => {
      if (!e.timestamp) return;
      const d = parseTimestamp(e.timestamp);
      const amt = Number(e.amount || 0);
      if (d >= sow && d <= now) wExpTotal += amt;
      if (d.getMonth() === curMonth && d.getFullYear() === curYear) mExpenses.push(e);
      if (d.getMonth() === prevMonthIdx && d.getFullYear() === prevMonthYr) lmExpenses.push(e);
    });

    const wSalesTot = wSales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const wIncTot = wSales.reduce((sum, s) => sum + getSaleGrossIncome(s), 0);
    const mSalesTot = mSales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const mIncTot = mSales.reduce((sum, s) => sum + getSaleGrossIncome(s), 0);
    const lmSalesTot = lmSales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const lmIncTot = lmSales.reduce((sum, s) => sum + getSaleGrossIncome(s), 0);

    const mExpTot = mExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const lmExpTot = lmExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    return {
      today: now,
      startOfWeek: sow,
      currentMonth: curMonth,
      currentYear: curYear,
      lastMonthIndex: prevMonthIdx,
      lastMonthYear: prevMonthYr,
      todaySales: tSales,
      weekSales: wSales,
      monthSales: mSales,
      lastMonthSales: lmSales,
      monthExpensesList: mExpenses,
      lastMonthExpensesList: lmExpenses,
      weekSalesTotal: wSalesTot,
      weekIncomeTotal: wIncTot,
      monthSalesTotal: mSalesTot,
      monthIncomeTotal: mIncTot,
      lastMonthSalesTotal: lmSalesTot,
      lastMonthIncomeTotal: lmIncTot,
      monthExpensesTotal: mExpTot,
      lastMonthExpensesTotal: lmExpTot,
      weekExpensesTotal: wExpTotal,
      weekNetProfit: wIncTot - wExpTotal,
      monthNetProfit: mIncTot - mExpTot,
      lastMonthNetProfit: lmIncTot - lmExpTot
    };
  }, [salesHistory, expenses]);

  // -- CUSTOMER BALANCES & DEBTORS COUNT --
  const customerBalancesMap = React.useMemo(() => {
    const balances = {};
    (customerDuesList || []).forEach(due => {
      const name = due.name || 'Unknown';
      if (!balances[name]) {
        balances[name] = { name, balance: 0, oldestPending: null };
      }
      
      const amt = Number(due.amount || 0);
      if (due.type === 'Payment') {
        balances[name].balance -= amt;
      } else if (due.status === 'Pending') {
        balances[name].balance += amt;
        const dDate = parseTimestamp(due.timestamp || due.date);
        if (!balances[name].oldestPending || dDate < balances[name].oldestPending) {
          balances[name].oldestPending = dDate;
        }
      }
    });
    return balances;
  }, [customerDuesList]);

  // People who owe money (balance > 0)
  const uniqueDebtorsCount = useMemo(
    () => Object.values(customerBalancesMap).filter(c => c.balance > 0.01).length,
    [customerBalancesMap]
  );

  const selectedCustomMonth = useMemo(() => {
    if (!summaryTimeFilter.startsWith('month:')) return null;
    const [yrStr, moStr] = summaryTimeFilter.replace('month:', '').split('-');
    const year = Number(yrStr);
    const monthIndex = Number(moStr) - 1;
    if (!year || Number.isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) return null;
    const d = new Date(year, monthIndex, 1);
    return {
      year,
      monthIndex,
      label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      daysCount: new Date(year, monthIndex + 1, 0).getDate()
    };
  }, [summaryTimeFilter]);

  const monthSelectOptions = useMemo(() => {
    const opts = [];
    for (let m = 0; m <= currentMonth; m++) {
      const d = new Date(currentYear, m, 1);
      const val = `month:${currentYear}-${String(m + 1).padStart(2, '0')}`;
      opts.push({
        value: val,
        label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      });
    }
    return opts.reverse();
  }, [currentYear, currentMonth]);

  // -- DYNAMIC SUMMARY PERFORMANCE TILES (WITH TIMEFRAME + MONTH FILTER) --
  const filteredSummarySales = React.useMemo(() => {
    if (selectedCustomMonth) {
      return (salesHistory || []).filter((s) => {
        if (!s.timestamp) return false;
        const d = parseTimestamp(s.timestamp);
        return d.getMonth() === selectedCustomMonth.monthIndex && d.getFullYear() === selectedCustomMonth.year;
      });
    }
    if (summaryTimeFilter === 'today') return todaySales;
    if (summaryTimeFilter === 'this_week') return weekSales;
    if (summaryTimeFilter === 'this_month') return monthSales;
    if (summaryTimeFilter === 'prev_month') return lastMonthSales;
    return todaySales;
  }, [summaryTimeFilter, selectedCustomMonth, salesHistory, todaySales, weekSales, monthSales, lastMonthSales]);

  const filteredSummaryExpenses = React.useMemo(() => {
    if (selectedCustomMonth) {
      return (expenses || []).filter((e) => {
        if (!e.timestamp) return false;
        const d = parseTimestamp(e.timestamp);
        return d.getMonth() === selectedCustomMonth.monthIndex && d.getFullYear() === selectedCustomMonth.year;
      });
    }
    if (summaryTimeFilter === 'today') {
      return expenses.filter(e => e.timestamp && parseTimestamp(e.timestamp).toDateString() === today.toDateString());
    }
    if (summaryTimeFilter === 'this_week') {
      return expenses.filter(e => {
        if (!e.timestamp) return false;
        const d = parseTimestamp(e.timestamp);
        return d >= startOfWeek && d <= today;
      });
    }
    if (summaryTimeFilter === 'this_month') return monthExpensesList;
    if (summaryTimeFilter === 'prev_month') return lastMonthExpensesList;
    return [];
  }, [summaryTimeFilter, selectedCustomMonth, expenses, today, startOfWeek, monthExpensesList, lastMonthExpensesList]);

  const { previousComparisonSales, comparisonLabels } = useMemo(() => {
    if (selectedCustomMonth) {
      const pMonthIdx = selectedCustomMonth.monthIndex === 0 ? 11 : selectedCustomMonth.monthIndex - 1;
      const pYear = selectedCustomMonth.monthIndex === 0 ? selectedCustomMonth.year - 1 : selectedCustomMonth.year;
      const prevLabel = new Date(pYear, pMonthIdx, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const prevList = (salesHistory || []).filter((s) => {
        if (!s.timestamp) return false;
        const d = parseTimestamp(s.timestamp);
        return d.getMonth() === pMonthIdx && d.getFullYear() === pYear;
      });
      return {
        previousComparisonSales: prevList,
        comparisonLabels: { current: selectedCustomMonth.label, previous: prevLabel }
      };
    }

    if (summaryTimeFilter === 'today') {
      const yest = new Date(today);
      yest.setDate(yest.getDate() - 1);
      const yestStr = yest.toDateString();
      return {
        previousComparisonSales: (salesHistory || []).filter(
          (s) => s.timestamp && parseTimestamp(s.timestamp).toDateString() === yestStr
        ),
        comparisonLabels: { current: 'Today', previous: 'Yesterday' }
      };
    }

    if (summaryTimeFilter === 'this_week') {
      const prevWeekStart = new Date(startOfWeek);
      prevWeekStart.setDate(prevWeekStart.getDate() - 7);
      const prevWeekEnd = new Date(startOfWeek);
      prevWeekEnd.setMilliseconds(-1);
      return {
        previousComparisonSales: (salesHistory || []).filter((s) => {
          if (!s.timestamp) return false;
          const d = parseTimestamp(s.timestamp);
          return d >= prevWeekStart && d <= prevWeekEnd;
        }),
        comparisonLabels: { current: 'This Week', previous: 'Last Week' }
      };
    }

    if (summaryTimeFilter === 'prev_month') {
      const twoAgoIdx = lastMonthIndex === 0 ? 11 : lastMonthIndex - 1;
      const twoAgoYr = lastMonthIndex === 0 ? lastMonthYear - 1 : lastMonthYear;
      const prevLabel = new Date(lastMonthYear, lastMonthIndex, 1).toLocaleDateString('en-US', { month: 'short' });
      const twoAgoLabel = new Date(twoAgoYr, twoAgoIdx, 1).toLocaleDateString('en-US', { month: 'short' });
      return {
        previousComparisonSales: (salesHistory || []).filter((s) => {
          if (!s.timestamp) return false;
          const d = parseTimestamp(s.timestamp);
          return d.getMonth() === twoAgoIdx && d.getFullYear() === twoAgoYr;
        }),
        comparisonLabels: { current: prevLabel, previous: twoAgoLabel }
      };
    }

    return {
      previousComparisonSales: lastMonthSales,
      comparisonLabels: { current: 'This Month', previous: 'Last Month' }
    };
  }, [selectedCustomMonth, summaryTimeFilter, salesHistory, today, startOfWeek, lastMonthIndex, lastMonthYear, lastMonthSales]);

  const summarySalesTotal = filteredSummarySales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
  const summaryBillCount = filteredSummarySales.length;

  // Dynamic targets requested by user: Daily: 1000, This Week: 5000, This Month: 20000, Previous Month: 20000
  const summarySalesTarget = summaryTimeFilter === 'today'
    ? 1000
    : summaryTimeFilter === 'this_week'
      ? 5000
      : summaryTimeFilter === 'this_month'
        ? 20000
        : 20000;

  const rawSalesProgressPercent = summarySalesTarget > 0 
    ? Math.round((summarySalesTotal / summarySalesTarget) * 100)
    : 0;

  const salesProgressPercent = Math.min(100, rawSalesProgressPercent);
  const isTargetExceeded = summarySalesTotal >= summarySalesTarget && summarySalesTarget > 0;
  const targetSurplus = Math.max(0, summarySalesTotal - summarySalesTarget);

  // Inquiries metrics
  const unreadInquiriesCount = React.useMemo(() => {
    return activeInquiries.filter(i => i.status === 'new').length;
  }, [activeInquiries]);

  const todayNewInquiriesCount = React.useMemo(() => {
    const todayStr = new Date().toDateString();
    return activeInquiries.filter(i => {
      const itemDate = i.createdAt ? new Date(i.createdAt) : null;
      return itemDate && itemDate.toDateString() === todayStr;
    }).length;
  }, [activeInquiries]);

  const summaryDuesTotal = totalPendingDues || 0;
  const summaryDuesCustomerCount = uniqueDebtorsCount;

  const summaryExpensesTotal = filteredSummaryExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const summaryExpensesCount = filteredSummaryExpenses.length;

  const summaryGrossIncomeTotal = filteredSummarySales.reduce((sum, s) => sum + getSaleIncome(s), 0);
  const summaryDirectCostTotal = filteredSummarySales.reduce((sum, s) => sum + getSaleDirectCost(s), 0);
  const summaryIncomeTotal = summaryGrossIncomeTotal - summaryExpensesTotal;
  const summaryProfitMargin = summarySalesTotal > 0 ? Math.round((summaryIncomeTotal / summarySalesTotal) * 100) : 0;

  const summaryFilterOptions = [
    { key: 'today', label: 'Today', targetLabel: 'Target: Rs 1,000' },
    { key: 'this_week', label: 'This Week', targetLabel: 'Target: Rs 5,000' },
    { key: 'this_month', label: 'This Month', targetLabel: 'Target: Rs 20,000' },
    { key: 'prev_month', label: 'Previous Month', targetLabel: 'Target: Rs 20,000' }
  ];
  const activeFilterObj = selectedCustomMonth
    ? { key: summaryTimeFilter, label: selectedCustomMonth.label, targetLabel: 'Target: Rs 20,000' }
    : (summaryFilterOptions.find(f => f.key === summaryTimeFilter) || summaryFilterOptions[2]);

  // -- FAST MOVING ITEMS (Driven by global timeframe filter) --
  const { fastMovingItems, totalFastMovingQty } = useMemo(() => {
    const itemCounts = {};
    filteredSummarySales.forEach(sale => {
      if (!sale.isRepair) {
        (sale.cartItems || []).forEach(item => {
          itemCounts[item.name] = (itemCounts[item.name] || 0) + Number(item.qty || 1);
        });
      }
    });
    const list = Object.keys(itemCounts)
      .map(name => ({ name, qty: itemCounts[name] }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
    const total = list.reduce((sum, item) => sum + item.qty, 0);
    return { fastMovingItems: list, totalFastMovingQty: total };
  }, [filteredSummarySales]);

  // -- CHART: Sales vs Expenses (Driven by global timeframe filter) --
  const {
    salesIncomeChartData,
    totalBillsInPeriod,
    avgBillsPerDay,
    peakBillsDay
  } = useMemo(() => {
    if (summaryTimeFilter === 'today') {
      const hourLabels = [
        { key: 8, date: '8 AM', fullDate: 'Today 8:00–10:00 AM' },
        { key: 10, date: '10 AM', fullDate: 'Today 10:00–12:00 PM' },
        { key: 12, date: '12 PM', fullDate: 'Today 12:00–2:00 PM' },
        { key: 14, date: '2 PM', fullDate: 'Today 2:00–4:00 PM' },
        { key: 16, date: '4 PM', fullDate: 'Today 4:00–6:00 PM' },
        { key: 18, date: '6 PM', fullDate: 'Today 6:00–8:00 PM' },
        { key: 20, date: '8 PM', fullDate: 'Today 8:00–10:00 PM' },
        { key: 22, date: '10 PM', fullDate: 'Today After 10:00 PM' }
      ];
      const slotMap = {};
      hourLabels.forEach((h) => {
        slotMap[h.key] = { ...h, sales: 0, income: 0, expenses: 0, billCount: 0, isToday: true };
      });
      const getSlotKey = (hour) => {
        if (hour < 10) return 8;
        if (hour < 12) return 10;
        if (hour < 14) return 12;
        if (hour < 16) return 14;
        if (hour < 18) return 16;
        if (hour < 20) return 18;
        if (hour < 22) return 20;
        return 22;
      };
      filteredSummarySales.forEach((sale) => {
        if (!sale.timestamp) return;
        const d = parseTimestamp(sale.timestamp);
        const k = getSlotKey(d.getHours());
        slotMap[k].sales += Number(sale.amount || 0);
        slotMap[k].income += getSaleGrossIncome(sale);
        slotMap[k].billCount += 1;
      });
      filteredSummaryExpenses.forEach((expense) => {
        if (!expense.timestamp) return;
        const d = parseTimestamp(expense.timestamp);
        const k = getSlotKey(d.getHours());
        slotMap[k].expenses += Number(expense.amount || 0);
      });
      const data = hourLabels.map((h) => {
        const slot = slotMap[h.key];
        return {
          ...slot,
          income: slot.income - slot.expenses
        };
      });
      const billsTotal = data.reduce((sum, d) => sum + d.billCount, 0);
      return {
        salesIncomeChartData: data,
        totalBillsInPeriod: billsTotal,
        avgBillsPerDay: String(billsTotal),
        peakBillsDay: { billCount: billsTotal, date: 'Today' }
      };
    }

    const currentDay = today.getDate();

    const thisWeekDays = [];
    const tempDate = new Date(startOfWeek);
    while (tempDate <= today) {
      thisWeekDays.push(tempDate.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }));
      tempDate.setDate(tempDate.getDate() + 1);
    }

    const thisMonthDays = [...Array(currentDay)].map((_, i) => {
      const d = new Date(currentYear, currentMonth, i + 1);
      return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    });

    const lastMonthDaysCount = new Date(lastMonthYear, lastMonthIndex + 1, 0).getDate();
    const lastMonthDaysArray = [...Array(lastMonthDaysCount)].map((_, i) => {
      const d = new Date(lastMonthYear, lastMonthIndex, i + 1);
      return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    });

    let chartDays = thisMonthDays;
    if (selectedCustomMonth) {
      const isCurCustom =
        selectedCustomMonth.year === currentYear && selectedCustomMonth.monthIndex === currentMonth;
      const customDaysLimit = isCurCustom ? currentDay : selectedCustomMonth.daysCount;
      chartDays = [...Array(customDaysLimit)].map((_, i) => {
        const d = new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex, i + 1);
        return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
      });
    } else if (summaryTimeFilter === 'this_week') {
      chartDays = thisWeekDays;
    } else if (summaryTimeFilter === 'prev_month') {
      chartDays = lastMonthDaysArray;
    }

    const salesIncomeMap = {};
    chartDays.forEach(d => { salesIncomeMap[d] = { sales: 0, income: 0, expenses: 0, billCount: 0 }; });

    filteredSummarySales.forEach(sale => {
      if (sale.timestamp) {
        const d = parseTimestamp(sale.timestamp);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        if (salesIncomeMap[dateStr] !== undefined) {
          salesIncomeMap[dateStr].sales += Number(sale.amount || 0);
          salesIncomeMap[dateStr].income += getSaleGrossIncome(sale);
          salesIncomeMap[dateStr].billCount += 1;
        }
      }
    });

    filteredSummaryExpenses.forEach(expense => {
      if (expense.timestamp) {
        const d = parseTimestamp(expense.timestamp);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        if (salesIncomeMap[dateStr] !== undefined) {
          salesIncomeMap[dateStr].expenses += Number(expense.amount || 0);
        }
      }
    });

    const todayDateStr = today.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    const data = chartDays.map(date => ({
      date: date.split(' ')[1],
      fullDate: date,
      sales: salesIncomeMap[date].sales,
      income: salesIncomeMap[date].income - salesIncomeMap[date].expenses,
      expenses: salesIncomeMap[date].expenses,
      billCount: salesIncomeMap[date].billCount,
      isToday: date === todayDateStr
    }));

    const billsTotal = data.reduce((sum, d) => sum + d.billCount, 0);
    const avgBills = chartDays.length > 0 ? (billsTotal / chartDays.length).toFixed(1) : '0';
    const peakBills = data.reduce((max, d) => d.billCount > max.billCount ? d : max, { billCount: 0, date: '-' });

    return {
      salesIncomeChartData: data,
      totalBillsInPeriod: billsTotal,
      avgBillsPerDay: avgBills,
      peakBillsDay: peakBills
    };
  }, [summaryTimeFilter, selectedCustomMonth, today, startOfWeek, currentYear, currentMonth, lastMonthYear, lastMonthIndex, filteredSummarySales, filteredSummaryExpenses]);

  const activeRevSales = summarySalesTotal;
  const activeRevExp = summaryExpensesTotal;
  const activeRevProfit = summaryIncomeTotal;
  const activeRevMargin = summaryProfitMargin;

  // -- CHART: Period Revenue & Orders by Hour (Peak Hours Heatmap) --
  const { monthHoursData, peakHourData, maxHourRevenue } = useMemo(() => {
    const monthHoursMap = {};
    for (let i = 8; i <= 20; i += 2) {
      const period = i >= 12 ? 'PM' : 'AM';
      const hour = i > 12 ? i - 12 : i;
      monthHoursMap[`${hour}:00 ${period}`] = { time: `${hour}:00 ${period}`, revenue: 0, orders: 0 };
    }
    monthHoursMap['Later'] = { time: 'Later', revenue: 0, orders: 0 };

    filteredSummarySales.forEach(sale => {
      if (sale.timestamp) {
        const d = parseTimestamp(sale.timestamp);
        const h = d.getHours();
        let timeKey = 'Later';
        if (h >= 8 && h < 10) timeKey = '8:00 AM';
        else if (h >= 10 && h < 12) timeKey = '10:00 AM';
        else if (h >= 12 && h < 14) timeKey = '12:00 PM';
        else if (h >= 14 && h < 16) timeKey = '2:00 PM';
        else if (h >= 16 && h < 18) timeKey = '4:00 PM';
        else if (h >= 18 && h < 20) timeKey = '6:00 PM';
        else if (h >= 20 && h < 22) timeKey = '8:00 PM';

        if (monthHoursMap[timeKey]) {
          monthHoursMap[timeKey].revenue += Number(sale.amount || 0);
          monthHoursMap[timeKey].orders += 1;
        }
      }
    });

    const list = Object.values(monthHoursMap).filter(d => d.time !== 'Later' || d.revenue > 0);
    const peak = list.length > 0 ? list.reduce((prev, curr) => curr.revenue > prev.revenue ? curr : prev, list[0]) : null;
    const maxRev = list.reduce((max, h) => Math.max(max, h.revenue), 1);
    return { monthHoursData: list, peakHourData: peak, maxHourRevenue: maxRev };
  }, [filteredSummarySales]);

  // -- Category Mapping & Comparison (Memoized) --
  const { categoryComparisonData, uniqueServices, donutChartData, donutTotal } = useMemo(() => {
    const itemToCategory = {};
    posCategories.forEach(cat => {
      (cat.items || []).forEach(item => {
        itemToCategory[item.name] = cat.category;
      });
    });

    const comparisonMap = {};
    const allServicesSet = new Set();

    const addSaleToComparisonBucket = (sale, bucketKey) => {
      if (sale.isRepair) {
        if (!comparisonMap['PC Repairs']) comparisonMap['PC Repairs'] = { thisMonth: 0, lastMonth: 0, itemsMap: {} };
        const repairIncome = Math.max(0, Number(sale.amount || 0) - Number(sale.cost || 0));
        const itemName = sale.device || 'Other Repair';
        allServicesSet.add(itemName);
        if (!comparisonMap['PC Repairs'].itemsMap[itemName]) {
          comparisonMap['PC Repairs'].itemsMap[itemName] = { thisMonth: 0, lastMonth: 0 };
        }
        comparisonMap['PC Repairs'][bucketKey] += repairIncome;
        comparisonMap['PC Repairs'].itemsMap[itemName][bucketKey] += repairIncome;
      } else {
        (sale.cartItems || []).forEach(item => {
          const catName = itemToCategory[item.name] || 'Other';
          if (!comparisonMap[catName]) comparisonMap[catName] = { thisMonth: 0, lastMonth: 0, itemsMap: {} };
          const itemDirectCost = item.itemType === 'resale' ? Number(item.cost || 0) : 0;
          const itemIncome = (Number(item.price || 0) - itemDirectCost) * Number(item.qty || 1);
          const itemName = item.name;
          allServicesSet.add(itemName);
          if (!comparisonMap[catName].itemsMap[itemName]) {
            comparisonMap[catName].itemsMap[itemName] = { thisMonth: 0, lastMonth: 0 };
          }
          comparisonMap[catName][bucketKey] += itemIncome;
          comparisonMap[catName].itemsMap[itemName][bucketKey] += itemIncome;
        });
      }
    };

    filteredSummarySales.forEach(sale => addSaleToComparisonBucket(sale, 'thisMonth'));
    previousComparisonSales.forEach(sale => addSaleToComparisonBucket(sale, 'lastMonth'));

    const catComp = Object.keys(comparisonMap)
      .filter(name => comparisonMap[name].thisMonth > 0 || comparisonMap[name].lastMonth > 0)
      .map(name => {
        const catData = {
          name,
          thisMonth: comparisonMap[name].thisMonth,
          lastMonth: comparisonMap[name].lastMonth,
          itemsList: Object.keys(comparisonMap[name].itemsMap).map(itemName => ({
            name: itemName,
            thisMonth: comparisonMap[name].itemsMap[itemName].thisMonth,
            lastMonth: comparisonMap[name].itemsMap[itemName].lastMonth
          })).sort((a, b) => b.thisMonth - a.thisMonth)
        };

        Object.keys(comparisonMap[name].itemsMap).forEach(itemName => {
          catData[`${itemName}_thisMonth`] = comparisonMap[name].itemsMap[itemName].thisMonth;
          catData[`${itemName}_lastMonth`] = comparisonMap[name].itemsMap[itemName].lastMonth;
        });

        return catData;
      })
      .sort((a, b) => b.thisMonth - a.thisMonth);

    const donutMap = {};
    filteredSummarySales.forEach(sale => {
      if (sale.isRepair) {
        const repairIncome = Math.max(0, Number(sale.amount || 0) - Number(sale.cost || 0));
        if (repairIncome > 0) donutMap['PC Repairs'] = (donutMap['PC Repairs'] || 0) + repairIncome;
      } else {
        (sale.cartItems || []).forEach(item => {
          const catName = itemToCategory[item.name] || 'Other';
          const itemDirectCost = item.itemType === 'resale' ? Number(item.cost || 0) : 0;
          const itemIncome = (Number(item.price || 0) - itemDirectCost) * Number(item.qty || 1);
          if (itemIncome > 0) donutMap[catName] = (donutMap[catName] || 0) + itemIncome;
        });
      }
    });

    const donut = Object.keys(donutMap)
      .filter(name => donutMap[name] > 0)
      .map(name => ({ name, value: donutMap[name] }))
      .sort((a, b) => b.value - a.value);

    const donutTotal = donut.reduce((sum, item) => sum + item.value, 0);

    return {
      categoryComparisonData: catComp,
      uniqueServices: Array.from(allServicesSet),
      donutChartData: donut,
      donutTotal
    };
  }, [filteredSummarySales, previousComparisonSales, posCategories]);

  // -- CHART: Combined Monthly Financials (Memoized) --
  const {
    combinedMonthlyData,
    yearSalesTotal,
    yearBillsTotal,
    yearNetIncomeTotal
  } = useMemo(() => {
    const monthsList = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyDataMap = {};
    monthsList.forEach(m => {
      monthlyDataMap[m] = {
        month: m,
        sales: 0,
        bills: 0,
        repairProfit: 0,
        posIncome: 0,
        netIncome: 0,
        expenses: 0
      };
    });

    salesHistory.forEach(sale => {
      if (sale.timestamp) {
        const d = parseTimestamp(sale.timestamp);
        if (d.getFullYear() === currentYear) {
          const monthStr = monthsList[d.getMonth()];
          const amt = Number(sale.amount || 0);
          monthlyDataMap[monthStr].sales += amt;
          monthlyDataMap[monthStr].bills += 1;

          if (sale.isRepair) {
            const profit = amt - Number(sale.cost || 0);
            if (profit > 0) {
              monthlyDataMap[monthStr].repairProfit += profit;
              monthlyDataMap[monthStr].netIncome += profit;
            }
          } else {
            const posProfit = getSaleGrossIncome(sale);
            if (posProfit > 0) {
              monthlyDataMap[monthStr].posIncome += posProfit;
              monthlyDataMap[monthStr].netIncome += posProfit;
            }
          }
        }
      }
    });

    expenses.forEach(expense => {
      if (expense.timestamp) {
        const d = parseTimestamp(expense.timestamp);
        if (d.getFullYear() === currentYear) {
          const monthStr = monthsList[d.getMonth()];
          const expAmt = Number(expense.amount || 0);
          monthlyDataMap[monthStr].expenses += expAmt;
          monthlyDataMap[monthStr].netIncome -= expAmt;
        }
      }
    });

    const data = monthsList.map(month => monthlyDataMap[month]);
    return {
      combinedMonthlyData: data,
      yearSalesTotal: data.reduce((sum, m) => sum + m.sales, 0),
      yearBillsTotal: data.reduce((sum, m) => sum + m.bills, 0),
      yearNetIncomeTotal: data.reduce((sum, m) => sum + m.netIncome, 0)
    };
  }, [salesHistory, expenses, currentYear]);

  // -- CHART: Best Day of the Week (Driven by global timeframe filter) --
  const bestDayAnalytics = React.useMemo(() => {
    const now = new Date();
    const dayMeta = [
      { day: 'Mon', fullDay: 'Monday' },
      { day: 'Tue', fullDay: 'Tuesday' },
      { day: 'Wed', fullDay: 'Wednesday' },
      { day: 'Thu', fullDay: 'Thursday' },
      { day: 'Fri', fullDay: 'Friday' },
      { day: 'Sat', fullDay: 'Saturday' },
      { day: 'Sun', fullDay: 'Sunday' }
    ];

    let startWindow = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    let endWindow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (selectedCustomMonth) {
      startWindow = new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex, 1, 0, 0, 0, 0);
      const isCurCustom =
        selectedCustomMonth.year === currentYear && selectedCustomMonth.monthIndex === currentMonth;
      endWindow = isCurCustom
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
        : new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex + 1, 0, 23, 59, 59, 999);
    } else if (summaryTimeFilter === 'today') {
      startWindow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    } else if (summaryTimeFilter === 'this_week') {
      startWindow = new Date(startOfWeek);
    } else if (summaryTimeFilter === 'prev_month') {
      startWindow = new Date(lastMonthYear, lastMonthIndex, 1, 0, 0, 0, 0);
      endWindow = new Date(lastMonthYear, lastMonthIndex + 1, 0, 23, 59, 59, 999);
    }

    // Count how many times each weekday appears in the selected window
    const occurrences = [0, 0, 0, 0, 0, 0, 0];
    const cursor = new Date(startWindow);
    while (cursor <= endWindow) {
      const idx = (cursor.getDay() + 6) % 7; // Mon=0 .. Sun=6
      occurrences[idx] += 1;
      cursor.setDate(cursor.getDate() + 1);
    }

    const buckets = dayMeta.map((meta, idx) => ({
      ...meta,
      idx,
      sales: 0,
      bills: 0,
      occurrences: Math.max(1, occurrences[idx])
    }));

    filteredSummarySales.forEach((sale) => {
      if (!sale.timestamp) return;
      const d = parseTimestamp(sale.timestamp);
      const idx = (d.getDay() + 6) % 7;
      buckets[idx].sales += Number(sale.amount || 0);
      buckets[idx].bills += 1;
    });

    const totalWindowSales = buckets.reduce((sum, b) => sum + b.sales, 0);
    const totalWindowBills = buckets.reduce((sum, b) => sum + b.bills, 0);

    const enriched = buckets.map((b) => ({
      ...b,
      avgSales: b.sales / b.occurrences,
      avgBills: b.bills / b.occurrences,
      share: totalWindowSales > 0 ? Math.round((b.sales / totalWindowSales) * 100) : 0
    }));

    const metricKey = bestDayMetric === 'bills' ? 'bills' : bestDayMetric === 'avg' ? 'avgSales' : 'sales';
    const sorted = [...enriched].sort((a, b) => b[metricKey] - a[metricKey]);
    const rankMap = {};
    sorted.forEach((item, pos) => {
      rankMap[item.day] = pos + 1;
    });

    const weekdayData = enriched.map((b) => ({
      ...b,
      rank: rankMap[b.day],
      isBest: rankMap[b.day] === 1 && b[metricKey] > 0
    }));

    const bestDay = sorted[0] && sorted[0][metricKey] > 0 ? { ...sorted[0], rank: 1, isBest: true } : null;
    const quietestDay = sorted.length > 0 ? sorted[sorted.length - 1] : null;
    const avgWeekdaySales = weekdayData.length > 0 ? totalWindowSales / weekdayData.length : 0;

    return {
      weekdayData,
      bestDay,
      quietestDay,
      avgWeekdaySales,
      totalWindowSales,
      totalWindowBills
    };
  }, [filteredSummarySales, summaryTimeFilter, selectedCustomMonth, currentYear, currentMonth, startOfWeek, lastMonthYear, lastMonthIndex, bestDayMetric]);

  // -- TOP 5 CUSTOMERS (Driven by global timeframe filter) --
  const top5Customers = useMemo(() => {
    const customerSpendMap = {};
    filteredSummarySales.forEach(sale => {
      const rawName = sale.customerName ? String(sale.customerName).trim() : '';
      if (!rawName) return;

      const lower = rawName.toLowerCase();
      if (
        lower === 'walk-in customer' ||
        lower === 'walk in customer' ||
        lower.startsWith('customer ') ||
        lower.includes('no name') ||
        lower === 'none' ||
        lower === 'n/a' ||
        lower === 'unknown' ||
        lower === 'null' ||
        lower === 'undefined'
      ) {
        return;
      }

      if (!customerSpendMap[rawName]) {
        customerSpendMap[rawName] = { name: rawName, totalSpend: 0, orderCount: 0 };
      }
      customerSpendMap[rawName].totalSpend += Number(sale.amount || 0);
      customerSpendMap[rawName].orderCount += 1;
    });

    return Object.values(customerSpendMap)
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, 5);
  }, [filteredSummarySales]);

  const toLocalDateKey = (raw) => {
    if (!raw) return '';
    const d = raw instanceof Date ? raw : parseTimestamp(raw);
    if (!d || isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // -- DAILY NEW CUSTOMERS DATA (Driven by global timeframe filter) --
  const dailyCustomersData = React.useMemo(() => {
    const daysMap = {};
    const now = new Date();

    // Map each customer's earliest creation date
    const customerFirstSeenMap = {};
    (salesHistory || []).forEach(s => {
      if (s.customerName && s.timestamp) {
        const raw = String(s.customerName).trim();
        const lower = raw.toLowerCase();
        if (!raw || lower.includes('no name') || lower === 'walk-in customer' || lower.startsWith('customer ')) return;
        const sDate = parseTimestamp(s.timestamp);
        if (!customerFirstSeenMap[raw] || sDate < customerFirstSeenMap[raw]) {
          customerFirstSeenMap[raw] = sDate;
        }
      }
    });

    let rangeStart = new Date(now.getFullYear(), now.getMonth(), 1);
    let rangeEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (selectedCustomMonth) {
      rangeStart = new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex, 1);
      const isCurCustom =
        selectedCustomMonth.year === currentYear && selectedCustomMonth.monthIndex === currentMonth;
      rangeEnd = isCurCustom
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
        : new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex + 1, 0);
    } else if (summaryTimeFilter === 'today') {
      rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (summaryTimeFilter === 'this_week') {
      rangeStart = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate());
    } else if (summaryTimeFilter === 'prev_month') {
      rangeStart = new Date(lastMonthYear, lastMonthIndex, 1);
      rangeEnd = new Date(lastMonthYear, lastMonthIndex + 1, 0);
    }

    const cursor = new Date(rangeStart);
    while (cursor <= rangeEnd) {
      const d = new Date(cursor);
      const key = toLocalDateKey(d);
      const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const isToday = d.toDateString() === now.toDateString();

      daysMap[key] = {
        key,
        date: d,
        displayDate,
        fullDate,
        dayName,
        isToday,
        count: 0,
        customers: []
      };
      cursor.setDate(cursor.getDate() + 1);
    }

    // Populate from activeCustomersList
    const seenCustIds = new Set();
    (activeCustomersList || []).forEach(c => {
      if (!c.name) return;
      const lower = c.name.toLowerCase().trim();
      if (lower.includes('no name') || lower === 'walk-in customer' || lower.startsWith('customer ')) return;
      
      const createdRaw = c.createdAt || c.timestamp || c.created_at;
      const key = toLocalDateKey(createdRaw) || (customerFirstSeenMap[c.name] ? toLocalDateKey(customerFirstSeenMap[c.name]) : '');
      if (key && daysMap[key]) {
        daysMap[key].customers.push({
          id: c.id,
          name: c.name,
          phone: c.phone || '',
          area: c.area || ''
        });
        daysMap[key].count += 1;
        seenCustIds.add(c.name);
      }
    });

    // Check any customers in customerFirstSeenMap not already captured
    Object.entries(customerFirstSeenMap).forEach(([name, firstDate]) => {
      if (!seenCustIds.has(name) && firstDate) {
        const key = toLocalDateKey(firstDate);
        if (key && daysMap[key]) {
          daysMap[key].customers.push({
            id: `sale-${name}`,
            name: name,
            phone: '',
            area: ''
          });
          daysMap[key].count += 1;
        }
      }
    });

    return Object.values(daysMap);
  }, [activeCustomersList, salesHistory, summaryTimeFilter, selectedCustomMonth, currentYear, currentMonth, startOfWeek, lastMonthYear, lastMonthIndex]);

  const todayCustomersItem = dailyCustomersData.find(d => d.isToday);
  const todayNewCustomersCount = todayCustomersItem ? todayCustomersItem.count : 0;
  const totalNewCustomersInPeriod = dailyCustomersData.reduce((sum, d) => sum + d.count, 0);
  const avgNewCustomersPerDay = dailyCustomersData.length > 0 
    ? (totalNewCustomersInPeriod / dailyCustomersData.length).toFixed(1) 
    : '0.0';
  const peakNewCustomersDay = React.useMemo(() => {
    if (dailyCustomersData.length === 0) return { displayDate: '-', count: 0 };
    return [...dailyCustomersData].sort((a, b) => b.count - a.count)[0];
  }, [dailyCustomersData]);

  const recentNewCustomers = React.useMemo(() => {
    const list = [];
    dailyCustomersData.forEach(d => {
      d.customers.forEach(c => {
        list.push({ ...c, date: d.date, displayDate: d.displayDate });
      });
    });
    return list.reverse().slice(0, 5);
  }, [dailyCustomersData]);

  // -- PUBLIC SITE DAILY VISITS METRICS (Driven by global timeframe filter) --
  const filteredVisitsData = useMemo(() => {
    if (!publicVisits || publicVisits.length === 0) return [];
    const now = new Date();
    const todayKeyStr = toLocalDateKey(now);

    if (summaryTimeFilter === 'today') {
      const todayRows = publicVisits.filter((item) => item.date === todayKeyStr);
      return todayRows.length > 0 ? todayRows : publicVisits.slice(-1);
    }

    let startKey = toLocalDateKey(new Date(currentYear, currentMonth, 1));
    let endKey = todayKeyStr;
    if (selectedCustomMonth) {
      startKey = toLocalDateKey(new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex, 1));
      const isCurCustom =
        selectedCustomMonth.year === currentYear && selectedCustomMonth.monthIndex === currentMonth;
      endKey = isCurCustom
        ? todayKeyStr
        : toLocalDateKey(new Date(selectedCustomMonth.year, selectedCustomMonth.monthIndex + 1, 0));
    } else if (summaryTimeFilter === 'this_week') {
      startKey = toLocalDateKey(startOfWeek);
    } else if (summaryTimeFilter === 'prev_month') {
      startKey = toLocalDateKey(new Date(lastMonthYear, lastMonthIndex, 1));
      endKey = toLocalDateKey(new Date(lastMonthYear, lastMonthIndex + 1, 0));
    }

    return publicVisits.filter((item) => item.date >= startKey && item.date <= endKey);
  }, [publicVisits, summaryTimeFilter, selectedCustomMonth, currentYear, currentMonth, startOfWeek, lastMonthYear, lastMonthIndex]);
  const todayVisits = publicVisits.find(item => item.isToday)?.visits || 0;
  const totalVisitsInPeriod = filteredVisitsData.reduce((sum, item) => sum + (item.visits || 0), 0);

  const peakVisitsDay = filteredVisitsData.length > 0
    ? filteredVisitsData.reduce((max, item) => (item.visits || 0) > (max.visits || 0) ? item : max, filteredVisitsData[0])
    : { displayDate: '-', visits: 0 };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-[#0B0F17]">
        <div className="w-8 h-8 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const clampedMargin = Math.max(0, Math.min(100, summaryProfitMargin));
  const splitRingData = [
    { name: 'Net Profit', value: clampedMargin > 0 ? clampedMargin : (summaryIncomeTotal > 0 ? 1 : 0) },
    { name: summaryDirectCostTotal > 0 ? 'Cost & Exp' : 'Expenses', value: Math.max(1, 100 - clampedMargin) }
  ];
  const heroCategorySlices = donutChartData.slice(0, 4);

  // Peak point index for floating badge inside Sales vs Expenses wave line chart
  let peakSalesIndex = -1;
  let maxChartSales = 0;
  salesIncomeChartData.forEach((pt, idx) => {
    const val = Number(pt.sales || 0);
    if (val > maxChartSales) {
      maxChartSales = val;
      peakSalesIndex = idx;
    }
  });

  const renderPeakSalesDot = (props) => {
    const { cx, cy, index, value } = props;
    if (index !== peakSalesIndex || !value || value <= 0 || cx == null || cy == null) {
      return null;
    }
    const labelText = `Peak = Rs ${value >= 1000 ? `${(value / 1000).toFixed(1)}k` : Math.round(value)}`;
    const boxWidth = Math.max(82, labelText.length * 6.5);
    const boxY = Math.max(6, cy - 34);
    return (
      <g key={`peak-dot-${index}`}>
        <circle cx={cx} cy={cy} r={8} fill="#22D3EE" fillOpacity={0.22} />
        <circle cx={cx} cy={cy} r={4.5} fill="#22D3EE" stroke="#F8FAFC" strokeWidth={2} />
        <rect
          x={cx - boxWidth / 2}
          y={boxY}
          width={boxWidth}
          height={22}
          rx={6}
          fill="#D946EF"
        />
        <text
          x={cx}
          y={boxY + 14.5}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={10}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {labelText}
        </text>
      </g>
    );
  };

  return (
    <div className="w-full h-full flex flex-col space-y-4 overflow-hidden bg-[#0B0F17] text-[#F8FAFC] p-2 sm:p-3">
      {/* Compact Header & Timeframe Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1E2642] pb-3 shrink-0">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-tight">
            Store Analytics &amp; Overview
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Real-time revenue, profit margin, category share &amp; daily traffic
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center bg-[#14192E] p-1 rounded-xl border border-[#1E2642] gap-0.5">
            {summaryFilterOptions.map(opt => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSummaryTimeFilter(opt.key)}
                className={`px-2.5 sm:px-3 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer ${
                  summaryTimeFilter === opt.key
                    ? 'bg-gradient-to-r from-[#A855F7] to-[#6366F1] text-white font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <select
              value={selectedCustomMonth ? summaryTimeFilter : ''}
              onChange={(e) => {
                if (e.target.value) setSummaryTimeFilter(e.target.value);
              }}
              aria-label="Filter by month"
              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer focus:outline-none border-0 ${
                selectedCustomMonth
                  ? 'bg-gradient-to-r from-[#A855F7] to-[#6366F1] text-white font-semibold'
                  : 'bg-[#14192E] text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <option value="" className="bg-[#14192E] text-[#94A3B8]">By Month &#9662;</option>
              {monthSelectOptions.map((mOpt) => (
                <option key={mOpt.value} value={mOpt.value} className="bg-[#14192E] text-[#F8FAFC]">
                  {mOpt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-[#14192E] border border-[#1E2642] rounded-xl px-3 py-1.5">
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#22F3D1]" />
            )}
            <span className="text-[11px] font-medium text-[#94A3B8] font-mono">
              {loading ? 'Syncing...' : (lastRefreshed ? `Synced ${formatDistanceToNow(new Date(lastRefreshed), { addSuffix: true })}` : 'Synced')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium text-xs bg-[#1A213C] hover:bg-[#222B4D] text-[#F8FAFC] border border-[#283256] transition-colors cursor-pointer disabled:opacity-50"
            title="Sync all data from Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#38BDF8] ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#14192E] p-1 rounded-xl border border-[#1E2642]">
          {[
            { key: 'all', label: 'All Widgets', badge: '12' },
            { key: 'financials', label: 'Financials & Revenue', badge: '4' },
            { key: 'timing', label: 'Traffic & Timing', badge: '3' },
            { key: 'customers', label: 'Customers & VIPs', badge: '2' },
            { key: 'catalog', label: 'Products & Categories', badge: '3' }
          ].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setWidgetCategoryFilter(cat.key)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                widgetCategoryFilter === cat.key
                  ? 'bg-[#3B82F6] text-white font-semibold shadow-sm'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5'
              }`}
            >
              <span>{cat.label}</span>
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full ${
                widgetCategoryFilter === cat.key
                  ? 'bg-white/20 text-white'
                  : 'bg-[#0F1426] text-[#64748B]'
              }`}>
                {cat.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Scrollable Canvas */}
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-7 pr-1 pb-10">

        {/* ============================================================ */}
        {/* SECTION 1: FINANCIALS & REVENUE ANALYTICS                    */}
        {/* ============================================================ */}
        {(widgetCategoryFilter === 'all' || widgetCategoryFilter === 'financials') && (
          <section className="space-y-4">
            <SectionHeader
              icon={TrendingUp}
              title="Financials & Revenue Overview"
              subtitle="Live sales revenue, expense-based net profit, customer dues & monthly performance"
              categoryLabel="Financials"
              widgetCount="4 Widgets"
              tone="purple"
            />

            {/* Top KPI Cards Row: Sales + Net Profit + Messages/Dues Pills */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
              {/* Gradient Card 1: Sales Revenue (Violet/Purple) */}
              <div
                className="md:col-span-4 relative overflow-hidden rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[126px] shadow-lg"
                style={{ background: 'linear-gradient(135deg, #B972F9 0%, #8E54E9 55%, #6B46C1 100%)' }}
              >
                <span className="absolute -top-6 -left-6 w-24 h-24 rounded-full bg-white/15 pointer-events-none" />
                <span className="absolute -bottom-8 -right-4 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-white/95 truncate">{activeFilterObj.label} Sales</span>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-white shrink-0">
                      Revenue
                    </span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-white/15 text-white font-semibold shrink-0">
                    {summaryBillCount} {summaryBillCount === 1 ? 'Bill' : 'Bills'}
                  </span>
                </div>

                <div className="relative z-10 mt-3">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-xs font-medium text-white/80 font-mono">Rs</span>
                    <span className="text-2xl sm:text-[28px] font-bold text-white font-mono tabular-nums leading-none tracking-tight">
                      {summarySalesTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/80 font-mono tabular-nums mt-2">
                    Target {rawSalesProgressPercent}% ({activeFilterObj.targetLabel})
                  </p>
                </div>
              </div>

              {/* Gradient Card 2: True Net Profit (Cyan/Electric Blue) */}
              <div
                className="md:col-span-4 relative overflow-hidden rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-h-[126px] shadow-lg"
                style={{ background: 'linear-gradient(135deg, #3BE8E0 0%, #1DC4DF 50%, #4A7AF5 100%)' }}
              >
                <span className="absolute -top-6 right-8 w-20 h-20 rounded-full bg-white/15 pointer-events-none" />
                <span className="absolute -bottom-8 -right-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-white/95 truncate">{activeFilterObj.label} Net Profit</span>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-white shrink-0">
                      Profit
                    </span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-white/15 text-white font-semibold shrink-0">
                    {summaryProfitMargin}% Margin
                  </span>
                </div>

                <div className="relative z-10 mt-3">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-xs font-medium text-white/85 font-mono">
                      {summaryIncomeTotal < 0 ? '-Rs' : 'Rs'}
                    </span>
                    <span className="text-2xl sm:text-[28px] font-bold text-white font-mono tabular-nums leading-none tracking-tight">
                      {Math.abs(summaryIncomeTotal).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/85 font-mono tabular-nums mt-2">
                    Exp: Rs {summaryExpensesTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })} ({summaryExpensesCount})
                  </p>
                </div>
              </div>

              {/* Stacked Pill Cards: Messages & Total Dues */}
              <div className="md:col-span-4 flex flex-col gap-3 justify-between">
                <button
                  type="button"
                  onClick={() => setActiveTab && setActiveTab('inquiries')}
                  className="flex-1 bg-[#14192E] border border-[#1E2642] hover:border-[#F472B6]/40 hover:bg-[#19203B] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#F472B6]/90 text-[#14192E] flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </span>
                    <div className="text-left min-w-0">
                      <span className="text-xs sm:text-sm font-medium text-[#F8FAFC] block truncate">Messages</span>
                      <span className="text-[10px] text-[#64748B] font-mono">+{todayNewInquiriesCount} today</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F472B6]/15 border border-[#F472B6]/25 text-[#F472B6] text-[11px] font-mono tabular-nums font-semibold shrink-0">
                    {unreadInquiriesCount} New
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab && setActiveTab('customers')}
                  className="flex-1 bg-[#14192E] border border-[#1E2642] hover:border-[#22D3EE]/40 hover:bg-[#19203B] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#38BDF8]/90 text-[#14192E] flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </span>
                    <div className="text-left min-w-0">
                      <span className="text-xs sm:text-sm font-medium text-[#F8FAFC] block truncate">Total Dues</span>
                      <span className="text-[10px] text-[#64748B] font-mono">{summaryDuesCustomerCount} Debtors</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#22D3EE]/15 border border-[#22D3EE]/25 text-[#22D3EE] text-[11px] font-mono tabular-nums font-semibold shrink-0">
                    Rs {summaryDuesTotal >= 1000 ? `${(summaryDuesTotal / 1000).toFixed(1)}k` : summaryDuesTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                </button>
              </div>
            </div>

            {/* Sales vs Expenses Wave Line Chart + Profit & Target Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8 bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col min-h-[295px]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-sm font-semibold text-[#F8FAFC] tracking-tight">
                      Sales vs Expenses Trends
                    </h3>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#A855F7]/15 text-[#C084FC] border border-[#A855F7]/30">
                      Revenue
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0E1324] text-[#94A3B8] border border-[#1E2642]">
                      {activeFilterObj.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono tabular-nums">
                    <div className="flex items-center gap-2 text-[#CBD5E1]">
                      <span>Sales</span>
                      <span className="w-5 h-0.5 bg-[#5B9DF9] rounded-full" />
                      <span className="text-[#5B9DF9] font-semibold">
                        Rs {activeRevSales.toLocaleString('en-US', { maximumFractionDigits: 0 })} ({totalBillsInPeriod} bills)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab && setActiveTab('expenses')}
                      className="flex items-center gap-2 text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <span>Expenses</span>
                      <span className="w-5 border-t-2 border-dotted border-[#A855F7]" />
                      <span className="text-[#C084FC] font-semibold">Rs {activeRevExp.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-[215px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesIncomeChartData} margin={{ top: 28, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid stroke="#1E2642" strokeDasharray="0" />
                      <XAxis
                        dataKey="date"
                        stroke="#64748B"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: '#1E2642' }}
                        tickMargin={8}
                      />
                      <YAxis
                        stroke="#64748B"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: '#1E2642' }}
                        tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                      />
                      <Tooltip
                        cursor={{ stroke: '#38BDF8', strokeWidth: 1, strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            const dayNet = Number(d.sales || 0) - Number(d.expenses || 0);
                            return (
                              <div className="bg-[#14192E] border border-[#283256] p-3 rounded-xl shadow-2xl min-w-[165px] font-mono text-xs">
                                <p className="text-[#F8FAFC] font-semibold font-sans mb-2 border-b border-[#1E2642] pb-1.5 flex items-center justify-between gap-3">
                                  <span>{d.fullDate}</span>
                                  <span className="text-[10px] text-[#38BDF8] font-mono">
                                    {d.billCount} {d.billCount === 1 ? 'Bill' : 'Bills'}
                                  </span>
                                </p>
                                <div className="space-y-1">
                                  <div className="flex justify-between items-center gap-4">
                                    <span className="text-[#94A3B8]">Sales:</span>
                                    <span className="text-[#5B9DF9] font-semibold">Rs {Number(d.sales || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                                  </div>
                                  <div className="flex justify-between items-center gap-4">
                                    <span className="text-[#94A3B8]">Expenses:</span>
                                    <span className="text-[#C084FC] font-semibold">Rs {Number(d.expenses || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                                  </div>
                                  <div className="flex justify-between items-center gap-4 pt-1 border-t border-[#1E2642]">
                                    <span className="text-[#94A3B8]">Day Net:</span>
                                    <span className={`font-semibold ${dayNet >= 0 ? 'text-[#22F3D1]' : 'text-rose-400'}`}>
                                      {dayNet < 0 ? '-' : ''}Rs {Math.abs(dayNet).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="sales"
                        name="Sales"
                        stroke="#5B9DF9"
                        strokeWidth={2.5}
                        dot={renderPeakSalesDot}
                        activeDot={{ r: 5, fill: '#22D3EE', stroke: '#F8FAFC', strokeWidth: 2 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="expenses"
                        name="Expenses"
                        stroke="#A855F7"
                        strokeWidth={2}
                        strokeDasharray="2 4"
                        dot={false}
                        activeDot={{ r: 4, fill: '#A855F7', stroke: '#F8FAFC', strokeWidth: 1.5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Profit & Target Split */}
              <div className="lg:col-span-4 bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">Profit &amp; Target Split</h3>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EC4899]/15 text-[#F472B6] border border-[#EC4899]/30">
                      Margin
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#64748B]">{activeFilterObj.label}</span>
                </div>

                <div className="flex items-center justify-between gap-4 flex-1 py-2">
                  <div className="w-[155px] h-[155px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <defs>
                          <linearGradient id="magentaRingGrad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#EC4899" />
                            <stop offset="100%" stopColor="#A855F7" />
                          </linearGradient>
                        </defs>
                        <Pie
                          data={splitRingData}
                          cx="50%"
                          cy="50%"
                          startAngle={90}
                          endAngle={-270}
                          innerRadius={48}
                          outerRadius={68}
                          dataKey="value"
                          stroke="none"
                        >
                          <Cell fill="url(#magentaRingGrad)" />
                          <Cell fill="#6B21A8" fillOpacity={0.55} />
                          <Label
                            value={`${summaryProfitMargin}%`}
                            position="center"
                            dy={-7}
                            fill="#F8FAFC"
                            fontSize={16}
                            fontWeight="bold"
                          />
                          <Label
                            value="Net Margin"
                            position="center"
                            dy={12}
                            fill="#94A3B8"
                            fontSize={10}
                          />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex-1 space-y-3 min-w-0">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-semibold text-[#F8FAFC]">
                        <span className="w-3 h-3 rounded-full border-[2.5px] border-[#EC4899] shrink-0" />
                        <span>{clampedMargin}%</span>
                      </div>
                      <p className="text-[11px] text-[#94A3B8] ml-5 mt-0.5 truncate">Net Profit Share</p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-semibold text-[#F8FAFC]">
                        <span className="w-3 h-3 rounded-full border-[2.5px] border-[#9333EA] shrink-0" />
                        <span>{Math.max(0, 100 - clampedMargin)}%</span>
                      </div>
                      <p className="text-[11px] text-[#94A3B8] ml-5 mt-0.5 truncate">
                        {summaryDirectCostTotal > 0 ? 'Cost & Expenses' : 'Operating Expenses'}
                      </p>
                    </div>

                    <div className="pt-1">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#94A3B8] mb-1">
                        <span>Sales Goal</span>
                        <span className="text-[#22F3D1] font-semibold">
                          {isTargetExceeded ? `+Rs ${targetSurplus.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : `${rawSalesProgressPercent}%`}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#1E2642] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#22D3EE]"
                          style={{ width: `${salesProgressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Overview */}
            <div className="bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-[#1E2642] pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">
                      Monthly Overview ({currentYear})
                    </h3>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                      Annual
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono tabular-nums text-[#94A3B8]">
                    <span>Sales: <strong className="text-[#38BDF8]">Rs {yearSalesTotal >= 1000 ? `${(yearSalesTotal / 1000).toFixed(1)}k` : yearSalesTotal}</strong></span>
                    <span>&bull;</span>
                    <span>Bills: <strong className="text-[#C084FC]">{yearBillsTotal}</strong></span>
                    <span>&bull;</span>
                    <span>
                      Net: <strong className={yearNetIncomeTotal >= 0 ? 'text-[#22F3D1]' : 'text-rose-400'}>
                        {yearNetIncomeTotal < 0 ? '-' : ''}Rs {Math.abs(yearNetIncomeTotal) >= 1000 ? `${(Math.abs(yearNetIncomeTotal) / 1000).toFixed(1)}k` : Math.abs(yearNetIncomeTotal)}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono text-[#94A3B8]">
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#3B82F6]" /> Sales</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#22D3EE]" /> POS</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#A855F7]" /> Repair</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#EC4899]" /> Exp</div>
                  <div className="flex items-center gap-1"><span className="w-2.5 h-0.5 bg-amber-400" /> Bills</div>
                </div>
              </div>

              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={combinedMonthlyData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#1E2642" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" stroke="#64748B" fontSize={10} tickMargin={6} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" stroke="#64748B" fontSize={10} tickFormatter={(val) => `Rs ${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" stroke="#F59E0B" fontSize={10} tickFormatter={(val) => `${val}`} axisLine={false} tickLine={false} width={28} />
                    <Tooltip cursor={{ fill: 'rgba(26, 33, 60, 0.55)' }} content={<CustomTooltip />} />
                    <Bar yAxisId="left" dataKey="sales" name="Sales" fill="#3B82F6" fillOpacity={0.9} radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Bar yAxisId="left" dataKey="posIncome" name="POS Income" fill="#22D3EE" radius={[2, 2, 0, 0]} stackId="a" maxBarSize={14} />
                    <Bar yAxisId="left" dataKey="repairProfit" name="Repair Profit" fill="#A855F7" radius={[2, 2, 0, 0]} stackId="a" maxBarSize={14} />
                    <Bar yAxisId="left" dataKey="expenses" name="Expenses" fill="#EC4899" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Line yAxisId="right" type="monotone" dataKey="bills" name="Bills Count" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3, fill: '#F59E0B', stroke: '#14192E', strokeWidth: 1.5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* SECTION 2: TRAFFIC & SALES TIMING                            */}
        {/* ============================================================ */}
        {(widgetCategoryFilter === 'all' || widgetCategoryFilter === 'timing') && (
          <section className="space-y-4">
            <SectionHeader
              icon={Clock}
              title="Traffic & Sales Timing"
              subtitle="Public portal sessions, best-performing days of the week & hourly rush density"
              categoryLabel="Activity & Timing"
              widgetCount="3 Widgets"
              tone="cyan"
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              <PublicVisitsBentoWidget
                filteredVisitsData={filteredVisitsData}
                periodLabel={activeFilterObj.label}
                todayVisits={todayVisits}
                totalVisitsInPeriod={totalVisitsInPeriod}
                peakVisitsDay={peakVisitsDay}
              />

              <BestDayOfWeekWidget
                weekdayData={bestDayAnalytics.weekdayData}
                periodLabel={activeFilterObj.label}
                bestDay={bestDayAnalytics.bestDay}
                quietestDay={bestDayAnalytics.quietestDay}
                totalWindowSales={bestDayAnalytics.totalWindowSales}
                totalWindowBills={bestDayAnalytics.totalWindowBills}
                bestDayMetric={bestDayMetric}
                setBestDayMetric={setBestDayMetric}
              />

              {/* Peak Hours Heatmap (This Month) */}
              <div className="bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5 border-b border-[#1E2642] pb-2.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">
                      Peak Hours Heatmap
                    </h3>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30">
                      Rush Hours
                    </span>
                  </div>
                  {peakHourData && peakHourData.revenue > 0 && (
                    <div className="px-2 py-0.5 rounded-full bg-[#EC4899]/15 border border-[#EC4899]/30 text-[10px] font-mono tabular-nums font-semibold text-[#F472B6]">
                      {peakHourData.time} (Rs {peakHourData.revenue.toLocaleString()})
                    </div>
                  )}
                </div>

                <div className="h-[175px] w-full flex-1 min-h-[165px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthHoursData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                      <XAxis dataKey="time" stroke="#64748B" fontSize={9} tickMargin={6} axisLine={false} tickLine={false} tickFormatter={(v) => v.replace(':00 ', '')} />
                      <YAxis stroke="#64748B" fontSize={9} tickFormatter={(val) => `Rs ${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: 'rgba(26, 33, 60, 0.55)' }}
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-[#14192E] border border-[#283256] p-2.5 rounded-xl shadow-xl font-mono text-xs">
                                <p className="text-[#F8FAFC] font-semibold mb-1 font-sans">{label}</p>
                                <p className="text-[#F472B6] font-bold">Revenue: Rs {d.revenue.toLocaleString()}</p>
                                <p className="text-[#94A3B8] mt-0.5">Orders: {d.orders || 0}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="revenue" name="Revenue" radius={[4, 4, 0, 0]} maxBarSize={20}>
                        {monthHoursData.map((entry, index) => (
                          <Cell
                            key={`cell-hour-${index}`}
                            fill={peakHourData && entry.time === peakHourData.time ? '#EC4899' : '#38BDF8'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-2.5 pt-2.5 border-t border-[#1E2642]">
                  <div className="text-[10px] text-[#94A3B8] font-mono mb-1.5 flex justify-between items-center">
                    <span>Traffic Density</span>
                    <span className="text-[9px] text-[#64748B]">Low &rarr; Rush</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {monthHoursData.map((h, i) => {
                      const ratio = maxHourRevenue > 0 ? (h.revenue / maxHourRevenue) : 0;
                      let heatClass = 'bg-[#0F1426] text-[#64748B] border-[#1E2642]';
                      if (ratio > 0.75) heatClass = 'bg-[#EC4899]/20 text-[#F472B6] border-[#EC4899]/40 font-semibold';
                      else if (ratio > 0.4) heatClass = 'bg-[#A855F7]/20 text-[#C084FC] border-[#A855F7]/35';
                      else if (ratio > 0.15) heatClass = 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/30';

                      return (
                        <div key={i} className={`p-1 rounded border text-center ${heatClass}`}>
                          <p className="text-[8px] font-mono leading-tight">{h.time.split(' ')[0]}</p>
                          <p className="text-[8px] font-semibold mt-0.5 font-mono tabular-nums">{ratio > 0 ? `${(ratio * 100).toFixed(0)}%` : '0%'}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* SECTION 3: CUSTOMERS & ACQUISITION                           */}
        {/* ============================================================ */}
        {(widgetCategoryFilter === 'all' || widgetCategoryFilter === 'customers') && (
          <section className="space-y-4">
            <SectionHeader
              icon={Users}
              title="Customers & Acquisition"
              subtitle="Daily customer signups, highest spending accounts & bill frequency"
              categoryLabel="Customer CRM"
              widgetCount="2 Widgets"
              tone="pink"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7">
                <DailyNewCustomersWidget
                  dailyCustomersData={dailyCustomersData}
                  periodLabel={activeFilterObj.label}
                  todayNewCount={todayNewCustomersCount}
                  totalNewInPeriod={totalNewCustomersInPeriod}
                  avgNewPerDay={avgNewCustomersPerDay}
                  peakNewDay={peakNewCustomersDay}
                  recentNewCustomers={recentNewCustomers}
                  setActiveTab={setActiveTab}
                />
              </div>

              {/* Top Spenders & Period Summary */}
              <div className="lg:col-span-5 bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#1E2642] pb-3 mb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">
                        Top Customers ({activeFilterObj.label})
                      </h3>
                      <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EC4899]/15 text-[#F472B6] border border-[#EC4899]/30">
                        Top VIP
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab && setActiveTab('customers')}
                      className="text-[11px] text-[#38BDF8] hover:text-[#7DD3FC] font-medium cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  <div className="space-y-2">
                    {top5Customers.length === 0 ? (
                      <p className="text-xs text-[#64748B] text-center py-8">No named customer orders for {activeFilterObj.label.toLowerCase()}</p>
                    ) : (
                      top5Customers.map((cust, i) => (
                        <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0F1426] border border-[#1E2642] text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-[#1A213C] border border-[#283256] text-[#22D3EE] font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                              {(cust.name || 'C').slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#F8FAFC] truncate">{cust.name}</p>
                              <p className="text-[10px] text-[#64748B] font-mono">
                                {cust.orderCount} {cust.orderCount === 1 ? 'Order' : 'Orders'}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums font-semibold text-[#22F3D1] shrink-0">
                            Rs {cust.totalSpend.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-[#1E2642] grid grid-cols-3 gap-2 text-[10px] font-mono tabular-nums">
                  <div className="bg-[#0F1426] p-2 rounded-lg border border-[#1E2642]">
                    <span className="text-[#64748B] block font-sans">Avg/Day</span>
                    <span className="text-[#F8FAFC] font-bold">{avgBillsPerDay} bills</span>
                  </div>
                  <div className="bg-[#0F1426] p-2 rounded-lg border border-[#1E2642]">
                    <span className="text-[#64748B] block font-sans">Peak Bills</span>
                    <span className="text-[#38BDF8] font-bold">{peakBillsDay.billCount} (D{peakBillsDay.date})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab && setActiveTab('expenses')}
                    className="bg-[#0F1426] hover:bg-[#1A213C] p-2 rounded-lg border border-[#1E2642] text-left cursor-pointer transition-colors"
                  >
                    <span className="text-[#64748B] flex items-center gap-1 font-sans">
                      <Wallet className="w-2.5 h-2.5 text-[#C084FC]" /> Period Net
                    </span>
                    <span className={`font-bold ${activeRevProfit >= 0 ? 'text-[#22F3D1]' : 'text-rose-400'}`}>
                      {activeRevMargin}% margin
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* SECTION 4: PRODUCTS & CATEGORY BREAKDOWN                     */}
        {/* ============================================================ */}
        {(widgetCategoryFilter === 'all' || widgetCategoryFilter === 'catalog') && (
          <section className="space-y-4">
            <SectionHeader
              icon={Layers}
              title="Products & Category Breakdown"
              subtitle="Revenue mix by category, top fast-moving items & month-over-month comparison"
              categoryLabel="Catalog Analytics"
              widgetCount="3 Widgets"
              tone="emerald"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Revenue By Category Donut */}
              <div className="lg:col-span-5 bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">Revenue By Category</h3>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#22F3D1]/15 text-[#22F3D1] border border-[#22F3D1]/30">
                      Category Mix
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#64748B]">{activeFilterObj.label}</span>
                </div>

                <div className="flex items-center justify-between gap-4 flex-1 py-2">
                  <div className="w-[155px] h-[155px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={43}
                          outerRadius={68}
                          paddingAngle={0}
                          dataKey="value"
                          stroke="none"
                        >
                          {donutChartData.map((entry, index) => (
                            <Cell key={`cell-hero-cat-${index}`} fill={COLORS_EXTENDED[index % COLORS_EXTENDED.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const pct = donutTotal > 0 ? Math.round((payload[0].value / donutTotal) * 100) : 0;
                              return (
                                <div className="bg-[#14192E] border border-[#283256] px-2.5 py-1.5 rounded-lg shadow-xl text-xs font-mono">
                                  <p className="text-[#F8FAFC] font-sans font-semibold">{payload[0].name}</p>
                                  <p className="text-[#22F3D1] font-bold">Rs {Number(payload[0].value).toFixed(0)} ({pct}%)</p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex-1 space-y-3 min-w-0">
                    {heroCategorySlices.length === 0 ? (
                      <p className="text-xs text-[#64748B]">No category data</p>
                    ) : (
                      heroCategorySlices.map((cat, idx) => {
                        const sliceColor = COLORS_EXTENDED[idx % COLORS_EXTENDED.length];
                        const pct = donutTotal > 0 ? Math.round((cat.value / donutTotal) * 100) : 0;
                        return (
                          <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border-[2.5px]"
                                style={{ borderColor: sliceColor }}
                              />
                              <span className="text-[#CBD5E1] font-medium truncate">{cat.name}</span>
                            </div>
                            <span className="font-mono tabular-nums text-[#94A3B8] font-semibold shrink-0">
                              {pct}%
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Fast-Moving Items */}
              <div className="lg:col-span-7 bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3 border-b border-[#1E2642] pb-2.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">
                      Fast-Moving Items ({activeFilterObj.label})
                    </h3>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#22F3D1]/15 text-[#22F3D1] border border-[#22F3D1]/30">
                      Fast-Moving
                    </span>
                  </div>
                  <Zap className="w-4 h-4 text-[#22F3D1]" />
                </div>

                {fastMovingItems.length === 0 ? (
                  <p className="text-[#64748B] text-xs text-center my-auto py-12">No sales logged for {activeFilterObj.label.toLowerCase()}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
                    <div className="sm:col-span-5 h-[165px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={fastMovingItems}
                            cx="50%"
                            cy="50%"
                            innerRadius={44}
                            outerRadius={66}
                            paddingAngle={3}
                            dataKey="qty"
                            nameKey="name"
                            stroke="none"
                          >
                            {fastMovingItems.map((entry, index) => (
                              <Cell key={`cell-fast-${index}`} fill={COLORS_EXTENDED[index % COLORS_EXTENDED.length]} />
                            ))}
                            <Label
                              value={`${totalFastMovingQty} Sold`}
                              position="center"
                              fill="#F8FAFC"
                              fontSize={12}
                              fontWeight="bold"
                            />
                          </Pie>
                          <Tooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0];
                                const share = totalFastMovingQty > 0 ? ((data.value / totalFastMovingQty) * 100).toFixed(1) : 0;
                                return (
                                  <div className="bg-[#14192E] border border-[#283256] p-2.5 rounded-xl shadow-xl font-mono text-xs">
                                    <p className="text-[#F8FAFC] font-semibold mb-1 font-sans">{data.name}</p>
                                    <p className="font-bold text-[#22F3D1]">
                                      {data.value} Units ({share}%)
                                    </p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="sm:col-span-7 space-y-1.5 max-h-[175px] overflow-y-auto custom-scrollbar bg-[#0F1426] p-2.5 rounded-xl border border-[#1E2642]">
                      {fastMovingItems.map((item, idx) => {
                        const color = COLORS_EXTENDED[idx % COLORS_EXTENDED.length];
                        const share = totalFastMovingQty > 0 ? ((item.qty / totalFastMovingQty) * 100).toFixed(0) : 0;
                        return (
                          <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#14192E] text-[11px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                              <span className="text-[#CBD5E1] font-medium truncate">{item.name}</span>
                            </div>
                            <span className="font-semibold font-mono tabular-nums text-[#F8FAFC] shrink-0">
                              {item.qty} <span className="text-[10px] text-[#64748B]">({share}%)</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Category Breakdown Comparison */}
            <div className="w-full bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col">
              <div className="flex justify-between items-center mb-4 border-b border-[#1E2642] pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-[#38BDF8]" /> Income Breakdown Comparison
                  </h3>
                  <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#22F3D1]/15 text-[#22F3D1] border border-[#22F3D1]/30">
                    Comparison
                  </span>
                </div>
                <div className="flex gap-4 text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-[#22F3D1]"><span className="w-2.5 h-2.5 rounded-sm bg-[#22F3D1]" /> {comparisonLabels.current}</div>
                  <div className="flex items-center gap-1.5 text-[#94A3B8]"><span className="w-2.5 h-2.5 rounded-sm bg-[#475569]" /> {comparisonLabels.previous}</div>
                </div>
              </div>

              <div className="h-[310px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart layout="vertical" data={categoryComparisonData} margin={{ top: 10, right: 30, left: 30, bottom: 0 }} barSize={12}>
                    <XAxis type="number" stroke="#64748B" fontSize={10} tickFormatter={(val) => `Rs ${val}`} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" stroke="#CBD5E1" fontSize={11} fontWeight="bold" axisLine={false} tickLine={false} width={110} />
                    <Tooltip cursor={{ fill: 'rgba(26, 33, 60, 0.55)' }} content={<BarCustomTooltip />} />
                    {uniqueServices.map((serviceName, idx) => {
                      const color = COLORS_EXTENDED[idx % COLORS_EXTENDED.length];
                      return (
                        <React.Fragment key={idx}>
                          <Bar dataKey={`${serviceName}_thisMonth`} stackId="thisMonth" name={`${serviceName} (${comparisonLabels.current})`} fill={color} />
                          <Bar dataKey={`${serviceName}_lastMonth`} stackId="lastMonth" name={`${serviceName} (${comparisonLabels.previous})`} fill={color} fillOpacity={0.35} />
                        </React.Fragment>
                      );
                    })}
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-5 overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E2642] text-[10px] font-semibold text-[#64748B] uppercase tracking-wider">
                      <th className="py-2.5 pl-2">Category</th>
                      <th className="py-2.5 text-right">{comparisonLabels.current}</th>
                      <th className="py-2.5 text-right">{comparisonLabels.previous}</th>
                      <th className="py-2.5 text-right pr-2">Growth</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-[#1E2642]">
                    {categoryComparisonData.map((cat, idx) => {
                      const growth = cat.lastMonth > 0 ? ((cat.thisMonth - cat.lastMonth) / cat.lastMonth) * 100 : (cat.thisMonth > 0 ? 100 : 0);
                      const isPositive = growth > 0;
                      const isExpanded = expandedCats[cat.name];

                      return (
                        <React.Fragment key={idx}>
                          <tr className="hover:bg-[#1A213C]/50 transition-colors cursor-pointer" onClick={() => toggleCat(cat.name)}>
                            <td className="py-2.5 pl-2 font-semibold text-[#F8FAFC] flex items-center gap-2">
                              {isExpanded ? <ChevronDown className="w-4 h-4 text-[#38BDF8]" /> : <ChevronRight className="w-4 h-4 text-[#64748B]" />}
                              {cat.name}
                            </td>
                            <td className="py-2.5 text-right text-[#22F3D1] font-semibold font-mono tabular-nums">Rs {cat.thisMonth.toFixed(0)}</td>
                            <td className="py-2.5 text-right text-[#94A3B8] font-mono tabular-nums">Rs {cat.lastMonth.toFixed(0)}</td>
                            <td className="py-2.5 text-right pr-2 font-mono tabular-nums">
                              {growth !== 0 ? (
                                <span className={`font-semibold ${isPositive ? 'text-[#22F3D1]' : 'text-rose-400'}`}>
                                  {isPositive ? '+' : ''}{growth.toFixed(1)}%
                                </span>
                              ) : (
                                <span className="text-[#64748B]">-</span>
                              )}
                            </td>
                          </tr>
                          {isExpanded && cat.itemsList && cat.itemsList.map((item, itemIdx) => {
                            const itemGrowth = item.lastMonth > 0 ? ((item.thisMonth - item.lastMonth) / item.lastMonth) * 100 : (item.thisMonth > 0 ? 100 : 0);
                            const isItemPos = itemGrowth > 0;
                            return (
                              <tr key={`${idx}-${itemIdx}`} className="bg-[#0F1426] text-xs">
                                <td className="py-2 pl-10 font-medium text-[#CBD5E1] border-l-2 border-[#38BDF8]">{item.name}</td>
                                <td className="py-2 text-right text-[#22F3D1]/90 font-mono tabular-nums">Rs {item.thisMonth.toFixed(0)}</td>
                                <td className="py-2 text-right text-[#94A3B8] font-mono tabular-nums">Rs {item.lastMonth.toFixed(0)}</td>
                                <td className="py-2 text-right pr-2 font-mono tabular-nums">
                                  {itemGrowth !== 0 ? (
                                    <span className={isItemPos ? 'text-[#22F3D1]' : 'text-rose-400'}>
                                      {isItemPos ? '+' : ''}{itemGrowth.toFixed(1)}%
                                    </span>
                                  ) : (
                                    <span className="text-[#64748B]">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                    {categoryComparisonData.length === 0 && (
                      <tr>
                        <td colSpan="4" className="text-center text-[#64748B] py-6 text-xs">No comparison data available</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
