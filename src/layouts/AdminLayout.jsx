import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { parseTimestamp, getSaleTodayValue } from '../utils/helpers';
import {
  LayoutDashboard,
  ShoppingCart,
  LogOut,
  Wrench,
  Users,
  Wallet,
  RefreshCw,
  Package,
  Settings,
  ChevronRight,
  BarChart3,
  Calculator,
  Bell,
  Menu,
  ChevronDown,
  Plus,
  MessageSquare,
  Receipt,
  Clock,
  Trash2,
  CheckCircle2,
  Check,
  Search,
  LayoutGrid,
  Info,
  Gem,
  X,
  ExternalLink,
  MoreVertical,
  Send
} from 'lucide-react';
import CalculatorDropdown from '../components/common/CalculatorDropdown';
import WhatsAppIcon from '../components/common/WhatsAppIcon';
const SendSmsBillModal = lazy(() => import('../components/common/SendSmsBillModal'));
import {
  buildDueReminderSms,
  buildPendingOrderReadySms,
  validateTextLkPhone
} from '../services/smsService';
import { Button } from '../components/ui';
import { pendingOrderService, settingsService, customerService } from '../services/supabaseService';
import { readStoredAppearance, applyAppearanceTheme } from '../utils/appearanceTheme';
import { notify } from '../utils/toast';
import { APP_VERSION, VERSION_INFO } from '../config/version';

