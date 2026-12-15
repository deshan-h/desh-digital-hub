import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AreaChart, Area, BarChart, Bar, Line, ComposedChart, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Label } from 'recharts';
import { expenseService, inquiryService, customerService, settingsService } from '../../services/supabaseService';
import { visitTracker } from '../../services/visitTracker';
import { PublicVisitsWidget, DailyNewCustomersWidget, BestDayOfWeekWidget, BarCustomTooltip, CustomTooltip } from './DashboardComponents';
import { formatDistanceToNow } from 'date-fns';
import { parseTimestamp, getSaleGrossIncome, getSaleDirectCost } from '../../utils/helpers';
import { 
  TrendingDown, ShoppingBag, ShoppingCart, Users, RefreshCw, PieChart as PieChartIcon,
  ChevronDown, ChevronRight, Zap, AlertTriangle, LayoutDashboard, MessageSquare
} from 'lucide-react';

const COLORS_EXTENDED = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16',
  '#0ea5e9', '#d946ef', '#f43f5e', '#eab308', '#22c55e', '#a855f7', '#06b6d4'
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
  const [revenueTimeFilter, setRevenueTimeFilter] = useState('month');
  const [expandedCats, setExpandedCats] = useState({});
  const [summaryTimeFilter, setSummaryTimeFilter] = useState('this_month');
  const [publicVisits, setPublicVisits] = useState([]);
  const [visitsTimeFilter, setVisitsTimeFilter] = useState('month'); // 'month' | '7' | '14' | '30'
  const [topSpendersView, setTopSpendersView] = useState('both'); // 'chart' | 'list' | 'both'
  const [internalCustomers, setInternalCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem('customersList');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [bestDayPeriod, setBestDayPeriod] = useState('3m'); // '3m' | '6m' | 'all'
  const [bestDayMetric, setBestDayMetric] = useState('sales'); // 'sales' | 'avg' | 'bills'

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
        visitTracker.getDailyVisits(visitsTimeFilter),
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

  // Realtime subscription & re-fetch on filter change for public site visits
  useEffect(() => {
    let isMounted = true;

    const refreshVisits = async () => {
      try {
        const data = await visitTracker.getDailyVisits(visitsTimeFilter);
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
  }, [visitsTimeFilter]);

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
    lastMonthExpensesList,
    weekSalesTotal,
    monthSalesTotal,
    lastMonthSalesTotal,
    monthExpensesTotal,
    lastMonthExpensesTotal,
    weekExpensesTotal,
    weekNetProfit,
    monthNetProfit,
    lastMonthNetProfit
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

  // -- DYNAMIC SUMMARY PERFORMANCE TILES (4 TILES WITH TIMEFRAME FILTER) --
  const filteredSummarySales = React.useMemo(() => {
    if (summaryTimeFilter === 'today') return todaySales;
    if (summaryTimeFilter === 'this_week') return weekSales;
    if (summaryTimeFilter === 'this_month') return monthSales;
    if (summaryTimeFilter === 'prev_month') return lastMonthSales;
    return todaySales;
  }, [summaryTimeFilter, todaySales, weekSales, monthSales, lastMonthSales]);

  const filteredSummaryExpenses = React.useMemo(() => {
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
  }, [summaryTimeFilter, expenses, today, startOfWeek, monthExpensesList, lastMonthExpensesList]);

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
  const activeFilterObj = summaryFilterOptions.find(f => f.key === summaryTimeFilter) || summaryFilterOptions[0];

  // -- FAST MOVING ITEMS --
  const { fastMovingItems, totalFastMovingQty } = useMemo(() => {
    const itemCounts = {};
    monthSales.forEach(sale => {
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
  }, [monthSales]);

  // -- CHART: Sales vs Expenses (Week/Month toggle) --
  const {
    salesIncomeChartData,
    totalBillsInPeriod,
    avgBillsPerDay,
    peakBillsDay
  } = useMemo(() => {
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
    if (revenueTimeFilter === 'week') chartDays = thisWeekDays;
    else if (revenueTimeFilter === 'lastMonth') chartDays = lastMonthDaysArray;

    const salesIncomeMap = {};
    chartDays.forEach(d => { salesIncomeMap[d] = { sales: 0, income: 0, expenses: 0, billCount: 0 }; });

    let sourceDataForChart = monthSales;
    if (revenueTimeFilter === 'week') sourceDataForChart = weekSales;
    else if (revenueTimeFilter === 'lastMonth') sourceDataForChart = lastMonthSales;

    let sourceExpensesForChart = monthExpensesList;
    if (revenueTimeFilter === 'week') {
      sourceExpensesForChart = expenses.filter(e => e.timestamp && parseTimestamp(e.timestamp) >= startOfWeek && parseTimestamp(e.timestamp) <= today);
    } else if (revenueTimeFilter === 'lastMonth') {
      sourceExpensesForChart = lastMonthExpensesList;
    }

    sourceDataForChart.forEach(sale => {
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

    sourceExpensesForChart.forEach(expense => {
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
  }, [revenueTimeFilter, today, startOfWeek, currentYear, currentMonth, lastMonthYear, lastMonthIndex, monthSales, weekSales, lastMonthSales, monthExpensesList, lastMonthExpensesList, expenses]);

  const activeRevSales = revenueTimeFilter === 'week' ? weekSalesTotal : revenueTimeFilter === 'lastMonth' ? lastMonthSalesTotal : monthSalesTotal;
  const activeRevExp = revenueTimeFilter === 'week' ? weekExpensesTotal : revenueTimeFilter === 'lastMonth' ? lastMonthExpensesTotal : monthExpensesTotal;
  const activeRevProfit = revenueTimeFilter === 'week' ? weekNetProfit : revenueTimeFilter === 'lastMonth' ? lastMonthNetProfit : monthNetProfit;
  const activeRevMargin = activeRevSales > 0 ? Math.round((activeRevProfit / activeRevSales) * 100) : 0;

  // -- CHART: This Month's Revenue & Orders by Hour (Peak Hours Heatmap) --
  const { monthHoursData, peakHourData, maxHourRevenue } = useMemo(() => {
    const monthHoursMap = {};
    for (let i = 8; i <= 20; i += 2) {
      const period = i >= 12 ? 'PM' : 'AM';
      const hour = i > 12 ? i - 12 : i;
      monthHoursMap[`${hour}:00 ${period}`] = { time: `${hour}:00 ${period}`, revenue: 0, orders: 0 };
    }
    monthHoursMap['Later'] = { time: 'Later', revenue: 0, orders: 0 };

    monthSales.forEach(sale => {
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
  }, [monthSales]);

  // -- Category Mapping & Comparison (Memoized) --
  const { categoryComparisonData, uniqueServices, donutChartData } = useMemo(() => {
    const itemToCategory = {};
    posCategories.forEach(cat => {
      (cat.items || []).forEach(item => {
        itemToCategory[item.name] = cat.category;
      });
    });

    const comparisonMap = {};
    const allServicesSet = new Set();

    salesHistory.forEach(sale => {
      if (sale.timestamp) {
        const d = parseTimestamp(sale.timestamp);
        const isThisMonth = d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        const isLastMonth = d.getMonth() === lastMonthIndex && d.getFullYear() === lastMonthYear;

        if (isThisMonth || isLastMonth) {
          if (sale.isRepair) {
            if (!comparisonMap['PC Repairs']) comparisonMap['PC Repairs'] = { thisMonth: 0, lastMonth: 0, itemsMap: {} };
            const repairIncome = (Number(sale.amount || 0) - Number(sale.cost || 0));
            const itemName = sale.device || 'Other Repair';
            allServicesSet.add(itemName);

            if (!comparisonMap['PC Repairs'].itemsMap[itemName]) comparisonMap['PC Repairs'].itemsMap[itemName] = { thisMonth: 0, lastMonth: 0 };

            if (isThisMonth) {
              comparisonMap['PC Repairs'].thisMonth += repairIncome;
              comparisonMap['PC Repairs'].itemsMap[itemName].thisMonth += repairIncome;
            }
            if (isLastMonth) {
              comparisonMap['PC Repairs'].lastMonth += repairIncome;
              comparisonMap['PC Repairs'].itemsMap[itemName].lastMonth += repairIncome;
            }
          } else {
            (sale.cartItems || []).forEach(item => {
              const catName = itemToCategory[item.name] || 'Other';
              if (!comparisonMap[catName]) comparisonMap[catName] = { thisMonth: 0, lastMonth: 0, itemsMap: {} };
              const itemDirectCost = item.itemType === 'resale' ? Number(item.cost || 0) : 0;
              const itemIncome = (Number(item.price || 0) - itemDirectCost) * Number(item.qty || 1);
              const itemName = item.name;
              allServicesSet.add(itemName);

              if (!comparisonMap[catName].itemsMap[itemName]) comparisonMap[catName].itemsMap[itemName] = { thisMonth: 0, lastMonth: 0 };

              if (isThisMonth) {
                comparisonMap[catName].thisMonth += itemIncome;
                comparisonMap[catName].itemsMap[itemName].thisMonth += itemIncome;
              }
              if (isLastMonth) {
                comparisonMap[catName].lastMonth += itemIncome;
                comparisonMap[catName].itemsMap[itemName].lastMonth += itemIncome;
              }
            });
          }
        }
      }
    });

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

    const donut = Object.keys(comparisonMap)
      .filter(name => comparisonMap[name].thisMonth > 0)
      .map(name => ({ name, value: comparisonMap[name].thisMonth }))
      .sort((a, b) => b.value - a.value);

    return {
      categoryComparisonData: catComp,
      uniqueServices: Array.from(allServicesSet),
      donutChartData: donut
    };
  }, [salesHistory, posCategories, currentMonth, currentYear, lastMonthIndex, lastMonthYear]);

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

  // -- CHART: Best Day of the Week (Default: Last 3 Months) --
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

    const endWindow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    let startWindow = null;

    if (bestDayPeriod === '3m') {
      startWindow = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate(), 0, 0, 0, 0);
    } else if (bestDayPeriod === '6m') {
      startWindow = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate(), 0, 0, 0, 0);
    } else {
      // Find earliest sale date for accurate 'all' average calculation
      const timestamps = (salesHistory || [])
        .map(s => (s.timestamp ? parseTimestamp(s.timestamp).getTime() : null))
        .filter(Boolean);
      const minTs = timestamps.length > 0 ? Math.min(...timestamps) : endWindow.getTime();
      const earliest = new Date(minTs);
      startWindow = new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate(), 0, 0, 0, 0);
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

    (salesHistory || []).forEach((sale) => {
      if (!sale.timestamp) return;
      const d = parseTimestamp(sale.timestamp);
      if (d < startWindow || d > endWindow) return;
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
  }, [salesHistory, bestDayPeriod, bestDayMetric]);

  // -- TOP 5 CUSTOMERS (THIS MONTH, Memoized) --
  const { top5Customers, topSpendersChartData } = useMemo(() => {
    const customerSpendMap = {};
    monthSales.forEach(sale => {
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

    const top5 = Object.values(customerSpendMap)
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, 5);

    const chartData = top5.map((cust, i) => {
      const parts = cust.name.trim().split(/\s+/);
      const shortLabel = parts.length > 1
        ? `${parts[0]} ${parts[1][0]}.`
        : (cust.name.length > 8 ? cust.name.substring(0, 7) + '…' : cust.name);

      return {
        rank: `#${i + 1}`,
        name: cust.name,
        shortLabel,
        spend: Math.round(cust.totalSpend),
        orderCount: cust.orderCount
      };
    });

    return { top5Customers: top5, topSpendersChartData: chartData };
  }, [monthSales]);

  const toLocalDateKey = (raw) => {
    if (!raw) return '';
    const d = raw instanceof Date ? raw : parseTimestamp(raw);
    if (!d || isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // -- DAILY NEW CUSTOMERS DATA (FOR NEW CUSTOMERS WIDGET) --
  const dailyCustomersData = React.useMemo(() => {
    const daysMap = {};
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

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

    // Show every day of this month up to today
    const daysCount = now.getDate();
    for (let dayNum = 1; dayNum <= daysCount; dayNum++) {
      const d = new Date(currentYear, currentMonth, dayNum);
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
  }, [activeCustomersList, salesHistory]);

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

  // -- PUBLIC SITE DAILY VISITS METRICS --
  const filteredVisitsData = publicVisits;
  const todayVisits = publicVisits.find(item => item.isToday)?.visits || 0;
  const totalVisitsInPeriod = filteredVisitsData.reduce((sum, item) => sum + (item.visits || 0), 0);
  const avgVisitsPerDay = filteredVisitsData.length > 0 ? Math.round(totalVisitsInPeriod / filteredVisitsData.length) : 0;
  
  const peakVisitsDay = filteredVisitsData.length > 0 
    ? filteredVisitsData.reduce((max, item) => (item.visits || 0) > (max.visits || 0) ? item : max, filteredVisitsData[0])
    : { displayDate: '-', visits: 0 };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col space-y-2 overflow-hidden text-slate-100">
      
      {/* Top Header Control Strip */}
      <div className="relative z-20 bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-2 sm:p-2.5 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
        
        {/* Left: Title & Live indicator */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500/20 to-indigo-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0 shadow-inner">
            <LayoutDashboard className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white tracking-wider uppercase flex items-center gap-2">
              <span>Store Performance & Analytics</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/25">Live Feed</span>
            </h2>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Real-time revenue, repair pipeline, customer dues, and financial growth metrics
            </p>
          </div>
        </div>

        {/* Right: Actions & Sync Status */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800/80 rounded-xl px-3 py-1.5 shadow-sm">
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse"></span>
            )}
            <span className="text-[10px] font-bold text-slate-300 font-mono">
              {loading ? 'SYNCING...' : (lastRefreshed ? `SYNCED: ${formatDistanceToNow(new Date(lastRefreshed), { addSuffix: true }).toUpperCase()}` : 'SYNCED: JUST NOW')}
            </span>
          </div>
          <button
            onClick={handleManualRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 transition-all cursor-pointer shadow-sm disabled:opacity-50"
            title="Sync all data from Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh Data</span>
          </button>
        </div>
      </div>

      {/* Main Dashboard Scrollable Canvas */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-1 pb-16">
        
        {/* SUMMARY FILTER PILLS STRIP */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-1 px-0.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(56,189,248,0.8)] animate-pulse"></span>
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-300">Performance Summary</span>
          </div>

          {/* Timeframe Pill Buttons */}
          <div className="flex items-center bg-[#071326] p-0.5 rounded-xl border border-slate-800/90 shadow-sm">
            {summaryFilterOptions.map(opt => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSummaryTimeFilter(opt.key)}
                className={`px-2.5 sm:px-3 py-1 text-[10px] sm:text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  summaryTimeFilter === opt.key 
                    ? 'bg-sky-500 text-slate-950 font-black shadow-md' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 5 DYNAMIC SUMMARY TILES (MATCHING LOWER WIDGET THEME) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 lg:gap-3 mb-3.5">
          
          {/* Tile 1: Total Sales (with dynamic target exceed state) */}
          <div
            className={`relative overflow-hidden rounded-2xl p-3.5 sm:p-4 shadow-xl border transition-all duration-300 flex flex-col justify-between ${
              isTargetExceeded
                ? 'bg-gradient-to-br from-[#062024] via-[#071626] to-[#071326] border-emerald-500/40 shadow-emerald-500/10'
                : 'bg-[#071326] border-slate-800/90 hover:border-slate-700/80'
            }`}
          >
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isTargetExceeded ? 'bg-emerald-400 animate-pulse' : 'bg-sky-400'}`}></span>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Total Sales
                </span>
              </div>
              <div className={`px-2 py-0.5 rounded-full border text-[10px] font-black font-mono shadow-xs flex items-center gap-1 ${
                isTargetExceeded
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-sky-500/10 border-sky-500/30 text-sky-400'
              }`}>
                {isTargetExceeded && <span>🎯</span>}
                <span>{rawSalesProgressPercent}%</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-1 my-1">
              <h4 className={`text-lg sm:text-xl font-black font-mono tracking-tight ${
                isTargetExceeded ? 'text-emerald-300' : 'text-white'
              }`}>
                Rs. {summarySalesTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h4>
              <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 whitespace-nowrap">
                {summaryBillCount} Bills
              </span>
            </div>

            {/* Compact Progress Bar against dynamic target (daily 1000, week 5000, month 20000) */}
            <div className="mt-2 pt-1.5 border-t border-slate-800/80">
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                <span>{activeFilterObj.targetLabel}</span>
                {isTargetExceeded ? (
                  <span className="text-emerald-400 font-bold">
                    +Rs. {targetSurplus.toLocaleString('en-US', { maximumFractionDigits: 0 })} Exceeded
                  </span>
                ) : (
                  <span>{salesProgressPercent}%</span>
                )}
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    isTargetExceeded 
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_8px_rgba(52,211,153,0.5)]' 
                      : 'bg-sky-500'
                  }`}
                  style={{ width: `${salesProgressPercent}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Tile 2: Total Dues (Matching lower widgets theme) */}
          <div
            className="relative overflow-hidden rounded-2xl bg-[#071326] border border-slate-800/90 hover:border-slate-700/80 p-3.5 sm:p-4 shadow-xl flex flex-col justify-between transition-all"
          >
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Total Dues
                </span>
              </div>
              <div className="w-6 h-6 rounded-full border border-amber-500/30 bg-amber-500/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-1 my-1">
              <h4 className="text-lg sm:text-xl font-black font-mono tracking-tight text-white">
                Rs. {summaryDuesTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h4>
              <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 whitespace-nowrap">
                {summaryDuesCustomerCount} Debtors
              </span>
            </div>

            <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Customer Ledger</span>
              <span className={`font-bold ${summaryDuesCustomerCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {summaryDuesCustomerCount > 0 ? 'Action Req' : 'Clear'}
              </span>
            </div>
          </div>

          {/* Tile 3: Expenses Sum (Matching lower widgets theme) */}
          <div
            className="relative overflow-hidden rounded-2xl bg-[#071326] border border-slate-800/90 hover:border-slate-700/80 p-3.5 sm:p-4 shadow-xl flex flex-col justify-between transition-all"
          >
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Expenses
                </span>
              </div>
              <div className="w-6 h-6 rounded-full border border-rose-500/30 bg-rose-500/10 flex items-center justify-center shrink-0">
                <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-1 my-1">
              <h4 className="text-lg sm:text-xl font-black font-mono tracking-tight text-white">
                Rs. {summaryExpensesTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h4>
              <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/25 text-rose-300 whitespace-nowrap">
                {summaryExpensesCount} Bills
              </span>
            </div>

            <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>{activeFilterObj.label} Expenses</span>
              <span className="font-bold text-rose-400">
                {summarySalesTotal > 0 ? `${Math.round((summaryExpensesTotal / summarySalesTotal) * 100)}% of Sales` : '0%'}
              </span>
            </div>
          </div>

          {/* Tile 4: True Net Profit (Expense-Based Model) */}
          <div
            className="relative overflow-hidden rounded-2xl bg-[#071326] border border-slate-800/90 hover:border-slate-700/80 p-3.5 sm:p-4 shadow-xl flex flex-col justify-between transition-all"
          >
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${summaryIncomeTotal >= 0 ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  True Net Profit
                </span>
              </div>
              <div className={`px-2 py-0.5 rounded-full border text-[10px] font-black font-mono ${
                summaryIncomeTotal >= 0
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}>
                {summaryProfitMargin}%
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-1 my-1">
              <h4 className={`text-lg sm:text-xl font-black font-mono tracking-tight ${summaryIncomeTotal >= 0 ? 'text-white' : 'text-rose-400'}`}>
                Rs. {summaryIncomeTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h4>
              <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded border whitespace-nowrap ${
                summaryIncomeTotal >= 0
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
              }`}>
                Margin: {summaryProfitMargin}%
              </span>
            </div>

            <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>{activeFilterObj.label} Net</span>
              <span className={`font-bold ${summaryIncomeTotal >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {summaryDirectCostTotal > 0 ? 'Gross − Expenses' : 'Sales − Expenses'}
              </span>
            </div>
          </div>

          {/* Tile 5: Message Summary (Total Unread & Today New Messages) */}
          <div
            onClick={() => setActiveTab && setActiveTab('inquiries')}
            className="relative overflow-hidden rounded-2xl bg-[#071326] border border-slate-800/90 hover:border-sky-500/50 p-3.5 sm:p-4 shadow-xl flex flex-col justify-between transition-all cursor-pointer group/msg"
            title="Click to view all inquiries"
          >
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${unreadInquiriesCount > 0 ? 'bg-cyan-400 animate-ping' : 'bg-slate-500'}`}></span>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Messages / Inquiries
                </span>
              </div>
              <div className="w-6 h-6 rounded-full border border-sky-500/30 bg-sky-500/10 flex items-center justify-center shrink-0 group-hover/msg:scale-110 transition-transform">
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-1 my-1">
              <h4 className="text-lg sm:text-xl font-black font-mono tracking-tight text-white flex items-baseline gap-1">
                <span>{unreadInquiriesCount}</span>
                <span className="text-xs text-slate-400 font-sans font-semibold">Unread</span>
              </h4>
              <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded border whitespace-nowrap ${
                todayNewInquiriesCount > 0
                  ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}>
                Today: {todayNewInquiriesCount} New
              </span>
            </div>

            <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono group-hover/msg:text-sky-300 transition-colors">
              <span>Customer Inquiries</span>
              <span className="font-bold flex items-center gap-0.5">
                <span>Open</span>
                <ChevronRight className="w-3 h-3 group-hover/msg:translate-x-0.5 transition-transform" />
              </span>
            </div>
          </div>

        </div>

        {/* ROW: SALES VS INCOME (LEFT) & DAILY BILL COUNT (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
          
          {/* Sales vs Income Composed Chart (lg:col-span-8) */}
          <div className="lg:col-span-8 bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col h-[390px] hover:border-slate-700/80 transition-all">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className={`w-2 h-2 rounded-full ${activeRevProfit >= 0 ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
                  <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
                    Sales vs Expenses Analysis
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20 font-bold">
                    {revenueTimeFilter === 'week' ? 'This Week' : revenueTimeFilter === 'lastMonth' ? 'Last Month' : 'This Month'}
                  </span>
                </div>

                {/* Week / Month / Last Month toggle */}
                <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 w-fit">
                  <button 
                    onClick={() => setRevenueTimeFilter('week')}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${revenueTimeFilter === 'week' ? 'bg-sky-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}`}
                  >
                    Week
                  </button>
                  <button 
                    onClick={() => setRevenueTimeFilter('month')}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${revenueTimeFilter === 'month' ? 'bg-sky-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}`}
                  >
                    This Month
                  </button>
                  <button 
                    onClick={() => setRevenueTimeFilter('lastMonth')}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${revenueTimeFilter === 'lastMonth' ? 'bg-sky-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}`}
                  >
                    Last Month
                  </button>
                </div>
              </div>

              {/* Legends & Financial Totals */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 bg-slate-950/80 px-2.5 py-2 rounded-xl border border-slate-800/80 text-[10px] font-mono font-bold">
                <div className="flex items-center gap-1.5 text-sky-400">
                  <div className="w-2.5 h-2.5 rounded-sm bg-sky-400"></div>
                  <span>Sales: Rs {activeRevSales.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </div>
                <div className="flex items-center gap-1.5 text-rose-400 border-l border-slate-800 pl-2 sm:pl-3">
                  <div className="w-2.5 h-2.5 rounded-sm bg-rose-500"></div>
                  <span>Exp: Rs {activeRevExp.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </div>
                <div className={`flex items-center gap-1.5 border-l border-slate-800 pl-2 sm:pl-3 ${activeRevProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  <span>
                    Net: {activeRevProfit < 0 ? '-' : ''}Rs {Math.abs(activeRevProfit).toLocaleString('en-US', { maximumFractionDigits: 0 })} ({activeRevMargin}%)
                  </span>
                </div>
              </div>
            </div>

            {/* Clean Dual-Bar Chart: Daily Sales vs Expenses */}
            <div className="flex-1 min-h-0 w-full mt-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesIncomeChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSalesClear" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.95}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0.35}/>
                    </linearGradient>
                    <linearGradient id="colorExpensesClear" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb7185" stopOpacity={0.95}/>
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0.35}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `Rs ${val >= 1000 ? (val/1000).toFixed(0)+'k' : val}`} />
                  <Tooltip
                    cursor={{ fill: '#0f172a', opacity: 0.5 }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        const dayNet = Number(d.sales || 0) - Number(d.expenses || 0);
                        return (
                          <div className="bg-[#0b182f] border border-slate-700/80 p-3 rounded-xl shadow-2xl min-w-[165px] font-mono text-xs">
                            <p className="text-slate-200 font-black font-sans mb-2 border-b border-slate-800 pb-1.5 flex items-center justify-between gap-3">
                              <span>{d.fullDate}</span>
                              <span className="text-[10px] text-cyan-400 font-mono font-bold">
                                {d.billCount} {d.billCount === 1 ? 'Bill' : 'Bills'}
                              </span>
                            </p>
                            <div className="space-y-1">
                              <div className="flex justify-between items-center gap-4">
                                <span className="text-slate-400">Sales:</span>
                                <span className="text-sky-400 font-black">Rs {Number(d.sales || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                              </div>
                              <div className="flex justify-between items-center gap-4">
                                <span className="text-slate-400">Expenses:</span>
                                <span className="text-rose-400 font-black">Rs {Number(d.expenses || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                              </div>
                              <div className="flex justify-between items-center gap-4 pt-1 border-t border-slate-800">
                                <span className="text-slate-400">Day Net:</span>
                                <span className={`font-black ${dayNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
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
                  {/* Sales Bar */}
                  <Bar dataKey="sales" name="Sales" fill="url(#colorSalesClear)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  {/* Expenses Bar */}
                  <Bar dataKey="expenses" name="Expenses" fill="url(#colorExpensesClear)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right: Daily Bill Count Chart (lg:col-span-4) */}
          <div className="lg:col-span-4 bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col h-[390px] hover:border-slate-700/80 transition-all">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-cyan-500/10 rounded-xl border border-cyan-500/20 text-cyan-400">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
                    Daily Bill Count
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">Daily transaction volume</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Bills</span>
                <span className="text-sm font-black text-cyan-400 font-mono">{totalBillsInPeriod} Bills</span>
              </div>
            </div>

            {/* Daily Bars */}
            <div className="flex-1 min-h-0 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesIncomeChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorDailyBills" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.9}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.25}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip 
                    cursor={{ fill: '#0f172a', opacity: 0.5 }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#0b182f] border border-slate-700/80 p-2.5 rounded-xl shadow-xl text-xs font-mono">
                            <p className="text-slate-300 font-bold mb-1 font-sans">{d.fullDate}</p>
                            <p className="text-cyan-400 font-black">{d.billCount} {d.billCount === 1 ? 'Bill' : 'Bills'}</p>
                            <p className="text-[10px] text-emerald-400 font-bold mt-1 pt-1 border-t border-slate-800">
                              Sales: Rs {Number(d.sales || 0).toLocaleString()}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="billCount" name="Bills" radius={[4, 4, 0, 0]} maxBarSize={22}>
                    {salesIncomeChartData.map((entry, index) => (
                      <Cell 
                        key={`cell-bill-${index}`} 
                        fill={entry.isToday ? '#10b981' : 'url(#colorDailyBills)'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Quick Metrics Footer */}
            <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-800/80 text-[10px] font-mono">
              <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-800/60 flex items-center justify-between">
                <span className="text-slate-400">Avg / Day:</span>
                <span className="font-bold text-white">{avgBillsPerDay} Bills</span>
              </div>
              <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-800/60 flex items-center justify-between">
                <span className="text-slate-400">Peak Day:</span>
                <span className="font-bold text-cyan-400">Day {peakBillsDay.date} ({peakBillsDay.billCount})</span>
              </div>
            </div>
          </div>

        </div>

        {/* ROW 3: FAST-MOVING ITEMS, TOP SPENDERS & REVENUE BY CATEGORY */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          
          {/* 1. Fast-Moving Items (Pie / Donut Chart) */}
          <div className="bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col h-[370px] hover:border-slate-700/80 transition-all">
            <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                Fast-Moving Items (Top Sold)
              </span>
              <Zap className="w-4 h-4 text-amber-400" />
            </h3>

            {fastMovingItems.length === 0 ? (
              <p className="text-slate-500 text-xs text-center mt-12">No sales logged for this month</p>
            ) : (
              <div className="flex-1 flex flex-col justify-between">
                {/* Donut Chart */}
                <div className="h-[160px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={fastMovingItems}
                        cx="50%"
                        cy="50%"
                        innerRadius={44}
                        outerRadius={68}
                        paddingAngle={4}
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
                          fill="#f1f5f9" 
                          fontSize={12} 
                          fontWeight="black" 
                        />
                      </Pie>
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0];
                            const share = totalFastMovingQty > 0 ? ((data.value / totalFastMovingQty) * 100).toFixed(1) : 0;
                            return (
                              <div className="bg-[#0b182f] border border-slate-700/80 p-2.5 rounded-xl shadow-xl font-mono text-xs">
                                <p className="text-slate-200 font-bold mb-1 font-sans">{data.name}</p>
                                <p className="font-black" style={{ color: data.payload.fill }}>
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

                {/* Legend List */}
                <div className="space-y-1 max-h-[130px] overflow-y-auto no-scrollbar bg-slate-950/60 p-2 rounded-xl border border-slate-800/60 mt-1">
                  {fastMovingItems.map((item, idx) => {
                    const color = COLORS_EXTENDED[idx % COLORS_EXTENDED.length];
                    const share = totalFastMovingQty > 0 ? ((item.qty / totalFastMovingQty) * 100).toFixed(0) : 0;
                    return (
                      <div key={idx} className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-900/40 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }}></div>
                          <span className="text-slate-300 font-medium truncate">{item.name}</span>
                        </div>
                        <span className="font-black font-mono text-amber-400 shrink-0">
                          {item.qty} <span className="text-[9px] text-slate-500 font-normal">({share}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2. Top Spenders with Line Chart & List View */}
          <div className="bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col h-[370px] hover:border-slate-700/80 transition-all">
            <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                Top Spenders (This Month)
              </span>
              <div className="flex items-center gap-1.5">
                <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setTopSpendersView('both')}
                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded cursor-pointer transition-colors ${
                      topSpendersView === 'both' ? 'bg-emerald-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Chart & List"
                  >
                    Both
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopSpendersView('chart')}
                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded cursor-pointer transition-colors ${
                      topSpendersView === 'chart' ? 'bg-emerald-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Line Chart"
                  >
                    Chart
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopSpendersView('list')}
                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded cursor-pointer transition-colors ${
                      topSpendersView === 'list' ? 'bg-emerald-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Rank List"
                  >
                    List
                  </button>
                </div>
                <Users className="w-4 h-4 text-emerald-400" />
              </div>
            </h3>

            {top5Customers.length === 0 ? (
              <p className="text-slate-500 text-xs text-center mt-12">No customer data yet</p>
            ) : (
              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                {/* Line Chart Section */}
                {(topSpendersView === 'chart' || topSpendersView === 'both') && (
                  <div className={`w-full ${topSpendersView === 'chart' ? 'h-[240px] my-auto' : 'h-[125px] mb-2'}`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={topSpendersChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="topSpenderFillGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="topSpenderStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#10b981" />
                            <stop offset="100%" stopColor="#06b6d4" />
                          </linearGradient>
                        </defs>
                        <XAxis 
                          dataKey="shortLabel" 
                          stroke="#64748b" 
                          fontSize={9} 
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#64748b" 
                          fontSize={9} 
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `Rs ${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
                        />
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const d = payload[0].payload;
                              return (
                                <div className="bg-[#0b182f]/98 backdrop-blur-md border border-emerald-500/40 rounded-xl p-2.5 shadow-2xl text-xs z-50">
                                  <div className="flex items-center gap-1.5 font-bold text-white border-b border-slate-700 pb-1 mb-1">
                                    <span className="text-emerald-400 font-mono text-[10px] bg-emerald-500/20 px-1 rounded">{d.rank}</span>
                                    <span>{d.name}</span>
                                  </div>
                                  <p className="text-emerald-400 font-black font-mono text-xs">
                                    Rs {d.spend.toLocaleString()}
                                  </p>
                                  <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                                    {d.orderCount} Orders this month
                                  </p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="spend" 
                          stroke="url(#topSpenderStrokeGrad)" 
                          strokeWidth={2.5} 
                          fill="url(#topSpenderFillGrad)" 
                          dot={{ r: 3.5, fill: '#10b981', stroke: '#071326', strokeWidth: 1.5 }}
                          activeDot={{ r: 5.5, fill: '#34d399', stroke: '#ffffff', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Ranked List Section */}
                {(topSpendersView === 'list' || topSpendersView === 'both') && (
                  <div className={`overflow-y-auto space-y-1.5 no-scrollbar pr-0.5 ${topSpendersView === 'both' ? 'max-h-[145px]' : 'flex-1'}`}>
                    {top5Customers.map((cust, i) => (
                      <div key={i} className="flex gap-2 items-center p-1.5 sm:p-2 rounded-xl bg-slate-950/60 hover:bg-slate-800/40 transition-all border border-slate-800/80 hover:border-slate-700">
                        <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-black text-[10px] shrink-0 font-mono">
                          #{i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-200 truncate">{cust.name}</p>
                          <p className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                            <ShoppingCart className="w-2.5 h-2.5 text-emerald-400/70" /> {cust.orderCount} Orders
                          </p>
                        </div>
                        <div className="text-[11px] font-black text-emerald-400 whitespace-nowrap bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 font-mono">
                          Rs {cust.totalSpend.toFixed(0)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Revenue By Category Donut */}
          <div className="bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col h-[370px] hover:border-slate-700/80 transition-all">
            <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                Revenue By Category
              </span>
              <PieChartIcon className="w-4 h-4 text-indigo-400" />
            </h3>
            
            <div className="flex-1 flex flex-col justify-between">
              {/* Donut Chart */}
              <div className="h-[160px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {donutChartData.map((entry, index) => (
                        <Cell key={`cell-cat-${index}`} fill={COLORS_EXTENDED[index % COLORS_EXTENDED.length]} />
                      ))}
                      <Label 
                        value={`Rs ${monthSalesTotal >= 1000 ? (monthSalesTotal/1000).toFixed(1)+'k' : monthSalesTotal}`} 
                        position="center" 
                        fill="#f1f5f9" 
                        fontSize={12} 
                        fontWeight="black" 
                      />
                    </Pie>
                    <Tooltip 
                      content={({active, payload}) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-[#0b182f] border border-slate-700/80 p-2.5 rounded-xl shadow-xl font-mono text-xs">
                              <p className="text-slate-300 font-semibold mb-1 font-sans">{payload[0].name}</p>
                              <p className="font-black" style={{ color: payload[0].payload.fill }}>
                                Rs {payload[0].value.toFixed(0)}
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

              {/* Custom Legend */}
              <div className="space-y-1 max-h-[130px] overflow-y-auto no-scrollbar bg-slate-950/60 p-2 rounded-xl border border-slate-800/60 mt-1">
                 {donutChartData.map((entry, idx) => (
                   <div key={idx} className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-900/40 text-[11px]">
                     <div className="flex items-center gap-1.5 min-w-0">
                       <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS_EXTENDED[idx % COLORS_EXTENDED.length] }}></div>
                       <span className="text-slate-300 truncate">{entry.name}</span>
                     </div>
                     <span className="font-mono font-bold text-white shrink-0">Rs {entry.value.toFixed(0)}</span>
                   </div>
                 ))}
              </div>
            </div>
          </div>

        </div>

        {/* ROW 4: PEAK HOURS HEATMAP & DAILY NEW CUSTOMERS (2 COLUMNS) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          
          {/* Column 1: Peak Hours Heatmap (This Month) */}
          <div className="bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col justify-between hover:border-slate-700/80 transition-all h-full">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5 border-b border-slate-800/80 pb-2.5">
              <h3 className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                Peak Hours Heatmap (This Month)
              </h3>
              {peakHourData && peakHourData.revenue > 0 && (
                <div className="px-2 py-0.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[10px] font-mono font-black text-rose-400 flex items-center gap-1 shadow-sm">
                  <span>🔥 {peakHourData.time}</span>
                  <span className="text-rose-300">(Rs {peakHourData.revenue.toLocaleString()})</span>
                </div>
              )}
            </div>

            {/* Hourly Heatmap Bar Chart */}
            <div className="h-[175px] w-full flex-1 min-h-[165px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthHoursData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPeakHeat" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.95}/>
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0.25}/>
                    </linearGradient>
                    <linearGradient id="colorRushBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb7185" stopOpacity={1}/>
                      <stop offset="95%" stopColor="#be123c" stopOpacity={0.7}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="#64748b" fontSize={9} tickMargin={6} axisLine={false} tickLine={false} tickFormatter={(v) => v.replace(':00 ', '')} />
                  <YAxis stroke="#64748b" fontSize={9} tickFormatter={(val) => `Rs ${val >= 1000 ? (val/1000).toFixed(0)+'k' : val}`} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#0f172a', opacity: 0.6 }} 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#0b182f] border border-slate-700/80 p-2.5 rounded-xl shadow-xl font-mono text-xs">
                            <p className="text-slate-300 font-bold mb-1 font-sans">{label}</p>
                            <p className="text-rose-400 font-black">Revenue: Rs {d.revenue.toLocaleString()}</p>
                            <p className="text-slate-400 font-semibold mt-0.5">Orders: {d.orders || 0}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="revenue" name="Revenue" radius={[4, 4, 0, 0]} maxBarSize={28}>
                    {monthHoursData.map((entry, index) => (
                      <Cell 
                        key={`cell-hour-${index}`} 
                        fill={peakHourData && entry.time === peakHourData.time ? 'url(#colorRushBar)' : 'url(#colorPeakHeat)'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Traffic Heat Intensity Ribbon */}
            <div className="mt-2.5 pt-2.5 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono mb-1.5 flex justify-between items-center">
                <span>Traffic Density</span>
                <span className="text-[9px] text-slate-500 font-bold">Low ➔ Rush</span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthHoursData.map((h, i) => {
                  const ratio = maxHourRevenue > 0 ? (h.revenue / maxHourRevenue) : 0;
                  let heatClass = 'bg-slate-900 text-slate-500 border-slate-800';
                  if (ratio > 0.75) heatClass = 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.2)] font-bold';
                  else if (ratio > 0.4) heatClass = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
                  else if (ratio > 0.15) heatClass = 'bg-sky-500/15 text-sky-300 border-sky-500/30';

                  return (
                    <div key={i} className={`p-1 rounded-lg border text-center transition-all ${heatClass}`}>
                      <p className="text-[8px] font-mono leading-tight">{h.time.split(' ')[0]}</p>
                      <p className="text-[8px] font-black mt-0.5">{ratio > 0 ? `${(ratio * 100).toFixed(0)}%` : '0%'}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: Daily New Customers Acquisition (Simple This Month Chart) */}
          <DailyNewCustomersWidget
            dailyCustomersData={dailyCustomersData}
            todayNewCount={todayNewCustomersCount}
            totalNewInPeriod={totalNewCustomersInPeriod}
            avgNewPerDay={avgNewCustomersPerDay}
            peakNewDay={peakNewCustomersDay}
            recentNewCustomers={recentNewCustomers}
            setActiveTab={setActiveTab}
          />

        </div>

        {/* ROW 5: MONTHLY OVERVIEW & BEST DAY OF THE WEEK */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">

          {/* Left (lg:col-span-7): Combined Monthly Financials & Sales/Bills Chart */}
          <div className="lg:col-span-7 bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col justify-between hover:border-slate-700/80 transition-all h-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-800/80 pb-2.5">
              <div>
                <h3 className="text-xs sm:text-sm font-black text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                  Monthly Overview ({currentYear})
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono text-slate-400">
                  <span>Sales: <strong className="text-sky-400 font-bold">Rs {yearSalesTotal >= 1000 ? (yearSalesTotal/1000).toFixed(1)+'k' : yearSalesTotal}</strong></span>
                  <span>•</span>
                  <span>Bills: <strong className="text-amber-400 font-bold">{yearBillsTotal}</strong></span>
                  <span>•</span>
                  <span>
                    Net: <strong className={`${yearNetIncomeTotal >= 0 ? 'text-emerald-400' : 'text-rose-400'} font-bold`}>
                      {yearNetIncomeTotal < 0 ? '-' : ''}Rs {Math.abs(yearNetIncomeTotal) >= 1000 ? (Math.abs(yearNetIncomeTotal)/1000).toFixed(1)+'k' : Math.abs(yearNetIncomeTotal)}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Legends */}
              <div className="flex flex-wrap items-center gap-2.5 text-[9px] font-black uppercase font-mono">
                <div className="flex items-center gap-1 text-sky-400"><div className="w-2 h-2 rounded-full bg-sky-400"></div> Sales</div>
                <div className="flex items-center gap-1 text-blue-400"><div className="w-2 h-2 rounded-full bg-blue-500"></div> POS</div>
                <div className="flex items-center gap-1 text-teal-400"><div className="w-2 h-2 rounded-full bg-teal-500"></div> Repair</div>
                <div className="flex items-center gap-1 text-rose-400"><div className="w-2 h-2 rounded-full bg-rose-500"></div> Exp</div>
                <div className="flex items-center gap-1 text-amber-400"><div className="w-2.5 h-0.5 bg-amber-400"></div> Bills</div>
              </div>
            </div>

            <div className="flex-1 w-full min-h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={combinedMonthlyData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickMargin={6} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" stroke="#64748b" fontSize={10} tickFormatter={(val) => `Rs ${val >= 1000 ? (val/1000).toFixed(0)+'k' : val}`} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={10} tickFormatter={(val) => `${val}`} axisLine={false} tickLine={false} width={24} />
                  <Tooltip cursor={{fill: '#0f172a', opacity: 0.6}} content={<CustomTooltip />} />
                  <Bar yAxisId="left" dataKey="sales" name="Sales" fill="#38bdf8" fillOpacity={0.85} radius={[3, 3, 0, 0]} maxBarSize={14} />
                  <Bar yAxisId="left" dataKey="posIncome" name="POS Income" fill="#3b82f6" radius={[2, 2, 0, 0]} stackId="a" maxBarSize={14} />
                  <Bar yAxisId="left" dataKey="repairProfit" name="Repair Profit" fill="#14b8a6" radius={[2, 2, 0, 0]} stackId="a" maxBarSize={14} />
                  <Bar yAxisId="left" dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} maxBarSize={14} />
                  <Line yAxisId="right" type="monotone" dataKey="bills" name="Bills Count" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3, fill: '#f59e0b', stroke: '#071326', strokeWidth: 1.5 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right (lg:col-span-5): Best Day of the Week Ranking List (No Bar Chart) */}
          <div className="lg:col-span-5 h-full">
            <BestDayOfWeekWidget
              weekdayData={bestDayAnalytics.weekdayData}
              bestDay={bestDayAnalytics.bestDay}
              quietestDay={bestDayAnalytics.quietestDay}
              totalWindowSales={bestDayAnalytics.totalWindowSales}
              totalWindowBills={bestDayAnalytics.totalWindowBills}
              bestDayPeriod={bestDayPeriod}
              setBestDayPeriod={setBestDayPeriod}
              bestDayMetric={bestDayMetric}
              setBestDayMetric={setBestDayMetric}
            />
          </div>

        </div>

        {/* ROW 6: CATEGORY BREAKDOWN COMPARISON (FULL WIDTH) */}
        <div className="w-full mb-4">
          <div className="w-full bg-[#071326] border border-slate-800/80 rounded-2xl p-5 shadow-xl flex flex-col hover:border-slate-700/80 transition-all">
            <div className="flex justify-between items-center mb-4 border-b border-slate-800/80 pb-3">
              <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-indigo-400" /> Income Breakdown Comparison
              </h3>
              <div className="flex gap-4 text-xs font-semibold">
                <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]"><div className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></div> This Month</div>
                <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]"><div className="w-2.5 h-2.5 rounded-sm bg-slate-500"></div> Last Month</div>
              </div>
            </div>
            
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={categoryComparisonData} margin={{ top: 10, right: 30, left: 30, bottom: 0 }} barSize={12}>
                  <XAxis type="number" stroke="#64748b" fontSize={10} tickFormatter={(val) => `Rs ${val}`} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#cbd5e1" fontSize={11} fontWeight="bold" axisLine={false} tickLine={false} width={110} />
                  <Tooltip cursor={{fill: '#0f172a'}} content={<BarCustomTooltip />} />
                  {uniqueServices.map((serviceName, idx) => {
                    const color = COLORS_EXTENDED[idx % COLORS_EXTENDED.length];
                    return (
                      <React.Fragment key={idx}>
                        <Bar dataKey={`${serviceName}_thisMonth`} stackId="thisMonth" name={`${serviceName} (This Month)`} fill={color} />
                        <Bar dataKey={`${serviceName}_lastMonth`} stackId="lastMonth" name={`${serviceName} (Last Month)`} fill={color} fillOpacity={0.4} />
                      </React.Fragment>
                    );
                  })}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-2.5 pl-2">Category</th>
                    <th className="pb-2.5 text-right">This Month</th>
                    <th className="pb-2.5 text-right">Last Month</th>
                    <th className="pb-2.5 text-right pr-2">Growth</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {categoryComparisonData.map((cat, idx) => {
                    const growth = cat.lastMonth > 0 ? ((cat.thisMonth - cat.lastMonth) / cat.lastMonth) * 100 : (cat.thisMonth > 0 ? 100 : 0);
                    const isPositive = growth > 0;
                    const isExpanded = expandedCats[cat.name];
                    
                    return (
                      <React.Fragment key={idx}>
                        <tr className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors cursor-pointer" onClick={() => toggleCat(cat.name)}>
                          <td className="py-2.5 pl-2 font-semibold text-slate-200 flex items-center gap-2">
                            {isExpanded ? <ChevronDown className="w-4 h-4 text-cyan-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                            {cat.name}
                          </td>
                          <td className="py-2.5 text-right text-emerald-400 font-bold font-mono">Rs {cat.thisMonth.toFixed(0)}</td>
                          <td className="py-2.5 text-right text-slate-400 font-semibold font-mono">Rs {cat.lastMonth.toFixed(0)}</td>
                          <td className="py-2.5 text-right pr-2 font-mono">
                            {growth !== 0 ? (
                              <span className={`inline-flex items-center gap-1 font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {isPositive ? '+' : ''}{growth.toFixed(1)}%
                              </span>
                            ) : (
                              <span className="text-slate-500 font-bold">-</span>
                            )}
                          </td>
                        </tr>
                        {isExpanded && cat.itemsList && cat.itemsList.map((item, itemIdx) => {
                           const itemGrowth = item.lastMonth > 0 ? ((item.thisMonth - item.lastMonth) / item.lastMonth) * 100 : (item.thisMonth > 0 ? 100 : 0);
                           const isItemPos = itemGrowth > 0;
                           return (
                             <tr key={`${idx}-${itemIdx}`} className="bg-slate-950/60 border-b border-slate-800/40 text-xs">
                               <td className="py-2 pl-10 font-medium text-slate-300 border-l-2 border-cyan-500/60">{item.name}</td>
                               <td className="py-2 text-right text-emerald-400/90 font-mono">Rs {item.thisMonth.toFixed(0)}</td>
                               <td className="py-2 text-right text-slate-400 font-mono">Rs {item.lastMonth.toFixed(0)}</td>
                               <td className="py-2 text-right pr-2 font-mono">
                                  {itemGrowth !== 0 ? (
                                    <span className={isItemPos ? 'text-emerald-400' : 'text-rose-400'}>
                                      {isItemPos ? '+' : ''}{itemGrowth.toFixed(1)}%
                                    </span>
                                  ) : (
                                    <span className="text-slate-600">-</span>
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
                      <td colSpan="4" className="text-center text-slate-500 py-6 text-sm">No comparison data available</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ROW 7: PUBLIC SITE DAILY VISIT COUNTS (EXTERNAL TRAFFIC) */}
        <PublicVisitsWidget
          filteredVisitsData={filteredVisitsData}
          visitsTimeFilter={visitsTimeFilter}
          setVisitsTimeFilter={setVisitsTimeFilter}
          todayVisits={todayVisits}
          totalVisitsInPeriod={totalVisitsInPeriod}
          avgVisitsPerDay={avgVisitsPerDay}
          peakVisitsDay={peakVisitsDay}
        />

      </div> {/* Scrollable container end */}
    </div>
  );
}