export default function AdminLayout({
  children,
  activeTab,
  setActiveTab,
  isAdmin,
  isSidebarOpen,
  setIsSidebarOpen,
  handleLogout,
  user,
  todaySalesSum = 0,
  todaySalesList = [],
  customersList = [],
  totalPendingDues = 0,
  pendingOrders = [],
  setShowPendingOrdersModal,
  inquiries = [],
  newInquiriesCount = 0,
  onMarkAllInquiriesRead,
  smartAlerts = [],
  overdueDebtors = [],
  duesUnreadCount = 0,
  onDismissSmartAlert,
  onMarkAllSmartAlertsRead,
  onSendDueWhatsApp
}) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isTodaySalesOpen, setIsTodaySalesOpen] = useState(false);
  const [isPendingSalesOpen, setIsPendingSalesOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifFilterTab, setNotifFilterTab] = useState('all'); // 'all' | 'dues' | 'alerts' | 'inbox'
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState('');
  const [isAppsGridOpen, setIsAppsGridOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [smsDueDebtor, setSmsDueDebtor] = useState(null);
  const [smsTodaySale, setSmsTodaySale] = useState(null); // { sale, phone, options }
  const [notifActionMenu, setNotifActionMenu] = useState(null); // { debtor, top, bottom, right, openUp }
  const [isRepairsOpen, setIsRepairsOpen] = useState(() => activeTab === 'repairs');
  const [repairSubView, setRepairSubView] = useState('list'); // 'list' | 'intake' | 'diagnostics'
  const [isReportsOpen, setIsReportsOpen] = useState(() => activeTab === 'history' || activeTab === 'reports');
  const [isCustomersOpen, setIsCustomersOpen] = useState(() => activeTab === 'customers');
  const [customerSubView, setCustomerSubView] = useState('dues'); // 'dues' | 'all'
  const [isSmsOpen, setIsSmsOpen] = useState(() => activeTab === 'sms');
  const [smsSubView, setSmsSubView] = useState('bulk'); // 'bulk' | 'templates' | 'logs'

  const dropdownRef = useRef(null);
  const calculatorRef = useRef(null);
  const todaySalesDropdownRef = useRef(null);
  const pendingSalesDropdownRef = useRef(null);
  const notificationsRef = useRef(null);
  const notifActionMenuRef = useRef(null);
  const searchRef = useRef(null);
  const appsGridRef = useRef(null);

  const pendingSalesSum = (pendingOrders || []).reduce((acc, curr) => {
    const subTotal = Number(curr.totalAmount || curr.total_amount) || 0;
    const disc = Math.max(0, Number(curr.discount || 0));
    return acc + Math.max(0, subTotal - disc);
  }, 0);

  const newInquiries = (inquiries || []).filter(i => i.status === 'new');
  const [readPendingIds, setReadPendingIds] = useState(() => {
    try {
      const key = `desh_notif_read_pending_${format(new Date(), 'yyyy-MM-dd')}`;
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const visibleOverdueDebtors = duesUnreadCount > 0 ? overdueDebtors : [];
  const visiblePendingNotifications = (pendingOrders || []).filter(
    (order) => !readPendingIds.includes(String(order.id || order.note || ''))
  );
  const unreadSmartCount = (smartAlerts || []).filter(a => !a.read).length;
  const totalNotificationsCount =
    newInquiriesCount + visiblePendingNotifications.length + unreadSmartCount + duesUnreadCount;
  const hasClearableNotifications =
    totalNotificationsCount > 0 || (smartAlerts || []).length > 0;

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (calculatorRef.current && !calculatorRef.current.contains(event.target)) {
        setIsCalculatorOpen(false);
      }
      if (todaySalesDropdownRef.current && !todaySalesDropdownRef.current.contains(event.target)) {
        setIsTodaySalesOpen(false);
      }
      if (pendingSalesDropdownRef.current && !pendingSalesDropdownRef.current.contains(event.target)) {
        setIsPendingSalesOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
        setNotifActionMenu(null);
      } else if (notifActionMenuRef.current && !notifActionMenuRef.current.contains(event.target)) {
        setNotifActionMenu(null);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
      if (appsGridRef.current && !appsGridRef.current.contains(event.target)) {
        setIsAppsGridOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    applyAppearanceTheme(readStoredAppearance(), false);
    let active = true;
    settingsService
      .getSetting('appearance_theme')
      .then((saved) => {
        if (active && saved && (saved.sidebarColor || saved.buttonColor)) {
          applyAppearanceTheme(saved, true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncRepairView = (e) => {
      if (e?.detail?.view) setRepairSubView(e.detail.view);
    };
    const syncCustomerView = (e) => {
      if (e?.detail?.tab) setCustomerSubView(e.detail.tab);
    };
    const syncSmsView = (e) => {
      if (e?.detail?.tab) setSmsSubView(e.detail.tab);
    };
    window.addEventListener('repairs-view-sync', syncRepairView);
    window.addEventListener('customers-view-sync', syncCustomerView);
    window.addEventListener('sms-view-sync', syncSmsView);
    return () => {
      window.removeEventListener('repairs-view-sync', syncRepairView);
      window.removeEventListener('customers-view-sync', syncCustomerView);
      window.removeEventListener('sms-view-sync', syncSmsView);
    };
  }, []);

  const openPendingOrderReadySms = (order) => {
    const pendingCustName = (order?.customerName || order?.note || 'Valued Customer').trim();
    const matchedPhone =
      order?.phone ||
      customersList.find(
        (c) =>
          (order?.customerId && c.id === order.customerId) ||
          (c.name && c.name.trim().toLowerCase() === pendingCustName.toLowerCase())
      )?.phone ||
      '';
    const orderItems = order?.items || order?.cartItems || [];
    const subTotal = Number(order?.totalAmount || order?.total_amount || 0);
    const discountAmt = Math.max(0, Number(order?.discount || 0));
    const totalAmt = Math.max(0, subTotal - discountAmt);

    setIsPendingSalesOpen(false);
    setIsNotificationsOpen(false);
    setSmsTodaySale({
      sale: {
        id: order?.id,
        timestamp: order?.timestamp || order?.createdAt || new Date(),
        customerId: order?.customerId || null,
        customerName: pendingCustName,
        customerPhone: matchedPhone,
        cartItems: orderItems,
        discount: discountAmt,
        amount: totalAmt,
        grandTotal: totalAmt,
        advancePaid: 0,
        balanceDue: totalAmt,
        paymentStatus: 'PAYMENT PENDING',
        paymentMethod: 'Pending Sale',
        isCredit: true
      },
      phone: matchedPhone,
      presetMessage: buildPendingOrderReadySms({
        customerName: pendingCustName,
        items: orderItems,
        discount: discountAmt,
        total: totalAmt
      }),
      modalTitle: 'Send Order Ready SMS',
      modalSubtitle:
        discountAmt > 0
          ? `${pendingCustName} • Disc: -Rs. ${discountAmt.toLocaleString()} • Total: Rs. ${totalAmt.toLocaleString()}`
          : `${pendingCustName} • Total: Rs. ${totalAmt.toLocaleString()}`,
      messageLabel: 'Order Ready Message',
      submitLabel: !matchedPhone ? 'Save & Send SMS' : 'Send Ready SMS',
      options: {}
    });
  };

  const handleHardRefresh = async () => {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(key => caches.delete(key)));
    }
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.unregister();
      }
    }
    window.location.reload(true);
  };

  const [prevActiveTab, setPrevActiveTab] = useState(activeTab);
  if (activeTab !== prevActiveTab) {
    setPrevActiveTab(activeTab);
    if ((activeTab === 'history' || activeTab === 'reports') && !isReportsOpen) {
      setIsReportsOpen(true);
    }
    if (activeTab === 'repairs' && !isRepairsOpen) {
      setIsRepairsOpen(true);
    }
    if (activeTab === 'customers' && !isCustomersOpen) {
      setIsCustomersOpen(true);
    }
    if (activeTab === 'sms' && !isSmsOpen) {
      setIsSmsOpen(true);
    }
  }

  const navigateToRepairView = (view) => {
    setRepairSubView(view);
    setActiveTab('repairs');
    setIsRepairsOpen(true);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('repairs-navigate', { detail: { view } }));
    }, 30);
    if (window.innerWidth < 640) setIsSidebarOpen(false);
  };

  const navigateToCustomerView = (tab) => {
    try {
      sessionStorage.setItem('desh_pending_customer_tab', tab);
    } catch {
      // Ignore storage errors
    }
    setCustomerSubView(tab);
    setActiveTab('customers');
    setIsCustomersOpen(true);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('customers-navigate', { detail: { tab } }));
    }, 30);
    if (window.innerWidth < 640) setIsSidebarOpen(false);
  };

  const navigateToSmsView = (tab) => {
    try {
      sessionStorage.setItem('desh_pending_sms_tab', tab);
    } catch {
      // Ignore storage errors
    }
    setSmsSubView(tab);
    setActiveTab('sms');
    setIsSmsOpen(true);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('sms-navigate', { detail: { tab } }));
    }, 30);
    if (window.innerWidth < 640) setIsSidebarOpen(false);
  };

  const handleSelectNav = (tabId) => {
    setActiveTab(tabId);
    if (window.innerWidth < 640) setIsSidebarOpen(false);
  };

  const mainNavItems = [
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'Sales / POS', shortLabel: 'POS', icon: ShoppingCart },
    {
      id: 'repairs',
      label: 'Repair Jobs',
      shortLabel: 'Repairs',
      icon: Wrench,
      hasSubNav: true,
      isOpen: isRepairsOpen,
      onToggle: () => {
        setIsRepairsOpen((prev) => !prev);
        if (activeTab !== 'repairs') {
          navigateToRepairView('list');
        }
      },
      subItems: [
        { id: 'repairs:list', label: 'Job List', isActive: activeTab === 'repairs' && repairSubView === 'list', onClick: () => navigateToRepairView('list') },
        { id: 'repairs:intake', label: 'Intake Form', isActive: activeTab === 'repairs' && repairSubView === 'intake', onClick: () => navigateToRepairView('intake') },
        { id: 'repairs:diagnostics', label: 'Diagnostics', isActive: activeTab === 'repairs' && repairSubView === 'diagnostics', onClick: () => navigateToRepairView('diagnostics') }
      ]
    },
    {
      id: 'reports',
      label: 'Reports',
      shortLabel: 'Reports',
      icon: BarChart3,
      hasSubNav: true,
      isOpen: isReportsOpen,
      onToggle: () => {
        setIsReportsOpen((prev) => !prev);
        if (activeTab !== 'history' && activeTab !== 'reports') {
          handleSelectNav('history');
        }
      },
      subItems: [
        { id: 'history', label: 'Sales Report', isActive: activeTab === 'history', onClick: () => handleSelectNav('history') },
        { id: 'reports', label: 'Customer Report', isActive: activeTab === 'reports', onClick: () => handleSelectNav('reports') }
      ]
    }
  ];

  const optionalNavItems = [
    ...(isAdmin ? [{ id: 'items', label: 'Products', icon: Package }] : []),
    {
      id: 'customers',
      label: 'Customers',
      shortLabel: 'Customers',
      icon: Users,
      hasSubNav: true,
      isOpen: isCustomersOpen,
      onToggle: () => {
        setIsCustomersOpen((prev) => !prev);
        if (activeTab !== 'customers') {
          navigateToCustomerView(customerSubView || 'dues');
        }
      },
      subItems: [
        {
          id: 'customers:dues',
          label: 'Dues',
          isActive: activeTab === 'customers' && customerSubView === 'dues',
          onClick: () => navigateToCustomerView('dues')
        },
        {
          id: 'customers:all',
          label: 'Customer Directory',
          isActive: activeTab === 'customers' && customerSubView === 'all',
          onClick: () => navigateToCustomerView('all')
        }
      ]
    },
    { id: 'expenses', label: 'Expenses', icon: Wallet },
    { id: 'inquiries', label: 'Messages', icon: MessageSquare },
    {
      id: 'sms',
      label: 'SMS',
      shortLabel: 'SMS',
      icon: Send,
      hasSubNav: true,
      isOpen: isSmsOpen,
      onToggle: () => {
        setIsSmsOpen((prev) => !prev);
        if (activeTab !== 'sms') {
          navigateToSmsView(smsSubView || 'bulk');
        }
      },
      subItems: [
        {
          id: 'sms:bulk',
          label: 'Bulk SMS',
          isActive: activeTab === 'sms' && smsSubView === 'bulk',
          onClick: () => navigateToSmsView('bulk')
        },
        {
          id: 'sms:templates',
          label: 'SMS Templates',
          isActive: activeTab === 'sms' && smsSubView === 'templates',
          onClick: () => navigateToSmsView('templates')
        },
        {
          id: 'sms:logs',
          label: 'Recent SMS Logs',
          isActive: activeTab === 'sms' && smsSubView === 'logs',
          onClick: () => navigateToSmsView('logs')
        }
      ]
    }
  ];

  const getBreadcrumbs = () => {
    switch (activeTab) {
      case 'dashboard':
        return { section: 'Dashboard', page: 'Overview' };
      case 'repairs':
        return {
          section: 'Repair Management',
          page: repairSubView === 'intake' ? 'Intake Form' : repairSubView === 'diagnostics' ? 'Diagnostics' : 'Job List'
        };
      case 'pos':
        return { section: 'Sales Management', page: 'Point of Sale' };
      case 'history':
        return { section: 'Reports', page: 'Sales Report' };
      case 'reports':
        return { section: 'Reports', page: 'Customer Analytics' };
      case 'items':
        return { section: 'Inventory', page: 'Products & Services' };
      case 'customers':
        return {
          section: 'Customers',
          page: customerSubView === 'all' ? 'Customer Directory' : 'Dues'
        };
      case 'expenses':
        return { section: 'Accounting', page: 'Expenses' };
      case 'inquiries':
        return { section: 'Support', page: 'Messages' };
      case 'sms':
        return {
          section: 'SMS Hub',
          page:
            smsSubView === 'templates'
              ? 'SMS Templates'
              : smsSubView === 'logs'
                ? 'Recent SMS Logs'
                : 'Bulk SMS'
        };
      case 'settings':
        return { section: 'Configuration', page: 'Settings' };
      default:
        return { section: 'DESH Hub', page: 'Overview' };
    }
  };

  const breadcrumb = getBreadcrumbs();

  const quickJumpRoutes = [
    { label: 'Dashboard Overview', category: 'Main', action: () => handleSelectNav('dashboard') },
    { label: 'Sales / POS Terminal', category: 'Sales', action: () => handleSelectNav('pos') },
    { label: 'New Repair Job (Intake Form)', category: 'Repairs', action: () => navigateToRepairView('intake') },
    { label: 'Repair Job List', category: 'Repairs', action: () => navigateToRepairView('list') },
    { label: 'Repair Diagnostics Queue', category: 'Repairs', action: () => navigateToRepairView('diagnostics') },
    { label: 'Sales Report & History', category: 'Reports', action: () => handleSelectNav('history') },
    { label: 'Customer Analytics', category: 'Reports', action: () => handleSelectNav('reports') },
    ...(isAdmin ? [{ label: 'Products & Catalog', category: 'Optional', action: () => handleSelectNav('items') }] : []),
    { label: 'Customer Dues & Balances', category: 'Customers', action: () => navigateToCustomerView('dues') },
    { label: 'Customer Directory', category: 'Customers', action: () => navigateToCustomerView('all') },
    { label: 'Shop Expenses', category: 'Optional', action: () => handleSelectNav('expenses') },
    { label: 'Messages & Inquiries', category: 'Optional', action: () => handleSelectNav('inquiries') },
    { label: 'Bulk SMS & Wishes', category: 'SMS', action: () => navigateToSmsView('bulk') },
    { label: 'SMS Templates', category: 'SMS', action: () => navigateToSmsView('templates') },
    { label: 'Recent SMS Logs', category: 'SMS', action: () => navigateToSmsView('logs') },
    { label: 'System Settings', category: 'Optional', action: () => handleSelectNav('settings') }
  ].filter(r => !quickJumpQuery.trim() || r.label.toLowerCase().includes(quickJumpQuery.toLowerCase()));

  const renderSidebarNavItem = (item) => {
    const Icon = item.icon;
    const isItemActive =
      item.id === 'reports'
        ? activeTab === 'history' || activeTab === 'reports'
        : activeTab === item.id;

    return (
      <div key={item.id} className="relative group">
        <button
          type="button"
          onClick={() => {
            if (item.hasSubNav) {
              item.onToggle();
            } else {
              handleSelectNav(item.id);
            }
          }}
          className={`relative w-full flex items-center rounded-lg transition-colors duration-150 cursor-pointer ${
            isSidebarOpen
              ? 'justify-between px-3 py-2 text-xs'
              : 'flex-col justify-center py-2 px-1 text-center'
          } ${
            isItemActive
              ? isSidebarOpen
                ? 'bg-[#3B82F6]/20 text-white font-semibold'
                : 'bg-[#3B82F6]/20 ring-1 ring-[#3B82F6]/40 text-white font-semibold'
              : 'text-[#94A3B8] hover:text-white hover:bg-white/5 font-medium'
          }`}
        >
          {isItemActive && isSidebarOpen && (
            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#3B82F6]" />
          )}

          <div className={`flex items-center ${isSidebarOpen ? 'gap-3' : 'flex-col gap-1 w-full'}`}>
            <div className="relative">
              <Icon className={`w-4 h-4 shrink-0 ${isItemActive ? 'text-[#60A5FA]' : 'text-[#94A3B8] group-hover:text-white'}`} />
              {!isSidebarOpen && item.id === 'inquiries' && newInquiriesCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </div>
            {isSidebarOpen ? (
              <span className="truncate">{item.label}</span>
            ) : (
              <span className="text-[9.5px] font-medium leading-tight truncate w-full px-0.5">
                {item.shortLabel || item.label.split('/')[0]}
              </span>
            )}
          </div>

          {isSidebarOpen && item.id === 'inquiries' && newInquiriesCount > 0 && (
            <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
              {newInquiriesCount}
            </span>
          )}

          {isSidebarOpen && item.hasSubNav && (
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                item.isOpen ? 'rotate-180 text-white' : 'text-[#64748B] group-hover:text-[#94A3B8]'
              }`}
            />
          )}
        </button>

        {!isSidebarOpen && (
          item.hasSubNav ? (
            <div className="absolute left-full top-0 pl-2 hidden group-hover:block z-50">
              <div className="flex flex-col gap-1 bg-[#141B2A] text-[#F8FAFC] text-xs font-semibold p-2 rounded-xl border border-[#2A354D] shadow-2xl whitespace-nowrap w-max min-w-[165px]">
                <div className="text-[10px] uppercase tracking-wider text-[#64748B] px-2 py-1 border-b border-[#1F2A3F]">
                  {item.label}
                </div>
                {item.subItems.map((sub) => (
                  <button
                    type="button"
                    key={sub.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      sub.onClick();
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#1A2234] transition-colors cursor-pointer ${
                      sub.isActive ? 'text-[#60A5FA] bg-[#3B82F6]/15' : 'text-[#CBD5E1]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="absolute left-full top-1/2 -translate-y-1/2 pl-2.5 hidden group-hover:block z-50 pointer-events-none">
              <div className="flex items-center bg-[#141B2A] text-[#F8FAFC] text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#2A354D] shadow-xl whitespace-nowrap w-max">
                <span>{item.label}</span>
              </div>
            </div>
          )
        )}

        {item.hasSubNav && isSidebarOpen && (
          <div
            className={`grid transition-all duration-200 ease-out ${
              item.isOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="pl-7 pr-1 py-0.5 space-y-0.5 border-l border-white/10 ml-5">
                {item.subItems.map((sub) => (
                  <button
                    type="button"
                    key={sub.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      sub.onClick();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors duration-150 cursor-pointer ${
                      sub.isActive
                        ? 'text-white font-semibold bg-[#3B82F6]/15'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/5 font-normal'
                    }`}
                  >
                    <span className="truncate">{sub.label}</span>
                    {sub.isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="desh-admin-shell min-h-screen h-screen flex bg-[#0F1B35] overflow-hidden text-[#F8FAFC] selection:bg-[#3B82F6]/30 selection:text-white print:hidden relative"
      style={{ backgroundColor: 'var(--desh-sidebar-bg, #0F1B35)' }}
    >

      {/* Mobile Drawer Backdrop */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-[1px] z-40 sm:hidden"
        />
      )}

      {/* ======================================================== */}
      {/* LEFT SIDEBAR (Customizable Outer Frame Color)            */}
      {/* ======================================================== */}
      <aside
        style={{ backgroundColor: 'var(--desh-sidebar-bg, #0F1B35)' }}
        className={`fixed inset-y-0 left-0 z-50 sm:relative sm:z-30 bg-[#0F1B35] flex flex-col justify-between shrink-0 transition-all duration-300 select-none ${
          isSidebarOpen
            ? 'translate-x-0 w-60'
            : '-translate-x-full sm:translate-x-0 sm:w-[80px]'
        }`}
      >
        <div className="flex flex-col h-full">

          {/* Sidebar Header */}
          <div className="h-16 flex items-center px-4">
            {isSidebarOpen ? (
              <div className="flex items-center justify-between w-full gap-2">
                <div
                  className="flex items-center gap-2.5 cursor-pointer overflow-hidden group"
                  onClick={() => handleSelectNav('dashboard')}
                  title="Go to Dashboard"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#162544] p-1 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-[#3B82F6]/60 transition-colors">
                    <img src="/pwa-192x192.png" alt="DESH Logo" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-[#F8FAFC] tracking-tight leading-tight truncate">
                      DESH Digital Hub
                    </span>
                    <span className="text-[10px] text-[#94A3B8] font-medium truncate mt-0.5">
                      Computer Repair &amp; POS
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  title="Collapse Sidebar"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="w-full flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(true)}
                  className="group relative w-9 h-9 rounded-lg bg-[#162544] p-1 border border-white/10 hover:border-[#3B82F6]/60 flex items-center justify-center cursor-pointer transition-colors"
                  title="Expand Sidebar"
                >
                  <img
                    src="/pwa-192x192.png"
                    alt="DESH Logo"
                    className="w-full h-full object-contain transition-opacity duration-150 group-hover:opacity-0"
                  />
                  <Menu className="w-4 h-4 text-[#60A5FA] absolute opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
                </button>
              </div>
            )}
          </div>

          {/* Navigation Sections */}
          <nav className={`flex-1 py-3 space-y-6 ${isSidebarOpen ? 'px-3 overflow-y-auto custom-scrollbar' : 'px-1.5 overflow-visible'}`}>

            {/* MAIN */}
            <div>
              {isSidebarOpen && (
                <div className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B] px-3 mb-2">
                  Main
                </div>
              )}
              <div className="space-y-1">
                {mainNavItems.map(renderSidebarNavItem)}
              </div>
            </div>

            {/* OPTIONAL */}
            <div>
              {isSidebarOpen && (
                <div className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B] px-3 mb-2">
                  Optional
                </div>
              )}
              <div className="space-y-1">
                {optionalNavItems.map(renderSidebarNavItem)}
              </div>
            </div>

          </nav>

          {/* Sidebar Footer */}
          <div className="px-4 py-3 border-t border-white/10 space-y-2.5">
            {isSidebarOpen ? (
              <>
                <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                  <span>DESH Digital Hub v{APP_VERSION}</span>
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" title="System Online" />
                </div>

                <div className="flex items-center justify-between pt-1 text-[#94A3B8]">
                  <button
                    type="button"
                    onClick={() => setIsAboutOpen(true)}
                    className="p-1.5 rounded-lg hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    title="About DESH Digital Hub"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => (isAdmin ? handleSelectNav('items') : handleSelectNav('dashboard'))}
                    className="p-1.5 rounded-lg hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    title={isAdmin ? 'Catalog & Pricing' : 'Dashboard'}
                  >
                    <Gem className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectNav('settings')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'settings'
                        ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                        : 'hover:bg-white/10 hover:text-white'
                    }`}
                    title="Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-[#64748B]">
                <span className="text-[9px] font-mono font-medium">v{APP_VERSION}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" title="System Online" />
              </div>
            )}
          </div>

        </div>
      </aside>

      {/* ======================================================== */}
      {/* OUTER NAVY FRAME + NESTED ROUNDED INNER SHELL            */}
      {/* ======================================================== */}
      <div className="flex-1 flex flex-col min-w-0 sm:pt-3 sm:pr-2 sm:pb-2">
        <div className="flex-1 flex flex-col bg-[#0B0F17] sm:rounded-tl-3xl sm:rounded-tr-xl sm:rounded-b-xl border-t border-l border-[#1E293B]/60 overflow-hidden min-w-0">

          {/* Inner Top Navigation Bar */}
          <header className="h-16 px-4 sm:px-6 bg-[#0B0F17] border-b border-[#1E293B] shrink-0 flex items-center justify-between gap-3 sticky top-0 z-50">

            {/* Left: Mobile Trigger, Breadcrumbs & Compact Live Status Pills */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="sm:hidden p-2 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#F8FAFC] cursor-pointer"
                title="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
                <span className="text-[#94A3B8] truncate hidden sm:inline">{breadcrumb.section}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#64748B] shrink-0 hidden sm:inline" />
                <span className="font-semibold text-[#F8FAFC] truncate">{breadcrumb.page}</span>
              </nav>

              {/* Today Sales Quick Stat Pill */}
              <div className="relative hidden xl:block ml-2" ref={todaySalesDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsTodaySalesOpen(!isTodaySalesOpen)}
                  className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#22C55E]/10 hover:bg-[#22C55E]/15 border border-[#22C55E]/25 text-[#4ADE80] transition-colors duration-150 cursor-pointer"
                  title="Click to view today's bills"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
                  <span className="text-[11px] font-mono font-semibold tabular-nums">
                    Today: Rs. {Number(todaySalesSum).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full bg-[#22C55E]/20 text-[10px] font-semibold">
                    {todaySalesList.length} {todaySalesList.length === 1 ? 'Bill' : 'Bills'}
                  </span>
                  <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isTodaySalesOpen ? 'rotate-180' : ''}`} />
                </button>

                {isTodaySalesOpen && (
                  <div className="absolute left-0 mt-2 w-80 sm:w-96 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl overflow-hidden z-50">
                    <div className="p-3.5 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/20 flex items-center justify-center text-[#4ADE80]">
                          <Receipt className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-[#F8FAFC]">Today&apos;s Sales &amp; Bills</h4>
                          <p className="text-[10px] text-[#4ADE80] font-medium">
                            {todaySalesList.length} completed transactions
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-[#64748B]">Today&apos;s Net</p>
                        <p className="text-xs font-bold text-[#4ADE80] font-mono tabular-nums">
                          Rs. {Number(todaySalesSum).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto custom-scrollbar divide-y divide-[#1F2A3F] p-1">
                      {todaySalesList.length === 0 ? (
                        <div className="py-8 text-center text-[#94A3B8]">
                          <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30 text-[#4ADE80]" />
                          <p className="text-xs font-medium">No sales recorded today yet.</p>
                        </div>
                      ) : (
                        todaySalesList.map((sale, idx) => {
                          const timeStr = sale.timestamp
                            ? format(parseTimestamp(sale.timestamp), 'hh:mm a')
                            : '--:--';
                          const matchedCustPhone =
                            sale.customerPhone ||
                            customersList.find(
                              (c) =>
                                (sale.customerId && c.id === sale.customerId) ||
                                (c.name &&
                                  sale.customerName &&
                                  c.name.trim().toLowerCase() === sale.customerName.trim().toLowerCase())
                            )?.phone ||
                            '';
                          const isUtility =
                            Boolean(sale.isUtility) ||
                            Boolean(sale.description && sale.description.toLowerCase().includes('utility bill')) ||
                            Boolean(sale.cartItems && sale.cartItems.some((i) => i.isUtility));

                          return (
                            <div
                              key={sale.id || idx}
                              onClick={() => {
                                setIsTodaySalesOpen(false);
                                handleSelectNav('history');
                              }}
                              className="p-2.5 hover:bg-[#1A2234] rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2 group"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <span className="w-6 h-6 rounded-md bg-[#1A2234] text-[#94A3B8] text-[10px] font-semibold flex items-center justify-center border border-[#2A354D] shrink-0">
                                  #{todaySalesList.length - idx}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                                    {sale.customerName || 'Walk-in Customer'}
                                  </p>
                                  <p className="text-[10px] text-[#64748B]">{timeStr}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <div className="text-right">
                                  <p className="text-xs font-semibold font-mono tabular-nums text-[#F8FAFC]">
                                    Rs. {getSaleTodayValue(sale).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </p>
                                  {sale.isRepair && (
                                    <p className="text-[10px] text-[#64748B] font-mono tabular-nums">
                                      Net Profit &bull; Bill Rs. {Number(sale.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsTodaySalesOpen(false);
                                    setSmsTodaySale({
                                      sale,
                                      phone: matchedCustPhone,
                                      options: { isUtility, isRepair: Boolean(sale.isRepair) }
                                    });
                                  }}
                                  title="Send Paid Bill via SMS"
                                  aria-label="Send Paid Bill via SMS"
                                  className="p-1.5 rounded-md bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/35 text-[#60A5FA] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="p-2 bg-[#0F1521] border-t border-[#1E293B]">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          setIsTodaySalesOpen(false);
                          handleSelectNav('history');
                        }}
                      >
                        <span>View All in Sales History</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Pending Orders Pill */}
              {pendingOrders && pendingOrders.length > 0 && (
                <div className="relative hidden xl:block" ref={pendingSalesDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsPendingSalesOpen(!isPendingSalesOpen)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 text-amber-300 transition-colors cursor-pointer text-[11px] font-mono"
                    title="View held pending sales"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span className="tabular-nums">
                      Pending: Rs. {Number(pendingSalesSum).toLocaleString(undefined, { maximumFractionDigits: 0 })} ({pendingOrders.length})
                    </span>
                  </button>

                  {isPendingSalesOpen && (
                    <div className="absolute left-0 mt-2 w-80 sm:w-96 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl overflow-hidden z-50">
                      <div className="p-3 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-400" />
                          <span className="text-xs font-bold text-[#F8FAFC]">Pending Sales ({pendingOrders.length})</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                          Rs. {Number(pendingSalesSum).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="max-h-72 overflow-y-auto custom-scrollbar divide-y divide-[#1F2A3F] p-1">
                        {pendingOrders.map((order, idx) => {
                          const subTotal = Number(order.totalAmount || order.total_amount || 0);
                          const discountAmt = Math.max(0, Number(order.discount || 0));
                          const totalAmt = Math.max(0, subTotal - discountAmt);

                          return (
                            <div key={order.id || idx} className="p-2.5 hover:bg-[#1A2234] rounded-lg flex items-center justify-between gap-2">
                              <div
                                className="min-w-0 flex-1 cursor-pointer"
                                onClick={() => {
                                  setIsPendingSalesOpen(false);
                                  window.dispatchEvent(new CustomEvent('pos-resume-pending-sale', { detail: order }));
                                  handleSelectNav('pos');
                                }}
                              >
                                <p className="text-xs font-semibold text-[#F8FAFC] truncate">{order.note || 'Held Sale'}</p>
                                <p className="text-[10px] text-[#64748B]">
                                  {(order.items || []).length} items
                                  {discountAmt > 0 ? ` • Disc: -Rs. ${discountAmt.toLocaleString()}` : ''}
                                </p>
                              </div>
                              <span className="text-xs font-mono font-semibold text-amber-300 tabular-nums shrink-0">
                                Rs. {totalAmt.toLocaleString()}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openPendingOrderReadySms(order);
                                }}
                                title="Send Order Ready SMS"
                                aria-label="Send Order Ready SMS"
                                className="p-1.5 rounded-md bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/35 text-[#60A5FA] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  try {
                                    await pendingOrderService.deletePendingOrder(order.id);
                                    notify.success('Pending sale deleted');
                                  } catch {
                                    notify.error('Failed to delete pending sale');
                                  }
                                }}
                                className="p-1 rounded text-[#64748B] hover:text-rose-400 cursor-pointer shrink-0"
                                title="Delete pending sale"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Arrears Pill */}
              {Number(totalPendingDues || 0) > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectNav('customers')}
                  className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 text-rose-400 transition-colors cursor-pointer text-[11px] font-mono tabular-nums"
                  title="View Customer Arrears"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                  <span>Arrears: Rs. {Number(totalPendingDues).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </button>
              )}
            </div>

            {/* Right Controls: Primary Pill CTA, Circular Icons & Profile Pill */}
            <div className="flex items-center justify-end gap-2 shrink-0">

              <a
                href="https://desh.s.gy/docnook"
                target="_blank"
                rel="noopener noreferrer"
                title="Open DocNook (PDF, Print & OCR Tools)"
                className="inline-flex items-center justify-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-[#141B2A] hover:bg-[#1A2234] border border-[#2A354D] hover:border-[#6366F1]/60 text-[#F8FAFC] hover:text-white font-semibold text-xs transition-colors duration-150 shrink-0"
              >
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#6366F1] to-[#4F46E5] flex items-center justify-center shadow-sm shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-white" fill="none">
                    <path
                      d="M7 4.5A2.5 2.5 0 0 1 9.5 2h6.086a1.5 1.5 0 0 1 1.06.44l2.915 2.914a1.5 1.5 0 0 1 .439 1.06V16.5A2.5 2.5 0 0 1 17.5 19h-8A2.5 2.5 0 0 1 7 16.5v-12Z"
                      fill="currentColor"
                    />
                    <path
                      d="M4.5 7.5v10A3.5 3.5 0 0 0 8 21h7"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    <path
                      d="M10.5 8.5h5M10.5 12h5M10.5 15.5h3"
                      stroke="#4F46E5"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span>DocNook</span>
                <ExternalLink className="w-3 h-3 text-[#64748B] hidden md:inline shrink-0" />
              </a>

              <Button
                variant="primary"
                rounded="full"
                size="md"
                icon={Plus}
                onClick={() => navigateToRepairView('intake')}
              >
                <span className="hidden sm:inline">New Repair Job</span>
                <span className="sm:hidden">New Job</span>
              </Button>

              {/* Circular Search / Quick Jump Button */}
              <div className="relative" ref={searchRef}>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen((prev) => !prev)}
                  title="Quick Navigation Search"
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    isSearchOpen
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6] text-[#60A5FA]'
                      : 'bg-[#0F1521] border-[#1E293B] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>

                {isSearchOpen && (
                  <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl overflow-hidden z-50">
                    <div className="p-2.5 border-b border-[#1E293B] bg-[#0F1521]">
                      <input
                        type="text"
                        autoFocus
                        value={quickJumpQuery}
                        onChange={(e) => setQuickJumpQuery(e.target.value)}
                        placeholder="Jump to page or action..."
                        className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
                      />
                    </div>
                    <div className="max-h-64 overflow-y-auto custom-scrollbar divide-y divide-[#1F2A3F]/60 p-1">
                      {quickJumpRoutes.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#64748B]">No matching section</p>
                      ) : (
                        quickJumpRoutes.map((route) => (
                          <button
                            key={route.label}
                            type="button"
                            onClick={() => {
                              route.action();
                              setQuickJumpQuery('');
                              setIsSearchOpen(false);
                            }}
                            className="w-full px-3 py-2 rounded-lg hover:bg-[#1A2234] text-left flex items-center justify-between text-xs cursor-pointer transition-colors"
                          >
                            <span className="font-medium text-[#F8FAFC]">{route.label}</span>
                            <span className="text-[10px] text-[#64748B] font-mono">{route.category}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Circular Notifications Bell */}
              <div className="relative" ref={notificationsRef}>
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  title="Notifications"
                  className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    isNotificationsOpen
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6] text-[#60A5FA]'
                      : 'bg-[#0F1521] border-[#1E293B] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  {totalNotificationsCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 px-1 min-w-[16px] h-[16px] rounded-full bg-[#3B82F6] text-white text-[9px] font-bold flex items-center justify-center">
                      {totalNotificationsCount > 9 ? '9+' : totalNotificationsCount}
                    </span>
                  )}
                </button>

                {isNotificationsOpen && (
                  <div className="absolute right-0 mt-2 w-[340px] sm:w-[420px] rounded-2xl bg-[#141B2A] border border-[#2A354D] shadow-2xl z-50 overflow-hidden text-[#F8FAFC]">
                    <div className="p-3.5 px-4 bg-[#0F1521] border-b border-[#1E293B] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-[#60A5FA]" />
                          <span className="font-bold text-xs text-[#F8FAFC]">Notification Center</span>
                          {totalNotificationsCount > 0 && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold font-mono rounded-full bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                              {totalNotificationsCount}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!hasClearableNotifications}
                          onClick={() => {
                            if (onMarkAllInquiriesRead && newInquiries.length > 0) {
                              onMarkAllInquiriesRead({ silent: true });
                            }
                            if (onMarkAllSmartAlertsRead) onMarkAllSmartAlertsRead();
                            const allPendingIds = Array.from(
                              new Set([
                                ...readPendingIds,
                                ...(pendingOrders || []).map((o) => String(o.id || o.note || '')).filter(Boolean)
                              ])
                            );
                            setReadPendingIds(allPendingIds);
                            try {
                              localStorage.setItem(
                                `desh_notif_read_pending_${format(new Date(), 'yyyy-MM-dd')}`,
                                JSON.stringify(allPendingIds)
                              );
                            } catch {
                              // Ignore storage errors
                            }
                            setNotifActionMenu(null);
                            notify.success('All notifications marked as read & cleared');
                          }}
                          className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1 ${
                            hasClearableNotifications
                              ? 'bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border-[#22C55E]/30 text-[#4ADE80] cursor-pointer'
                              : 'bg-[#141B2A] border-[#1F2A3F] text-[#64748B] opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>Mark all as read</span>
                        </button>
                      </div>

                      {/* Filter Tabs inside Notification Center */}
                      <div className="flex items-center gap-1 bg-[#141B2A] p-0.5 rounded-lg border border-[#1F2A3F]">
                        {[
                          { key: 'all', label: 'All' },
                          { key: 'dues', label: `Dues (${visibleOverdueDebtors.length})` },
                          { key: 'alerts', label: `Daily (${smartAlerts.length})` },
                          { key: 'inbox', label: `Inbox (${newInquiries.length + visiblePendingNotifications.length})` }
                        ].map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setNotifFilterTab(tab.key)}
                            className={`flex-1 py-1 px-1.5 rounded-md text-[10px] font-medium transition-colors cursor-pointer truncate ${
                              notifFilterTab === tab.key
                                ? 'bg-[#3B82F6] text-white font-semibold'
                                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="max-h-[380px] overflow-y-auto custom-scrollbar divide-y divide-[#1F2A3F]">
                      {/* 1. OVERDUE CUSTOMER DUES + WHATSAPP REMINDER BUTTONS */}
                      {(notifFilterTab === 'all' || notifFilterTab === 'dues') && visibleOverdueDebtors.length > 0 && (
                        <div>
                          <div className="px-4 py-1.5 bg-[#0F1521]/70 text-[10px] font-semibold uppercase tracking-wider text-rose-400 flex items-center justify-between">
                            <span>Overdue Customer Dues</span>
                            <span>{visibleOverdueDebtors.length}</span>
                          </div>
                          {visibleOverdueDebtors.map((debtor) => (
                            <div
                              key={debtor.id}
                              className="p-3 px-4 hover:bg-[#1A2234]/70 transition-colors flex items-center justify-between gap-3"
                            >
                              <div
                                className="min-w-0 flex-1 cursor-pointer"
                                onClick={() => {
                                  handleSelectNav('customers');
                                  setIsNotificationsOpen(false);
                                }}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-xs text-[#F8FAFC] truncate">{debtor.name}</span>
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/25 shrink-0">
                                    {debtor.daysOverdue} {debtor.daysOverdue === 1 ? 'day' : 'days'} due
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono font-semibold text-amber-300 mt-0.5 tabular-nums">
                                  Rs. {Number(debtor.amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                                  {debtor.phone ? ` • ${debtor.phone}` : ' • No phone'}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notifActionMenu?.debtor?.id === debtor.id) {
                                    setNotifActionMenu(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const openUp = rect.bottom + 145 > window.innerHeight;
                                  setNotifActionMenu({
                                    debtor,
                                    openUp,
                                    top: rect.bottom + 6,
                                    bottom: window.innerHeight - rect.top + 6,
                                    right: Math.max(8, window.innerWidth - rect.right)
                                  });
                                }}
                                title="Actions"
                                aria-label={`Actions for ${debtor.name}`}
                                className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 2. SMART DAILY DIGESTS, MILESTONES & 10 PM SUMMARIES */}
                      {(notifFilterTab === 'all' || notifFilterTab === 'alerts') && smartAlerts.length > 0 && (
                        <div>
                          <div className="px-4 py-1.5 bg-[#0F1521]/70 text-[10px] font-semibold uppercase tracking-wider text-cyan-400 flex items-center justify-between">
                            <span>Daily Alerts &amp; Milestones</span>
                            <span>{smartAlerts.length}</span>
                          </div>
                          {smartAlerts.map((alert) => (
                            <div
                              key={alert.id}
                              onClick={() => {
                                if (alert.actionTab) {
                                  handleSelectNav(alert.actionTab);
                                  setIsNotificationsOpen(false);
                                }
                              }}
                              className={`p-3 px-4 hover:bg-[#1A2234]/70 transition-colors flex items-start justify-between gap-2.5 ${
                                alert.actionTab ? 'cursor-pointer' : ''
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  {!alert.read && <span className="w-2 h-2 rounded-full bg-[#3B82F6] shrink-0" />}
                                  <span className="font-semibold text-xs text-[#F8FAFC] truncate">{alert.title}</span>
                                </div>
                                <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-relaxed">{alert.message}</p>
                                {alert.createdAt && (
                                  <span className="text-[10px] text-[#64748B] font-mono mt-1 block">
                                    {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
                                  </span>
                                )}
                              </div>
                              {onDismissSmartAlert && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDismissSmartAlert(alert.id);
                                  }}
                                  className="text-[#64748B] hover:text-[#F8FAFC] p-1 rounded cursor-pointer shrink-0"
                                  title="Dismiss alert"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 3. CUSTOMER INQUIRIES */}
                      {(notifFilterTab === 'all' || notifFilterTab === 'inbox') && newInquiries.length > 0 && (
                        <div>
                          <div className="px-4 py-1.5 bg-[#0F1521]/70 text-[10px] font-semibold uppercase tracking-wider text-[#60A5FA] flex items-center justify-between">
                            <span>New Customer Inquiries</span>
                            <span>{newInquiries.length}</span>
                          </div>
                          {newInquiries.map((inq) => {
                            const timeStr = inq.createdAt
                              ? formatDistanceToNow(new Date(inq.createdAt), { addSuffix: true })
                              : 'Just now';

                            return (
                              <div
                                key={inq.id}
                                onClick={() => {
                                  handleSelectNav('inquiries');
                                  setIsNotificationsOpen(false);
                                }}
                                className="p-3 px-4 hover:bg-[#1A2234] transition-colors cursor-pointer"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-semibold text-xs text-[#F8FAFC] truncate">{inq.name}</span>
                                  <span className="text-[10px] text-[#64748B] whitespace-nowrap">{timeStr}</span>
                                </div>
                                <div className="text-[11px] font-medium text-amber-300 mt-0.5 truncate">{inq.service}</div>
                                {inq.message && (
                                  <p className="text-[11px] text-[#94A3B8] line-clamp-1 mt-0.5">{inq.message}</p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* 4. PENDING SALES */}
                      {(notifFilterTab === 'all' || notifFilterTab === 'inbox') && visiblePendingNotifications.length > 0 && (
                        <div>
                          <div className="px-4 py-1.5 bg-[#0F1521]/70 text-[10px] font-semibold uppercase tracking-wider text-amber-400 flex items-center justify-between">
                            <span>Pending Sales</span>
                            <span>{visiblePendingNotifications.length}</span>
                          </div>
                          {visiblePendingNotifications.slice(0, 5).map((order, idx) => {
                            const pendingCustName = (order.customerName || order.note || 'Customer Sale').trim();
                            const orderItems = order.items || order.cartItems || [];
                            const subTotal = Number(order.totalAmount || order.total_amount || 0);
                            const discountAmt = Math.max(0, Number(order.discount || 0));
                            const totalAmt = Math.max(0, subTotal - discountAmt);

                            return (
                              <div
                                key={order.id || idx}
                                onClick={() => {
                                  setShowPendingOrdersModal(true);
                                  setIsNotificationsOpen(false);
                                }}
                                className="p-3 px-4 hover:bg-[#1A2234] transition-colors cursor-pointer flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold text-xs text-[#F8FAFC] truncate">{pendingCustName}</div>
                                  <div className="text-[10px] text-[#64748B] mt-0.5">
                                    {orderItems.length} items pending
                                    {discountAmt > 0 ? ` • Disc: -Rs. ${discountAmt.toLocaleString()}` : ''}
                                  </div>
                                </div>
                                <span className="font-mono font-semibold text-xs text-amber-400 tabular-nums shrink-0">
                                  Rs {totalAmt.toFixed(2)}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openPendingOrderReadySms(order);
                                  }}
                                  title="Send Order Ready SMS"
                                  aria-label="Send Order Ready SMS"
                                  className="p-1.5 rounded-md bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/35 text-[#60A5FA] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {((notifFilterTab === 'all' &&
                        newInquiries.length === 0 &&
                        visiblePendingNotifications.length === 0 &&
                        smartAlerts.length === 0 &&
                        visibleOverdueDebtors.length === 0) ||
                        (notifFilterTab === 'dues' && visibleOverdueDebtors.length === 0) ||
                        (notifFilterTab === 'alerts' && smartAlerts.length === 0) ||
                        (notifFilterTab === 'inbox' && newInquiries.length === 0 && visiblePendingNotifications.length === 0)) && (
                        <div className="py-8 px-4 text-center">
                          <div className="w-10 h-10 rounded-full bg-[#22C55E]/10 text-[#4ADE80] border border-[#22C55E]/20 flex items-center justify-center mx-auto mb-2">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-semibold text-[#F8FAFC]">All caught up!</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">No notifications in this category right now.</p>
                        </div>
                      )}
                    </div>

                    <div className="p-2.5 bg-[#0F1521] border-t border-[#1E293B] flex items-center justify-between gap-2 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectNav('customers');
                          setIsNotificationsOpen(false);
                        }}
                        className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                      >
                        Customers &amp; Dues
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectNav('inquiries');
                          setIsNotificationsOpen(false);
                          setNotifActionMenu(null);
                        }}
                        className="text-[11px] font-semibold text-[#60A5FA] hover:text-[#93C5FD] transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>Messages Center</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {isNotificationsOpen && notifActionMenu && (
                  <div
                    ref={notifActionMenuRef}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'fixed',
                      ...(notifActionMenu.openUp
                        ? { bottom: `${notifActionMenu.bottom}px` }
                        : { top: `${notifActionMenu.top}px` }),
                      right: `${notifActionMenu.right}px`
                    }}
                    className="z-[90] w-48 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl py-1.5 text-xs text-[#F8FAFC] animate-in fade-in duration-100"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const target = notifActionMenu.debtor;
                        setNotifActionMenu(null);
                        if (onSendDueWhatsApp) onSendDueWhatsApp(target);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                      <span className="font-medium">WhatsApp Reminder</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const target = notifActionMenu.debtor;
                        setNotifActionMenu(null);
                        setIsNotificationsOpen(false);
                        setSmsDueDebtor(target);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                      <span className="font-medium">SMS Reminder</span>
                    </button>

                    <div className="my-1 border-t border-[#1E293B]" />

                    <button
                      type="button"
                      onClick={() => {
                        setNotifActionMenu(null);
                        setIsNotificationsOpen(false);
                        navigateToCustomerView('dues');
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors text-[#CBD5E1]"
                    >
                      <Users className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      <span className="font-medium">View in Dues</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Circular Calculator Icon Button */}
              <div className="relative" ref={calculatorRef}>
                <button
                  type="button"
                  onClick={() => setIsCalculatorOpen((prev) => !prev)}
                  title="Quick Calculator"
                  aria-label="Quick Calculator"
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    isCalculatorOpen
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6] text-[#60A5FA]'
                      : 'bg-[#0F1521] border-[#1E293B] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
                  }`}
                >
                  <Calculator className="w-4 h-4" />
                </button>

                {isCalculatorOpen && (
                  <CalculatorDropdown onClose={() => setIsCalculatorOpen(false)} />
                )}
              </div>

              {/* Circular Apps / Quick Tools Grid Button */}
              <div className="relative" ref={appsGridRef}>
                <button
                  type="button"
                  onClick={() => setIsAppsGridOpen((prev) => !prev)}
                  title="Quick Tools & Counters"
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    isAppsGridOpen
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6] text-[#60A5FA]'
                      : 'bg-[#0F1521] border-[#1E293B] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>

                {isAppsGridOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl p-3 z-50 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAppsGridOpen(false);
                          handleSelectNav('history');
                        }}
                        className="p-2.5 rounded-lg bg-[#0F1521] border border-[#1E293B] hover:border-[#22C55E]/40 text-left cursor-pointer"
                      >
                        <span className="text-[10px] text-[#64748B] block">Today&apos;s Sales</span>
                        <span className="font-mono font-bold text-[#4ADE80] tabular-nums">
                          Rs. {Number(todaySalesSum).toLocaleString()}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAppsGridOpen(false);
                          handleSelectNav('customers');
                        }}
                        className="p-2.5 rounded-lg bg-[#0F1521] border border-[#1E293B] hover:border-rose-400/40 text-left cursor-pointer"
                      >
                        <span className="text-[10px] text-[#64748B] block">Arrears</span>
                        <span className="font-mono font-bold text-rose-400 tabular-nums">
                          Rs. {Number(totalPendingDues || 0).toLocaleString()}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#1F2A3F] text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAppsGridOpen(false);
                          setIsCalculatorOpen(true);
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>Calculator</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAppsGridOpen(false);
                          handleHardRefresh();
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>Sync Cache</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAppsGridOpen(false);
                          handleSelectNav('pos');
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span>Open POS</span>
                      </button>

                      <a
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsAppsGridOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1]"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span>Public Site</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Pill */}
              {user && (
                <div className="relative pl-1" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center gap-2.5 cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#1E293B] border border-[#334155] group-hover:border-[#3B82F6]/60 text-[#F8FAFC] font-bold text-xs flex items-center justify-center shrink-0 transition-colors">
                      DH
                    </div>
                    <div className="hidden md:flex flex-col text-left leading-tight">
                      <span className="text-xs font-semibold text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors">
                        Admin
                      </span>
                      <span className="text-[10px] text-[#64748B] font-medium">
                        {isAdmin ? 'System Owner' : 'Sales Cashier'}
                      </span>
                    </div>
                  </button>

                  {isDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl py-1.5 z-50">
                      <div className="px-3.5 py-2 border-b border-[#1F2A3F]">
                        <p className="text-xs font-semibold text-[#F8FAFC] truncate">{user.email || 'DESH Admin'}</p>
                        <p className="text-[10px] text-[#60A5FA] font-medium">{isAdmin ? 'System Owner' : 'Staff'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>
          </header>

          {/* Content Body */}
          <main className={`flex-1 bg-[#0B0F17] p-3 sm:p-4 flex flex-col min-h-0 ${(activeTab === 'pos' || activeTab === 'repairs' || activeTab === 'history' || activeTab === 'dashboard') ? 'overflow-hidden' : 'overflow-y-auto custom-scrollbar'}`}>
            {children}
          </main>

        </div>
      </div>

      {/* About System Modal */}
      {isAboutOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setIsAboutOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#141B2A] border border-[#2A354D] rounded-2xl shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1F2A3F] pb-3.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F1B35] p-1.5 border border-white/10 flex items-center justify-center shrink-0">
                  <img src="/pwa-192x192.png" alt="DESH Logo" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#F8FAFC]">{VERSION_INFO.appName}</h3>
                  <p className="text-[11px] text-[#94A3B8]">PC Repairs, POS &amp; Business Management</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAboutOpen(false)}
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1A2234] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl p-3">
                <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Version</span>
                <span className="font-mono font-bold text-[#60A5FA] mt-0.5 block">v{VERSION_INFO.version}</span>
              </div>
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl p-3">
                <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Channel</span>
                <span className="font-medium text-[#22C55E] mt-0.5 block">{VERSION_INFO.channel}</span>
              </div>
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl p-3 col-span-2 flex items-center justify-between">
                <span className="text-[10px] text-[#64748B] uppercase font-semibold">Release Date</span>
                <span className="font-mono text-[#CBD5E1]">{VERSION_INFO.releaseDate}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <a
                href="/about"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] transition-colors"
              >
                <span>Open Public About Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Button size="sm" variant="secondary" onClick={() => setIsAboutOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {smsDueDebtor && (
          <SendSmsBillModal
            isOpen={!!smsDueDebtor}
            onClose={() => setSmsDueDebtor(null)}
            initialPhone={smsDueDebtor.phone || ''}
            presetMessage={buildDueReminderSms(smsDueDebtor.name, smsDueDebtor.amount, smsDueDebtor.daysOverdue)}
            modalTitle="Send SMS Payment Reminder"
            modalSubtitle={`${smsDueDebtor.name} • Due: Rs. ${Number(smsDueDebtor.amount || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
            messageLabel="Overdue Reminder SMS"
            submitLabel={!smsDueDebtor.phone ? 'Save & Send SMS' : 'Send SMS Reminder'}
            onSent={async (res, usedPhone) => {
              const normalizedPhone = res?.recipient || validateTextLkPhone(usedPhone).formatted || usedPhone;
              if (normalizedPhone && !smsDueDebtor.phone && smsDueDebtor.name) {
                try {
                  const matchedCustomer = (customersList || []).find(
                    (c) => String(c.name || '').trim().toLowerCase() === String(smsDueDebtor.name).trim().toLowerCase()
                  );
                  const updated = matchedCustomer?.id
                    ? await customerService.updateCustomer(matchedCustomer.id, { phone: normalizedPhone })
                    : null;
                  if (!updated) {
                    await customerService.findOrCreateCustomerByName(smsDueDebtor.name, normalizedPhone);
                  }
                  notify.success('Customer phone saved!');
                } catch (err) {
                  notify.error(err?.message || 'Could not save phone number to customer account.');
                }
              }
            }}
          />
        )}
        {smsTodaySale && (
          <SendSmsBillModal
            isOpen={!!smsTodaySale}
            onClose={() => setSmsTodaySale(null)}
            invoiceData={smsTodaySale.sale}
            options={smsTodaySale.options}
            initialPhone={smsTodaySale.phone || ''}
            presetMessage={smsTodaySale.presetMessage ?? null}
            modalTitle={smsTodaySale.modalTitle || ''}
            modalSubtitle={smsTodaySale.modalSubtitle || ''}
            messageLabel={smsTodaySale.messageLabel || ''}
            submitLabel={smsTodaySale.submitLabel || (!smsTodaySale.phone ? 'Save & Send SMS' : 'Send SMS')}
            onSent={async (res, usedPhone) => {
              const sale = smsTodaySale.sale;
              const normalizedPhone = res?.recipient || validateTextLkPhone(usedPhone).formatted || usedPhone;
              if (normalizedPhone && !smsTodaySale.phone) {
                try {
                  const updated = sale.customerId
                    ? await customerService.updateCustomer(sale.customerId, { phone: normalizedPhone })
                    : null;
                  if (!updated && sale.customerName && sale.customerName !== 'Walk-in' && sale.customerName !== 'Valued Customer') {
                    await customerService.findOrCreateCustomerByName(sale.customerName, normalizedPhone);
                  }
                } catch (err) {
                  notify.error(err?.message || 'Could not save phone number to customer account.');
                }
              }
            }}
          />
        )}
      </Suspense>

    </div>
  );
}
