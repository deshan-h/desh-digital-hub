import { useState, useMemo, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import {
  ShoppingCart,
  Plus,
  Trash2,
  Search,
  RefreshCw,
  Save,
  Star,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Printer,
  Zap,
  CheckCircle2,
  Receipt,
  Percent,
  Eye,
  MessageSquare
} from 'lucide-react';
import { notify } from '../../utils/toast';
import { getSmsConfig, syncSmsConfigFromDb, formatLkRecipient, validateTextLkPhone } from '../../services/smsService';
import WhatsAppIcon from '../../components/common/WhatsAppIcon';
const InvoicePreviewModal = lazy(() => import('../../components/common/InvoicePreviewModal'));
const SendSmsBillModal = lazy(() => import('../../components/common/SendSmsBillModal'));
import {
  salesService,
  categoryService,
  pendingOrderService,
  settingsService
} from '../../services/supabaseService';
import { computeAutoStarredCustomers } from '../../utils/helpers';
import DeleteConfirmModal from '../../components/DeleteConfirmModal';
import { POSItemsGrid, CustomerInput } from './POSComponents';

const EMPTY_LIST = [];
const generateShortId = () => Math.random().toString(36).substring(2, 8).toUpperCase();
const generateUtilityId = () => `utility-${Date.now()}`;
const generateUtilityPrintId = () => `UB${Date.now().toString().slice(-6)}`;
const readCachedFavoriteCustomers = () => {
  const cached = localStorage.getItem('favoriteCustomers');
  if (!cached) return [];
  try {
    const parsed = JSON.parse(cached);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function POS({
  cart,
  addToCart,
  updateCartItem,
  removeFromCart,
  setCart,
  cartTotal,
  handleCheckout,
  checkoutLoading,
  whatsappNumber,
  setWhatsappNumber,
  posCategories = EMPTY_LIST,
  customersList = EMPTY_LIST,
  customerDuesList = EMPTY_LIST,
  salesHistory = EMPTY_LIST,
  refreshPOSData
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const searchInputRef = useRef(null);

  // Utility Bill Payment state
  const [isUtilityOpen, setIsUtilityOpen] = useState(false);
  const [utilityProvider, setUtilityProvider] = useState('CEB Electricity');
  const [utilityAmount, setUtilityAmount] = useState('');
  const [utilityAccountNo, setUtilityAccountNo] = useState('');
  const [utilityRefNo, setUtilityRefNo] = useState('');
  const [utilitySaving, setUtilitySaving] = useState(false);
  const utilityDropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (utilityDropdownRef.current && !utilityDropdownRef.current.contains(event.target)) {
        setIsUtilityOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [discount, setDiscount] = useState('');
  const [discountPercent, setDiscountPercent] = useState(null);
  const [isPricingExpanded, setIsPricingExpanded] = useState(false);
  const [cashGiven, setCashGiven] = useState('');
  const [isCredit, setIsCredit] = useState(false);
  const [includePreviousArrears, setIncludePreviousArrears] = useState(true);
  const [keepChangeAsAdvance, setKeepChangeAsAdvance] = useState(false);
  const [autoSendSmsSetting, setAutoSendSmsSetting] = useState(() => getSmsConfig().autoSendOnPos);
  const [smsPreviewSale, setSmsPreviewSale] = useState(null);
  const [actionMenuRect, setActionMenuRect] = useState(null);
  const actionMenuRef = useRef(null);
  const actionTriggerRef = useRef(null);

  useEffect(() => {
    if (!actionMenuRect) return undefined;
    const handleCloseMenu = (event) => {
      if (
        actionMenuRef.current?.contains(event.target) ||
        actionTriggerRef.current?.contains(event.target)
      ) {
        return;
      }
      setActionMenuRect(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActionMenuRect(null);
    };
    document.addEventListener('mousedown', handleCloseMenu);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleCloseMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [actionMenuRect]);

  useEffect(() => {
    let active = true;
    syncSmsConfigFromDb(settingsService).then((cfg) => {
      if (active && typeof cfg?.autoSendOnPos === 'boolean') {
        setAutoSendSmsSetting(cfg.autoSendOnPos);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // In-App Invoice Preview Modal state
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [previewOptions, setPreviewOptions] = useState({});

  const handleSaveUtilityBill = async (shouldPrint = false) => {
    const billAmt = Number(utilityAmount || 0);
    if (!billAmt || billAmt <= 0) {
      notify.error('Please enter a valid Bill Amount.');
      return;
    }

    setUtilitySaving(true);
    try {
      const accNo = utilityAccountNo.trim();
      const refNo = utilityRefNo.trim();
      const desc = `Utility Bill - ${utilityProvider}${accNo ? ' | A/C: ' + accNo : ''}${refNo ? ' | Ref: ' + refNo : ''} (Bill: Rs ${billAmt.toFixed(2)})`;
      const utilityItemId = generateUtilityId();

      const newSale = await salesService.createSale({
        amount: 50, // Rs. 50 service charge added directly to sales
        discount: 0,
        description: desc,
        cartItems: [
          {
            id: utilityItemId,
            name: `${utilityProvider} Bill Payment`,
            price: 50,
            qty: 1,
            billAmount: billAmt,
            accountNumber: accNo,
            referenceNumber: refNo,
            provider: utilityProvider,
            isUtility: true
          }
        ],
        customerName: customerName.trim() || 'Utility Customer',
        customerPhone: whatsappNumber || '',
        isCredit: false
      });

      notify.success("Utility Bill saved! Rs. 50.00 added to Today's Sales.");

      if (shouldPrint) {
        const saleForPrint = {
          id: newSale?.id || generateUtilityPrintId(),
          timestamp: new Date(),
          customerName: customerName.trim() || 'Utility Customer',
          customerPhone: whatsappNumber || '',
          provider: utilityProvider,
          accountNo: accNo,
          refNo: refNo,
          billAmount: billAmt,
          amount: billAmt,
          description: desc,
          cartItems: [
            {
              id: utilityItemId,
              name: `${utilityProvider} Bill Payment`,
              price: billAmt,
              qty: 1,
              billAmount: billAmt,
              accountNumber: accNo,
              referenceNumber: refNo,
              provider: utilityProvider,
              isUtility: true
            }
          ]
        };

        setPreviewInvoice(saleForPrint);
        setPreviewOptions({ isUtility: true });
      }

      setUtilityAmount('');
      setUtilityAccountNo('');
      setUtilityRefNo('');
      setIsUtilityOpen(false);
      if (refreshPOSData) refreshPOSData();
    } catch (err) {
      console.error(err);
      notify.error('Failed to save utility bill payment');
    } finally {
      setUtilitySaving(false);
    }
  };

  // Auto-Starred Favorite Customers (Top 10 by bill count over last 3 months)
  const [cachedFavoriteCustomers] = useState(readCachedFavoriteCustomers);

  const autoStarredInfo = useMemo(
    () => computeAutoStarredCustomers(salesHistory, { months: 3, limit: 10 }),
    [salesHistory]
  );

  const effectiveCustomersList = useMemo(() => {
    if (!customersList || customersList.length === 0) return customersList;
    return customersList.map((c) => {
      const key = c.name?.trim().toLowerCase();
      return {
        ...c,
        mostVisited: key ? autoStarredInfo.starredKeys.has(key) : false
      };
    });
  }, [customersList, autoStarredInfo]);

  const favoriteCustomerNames = useMemo(() => {
    if (autoStarredInfo.topList.length > 0) {
      return autoStarredInfo.topList.map((c) => c.name);
    }
    return cachedFavoriteCustomers;
  }, [autoStarredInfo, cachedFavoriteCustomers]);

  useEffect(() => {
    if (autoStarredInfo.topList.length > 0) {
      const topNames = autoStarredInfo.topList.map((c) => c.name);
      localStorage.setItem('favoriteCustomers', JSON.stringify(topNames));
    }
  }, [autoStarredInfo]);

  // Favorite Items
  const [favoriteItemIds, setFavoriteItemIds] = useState(() => {
    const saved = localStorage.getItem('posFavorites');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(String);
      } catch {
        // Ignore invalid localStorage cache
      }
    }
    return [];
  });

  useEffect(() => {
    const loadSavedFavorites = async () => {
      try {
        const data = await settingsService.getSetting('pos_favorites');
        if (data && Array.isArray(data.itemIds)) {
          const stringIds = data.itemIds.map(String);
          setFavoriteItemIds(stringIds);
          localStorage.setItem('posFavorites', JSON.stringify(stringIds));
        } else if (!localStorage.getItem('posFavorites') && posCategories && posCategories.length > 0) {
          const initialFavs = posCategories
            .flatMap((c) => c.items || [])
            .filter((i) => i && (i.isFavorite === true || i.favorite === true))
            .map((i) => String(i.id));
          if (initialFavs.length > 0) {
            setFavoriteItemIds(initialFavs);
            localStorage.setItem('posFavorites', JSON.stringify(initialFavs));
            settingsService.setSetting('pos_favorites', { itemIds: initialFavs }).catch(() => {});
          }
        }
      } catch (e) {
        console.error('Error loading POS favorites from Supabase', e);
      }
    };
    loadSavedFavorites();
  }, [posCategories]);

  const toggleFavorite = useCallback(
    async (e, item) => {
      e.stopPropagation();
      if (!item || !item.id) return;
      const itemIdStr = String(item.id);
      const isCurrentlyFav = favoriteItemIds.some((id) => String(id) === itemIdStr);

      const updated = isCurrentlyFav
        ? favoriteItemIds.filter((id) => String(id) !== itemIdStr)
        : [...favoriteItemIds, itemIdStr];

      setFavoriteItemIds(updated);
      localStorage.setItem('posFavorites', JSON.stringify(updated));

      try {
        await settingsService.setSetting('pos_favorites', { itemIds: updated });
      } catch (err) {
        console.error('Error saving POS favorites list to DB', err);
      }

      // Clean up hardcoded isFavorite/favorite in pos_categories so it doesn't lock items
      try {
        const parentCat = posCategories.find((c) => (c.items || []).some((i) => String(i.id) === itemIdStr));
        if (parentCat && parentCat.items) {
          const targetItem = parentCat.items.find((i) => String(i.id) === itemIdStr);
          if (targetItem && (targetItem.isFavorite !== undefined || targetItem.favorite !== undefined)) {
            const updatedItems = parentCat.items.map((i) => {
              if (String(i.id) === itemIdStr) {
                const updatedItem = { ...i, isFavorite: !isCurrentlyFav };
                delete updatedItem.favorite;
                return updatedItem;
              }
              return i;
            });
            await categoryService.updateCategory(parentCat.id, { items: updatedItems });
          }
        }
      } catch {
        // Non-blocking
      }
    },
    [favoriteItemIds, posCategories]
  );

  // Categories & Items
  const allItems = useMemo(() => {
    return posCategories.flatMap((c) => c.items || []);
  }, [posCategories]);

  const displayCategories = useMemo(() => {
    const favItems = allItems.filter((item) =>
      favoriteItemIds.some((id) => String(id) === String(item.id))
    );

    const favCategory = {
      id: 'favorites',
      category: 'Favorites',
      icon: 'Star',
      items: favItems
    };

    return [favCategory, ...posCategories];
  }, [posCategories, allItems, favoriteItemIds]);

  const activeCategory = displayCategories[activeCategoryIndex] || null;

  const filteredItems = useMemo(() => {
    return searchQuery.trim() !== ''
      ? allItems.filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
      : activeCategory
        ? activeCategory.items
        : [];
  }, [allItems, activeCategory, searchQuery]);

  // Category horizontal scroll & hover scroll
  const categoryScrollRef = useRef(null);
  const scrollIntervalRef = useRef(null);

  const startHoverScroll = useCallback((direction) => {
    if (scrollIntervalRef.current) clearInterval(scrollIntervalRef.current);
    scrollIntervalRef.current = setInterval(() => {
      if (categoryScrollRef.current) {
        categoryScrollRef.current.scrollBy({
          left: direction === 'left' ? -18 : 18,
          behavior: 'auto'
        });
      }
    }, 20);
  }, []);

  const stopHoverScroll = useCallback(() => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (scrollIntervalRef.current) clearInterval(scrollIntervalRef.current);
    };
  }, []);

  const scrollCategories = useCallback((direction) => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === 'left' ? -250 : 250;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  }, []);

  // Pending sales state
  const [pendingLoading, setPendingLoading] = useState(false);
  const [pendingToDelete, setPendingToDelete] = useState(null);

  // Customer Arrears & Advance calculation
  const customerBalance = useMemo(() => {
    if (!customerName || customerName.trim() === '') return 0;
    const nameMatch = customerName.trim().toLowerCase();

    return customerDuesList.reduce((sum, due) => {
      if (!due.name || due.name.toLowerCase() !== nameMatch) return sum;
      if (due.type === 'Payment') {
        return sum - Number(due.amount || 0);
      }
      if (due.status === 'Pending') {
        return sum + Number(due.amount || 0);
      }
      return sum;
    }, 0);
  }, [customerName, customerDuesList]);

  const currentCustomerArrears = Math.max(0, customerBalance);
  const currentCustomerAdvance = Math.max(0, -customerBalance);

  // Calculations
  const rawSubTotal = cartTotal;

  // Automatically derive % discount amount when subtotal changes and percentage is active
  const computedPercentDiscount = useMemo(() => {
    if (discountPercent === null || rawSubTotal <= 0) return null;
    const calculatedAmt = Math.round(((rawSubTotal * discountPercent) / 100) * 100) / 100;
    return calculatedAmt % 1 === 0 ? String(calculatedAmt) : calculatedAmt.toFixed(2);
  }, [rawSubTotal, discountPercent]);

  const activeDiscount = computedPercentDiscount ?? discount;

  // Handle % discount application
  const handleApplyPercentDiscount = (customPct = null) => {
    const pct = customPct !== null ? Number(customPct) : Number(activeDiscount || 0);

    if (!pct || pct <= 0) {
      notify.error('Please enter a discount percentage (%) (e.g. 10)');
      return;
    }
    if (!rawSubTotal || rawSubTotal <= 0) {
      notify.error('Add items to cart before applying discount');
      return;
    }
    if (pct > 100) {
      notify.error('Discount percentage cannot exceed 100%');
      return;
    }

    const calculatedAmt = Math.round(((rawSubTotal * pct) / 100) * 100) / 100;
    setDiscount(calculatedAmt % 1 === 0 ? String(calculatedAmt) : calculatedAmt.toFixed(2));
    setDiscountPercent(pct);
    notify.success(`${pct}% Discount (Rs ${calculatedAmt.toFixed(2)}) applied!`);
  };

  const discountVal = Number(activeDiscount || 0);
  const finalPayable =
    Math.max(0, rawSubTotal - discountVal) +
    (includePreviousArrears ? currentCustomerArrears : 0) -
    currentCustomerAdvance;
  const cashVal = cashGiven === '' ? 0 : Number(cashGiven);
  const cashDiff = cashVal - Math.max(0, finalPayable);
  const isPartialPayment = cashGiven !== '' && cashVal > 0 && cashVal < finalPayable;

  // Shared snapshot builder for View Bill, Send SMS, and Paid receipt
  const buildCartSaleSnapshot = (fallbackName = 'Valued Customer', { forcePending = false } = {}) => {
    const discAmt = Number(activeDiscount || 0);
    const cashValInput = cashGiven === '' ? 0 : Number(cashGiven);
    const isPartial = cashGiven !== '' && cashValInput > 0 && cashValInput < finalPayable;
    const isFullCredit = forcePending || isCredit || (cashGiven !== '' && cashValInput === 0);

    let advancePaid;
    let balanceDue;
    let paymentStatus;
    let paymentMethod;

    if (isPartial) {
      advancePaid = cashValInput;
      balanceDue = Math.max(0, finalPayable - cashValInput);
      paymentStatus = forcePending ? 'PAYMENT PENDING' : 'PARTIAL PAYMENT';
      paymentMethod = 'Partial Cash / Balance Due';
    } else if (isFullCredit) {
      advancePaid = 0;
      balanceDue = finalPayable;
      paymentStatus = 'PAYMENT PENDING';
      paymentMethod = isCredit ? 'Credit Bill' : 'Pending Payment';
    } else {
      advancePaid = finalPayable;
      balanceDue = 0;
      paymentStatus = 'PAID IN FULL';
      paymentMethod = 'Cash Paid';
    }

    const trimmedName = customerName.trim();
    return {
      id: generateShortId(),
      timestamp: new Date(),
      customerName: trimmedName || fallbackName,
      customerPhone: whatsappNumber || '',
      cartItems: cart.map((i) => ({ ...i })),
      subtotal: rawSubTotal,
      discount: discAmt,
      discountPercent: discountPercent !== null ? Number(discountPercent) : null,
      amount: finalPayable,
      grandTotal: finalPayable,
      advancePaid,
      paidAmount: advancePaid,
      balanceDue,
      paymentStatus,
      paymentMethod,
      isCredit: isCredit || isPartial,
      description: `POS Sale${
        discountPercent !== null
          ? ` [Discount: ${discountPercent}%]`
          : discAmt > 0
            ? ` [Discount: Rs ${discAmt.toFixed(2)}]`
            : ''
      }${isPartial ? ` (Partial: Rs ${cashValInput.toFixed(2)}, Due: Rs ${balanceDue.toFixed(2)})` : ''}`
    };
  };

  // Send current cart bill summary via WhatsApp
  const handleSendCartWhatsApp = () => {
    if (cart.length === 0) {
      notify.error('Cart is empty');
      return;
    }
    const phoneCheck = formatLkRecipient(whatsappNumber);
    if (!phoneCheck.valid) {
      notify.error('Please enter a valid WhatsApp phone number in Customer Details.');
      return;
    }

    const cName = customerName.trim() || 'Valued Customer';
    const discAmt = Number(activeDiscount || 0);
    let text = '*DESH Digital Hub*\n';
    text += `Customer: ${cName}\n\n`;
    text += '*Your Order:*\n';
    cart.forEach((item) => {
      text += `- ${item.name} x${item.qty} (Rs. ${(Number(item.price || 0) * Number(item.qty || 1)).toFixed(2)})\n`;
    });
    if (discAmt > 0) {
      text += `\nDiscount: -Rs. ${discAmt.toFixed(2)}`;
    }
    text += `\n*Total Payable:* Rs. ${finalPayable.toFixed(2)}`;
    text += `\n*Status:* PAYMENT PENDING\n\n`;
    text += 'Thank you for your business!\nFor inquiries, call 071 998 9000.';

    window.open(
      `https://wa.me/${phoneCheck.numbers[0]}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  // Print Invoice (Opens In-App Preview Modal)
  const handlePrint = (customSaleData = null, options = {}) => {
    if (cart.length === 0 && !customSaleData) {
      notify.error('Cart is empty');
      return false;
    }

    const cName = (customSaleData ? customSaleData.customerName : customerName || '').trim();
    if (!cName || cName === 'Valued Customer' || cName === 'No Name Provided') {
      notify.error('Customer Name is required to print or view invoice!');
      const input = document.getElementById('pos-customer-name-input');
      if (input) {
        input.focus();
        input.classList.add('ring-1', 'ring-rose-500', 'border-rose-500');
        setTimeout(() => input.classList.remove('ring-1', 'ring-rose-500', 'border-rose-500'), 2500);
      }
      return false;
    }

    const sale = customSaleData || buildCartSaleSnapshot(cName, { forcePending: true });
    setPreviewInvoice(sale);
    setPreviewOptions(options);
    return true;
  };

  // Complete Order
  const handleCompleteOrder = async (shouldPrint = false) => {
    if (cart.length === 0) {
      notify.error('Please add products or services to the cart first.');
      return;
    }

    const trimmedCustomerName = customerName.trim();

    if (shouldPrint && !trimmedCustomerName) {
      notify.error('Customer Name is required to print or complete invoice!');
      const input = document.getElementById('pos-customer-name-input');
      if (input) {
        input.focus();
        input.classList.add('ring-1', 'ring-rose-500', 'border-rose-500');
        setTimeout(() => input.classList.remove('ring-1', 'ring-rose-500', 'border-rose-500'), 2500);
      }
      return;
    }

    // Capture snapshot for printing/SMS before checkout clears the cart
    const saleToPrint = buildCartSaleSnapshot('Valued Customer');

    const success = await handleCheckout(
      customerName,
      activeDiscount,
      isCredit,
      cashGiven,
      includePreviousArrears ? currentCustomerArrears : 0,
      currentCustomerAdvance,
      keepChangeAsAdvance,
      discountPercent
    );

    if (success) {
      if (shouldPrint) {
        handlePrint(saleToPrint);
      } else if (autoSendSmsSetting && saleToPrint.customerPhone?.trim()) {
        setSmsPreviewSale(saleToPrint);
      }
      setCashGiven('');
      setCustomerName('');
      setDiscount('');
      setDiscountPercent(null);
      setIsPricingExpanded(false);
      setIsCredit(false);
      setKeepChangeAsAdvance(false);
      setIncludePreviousArrears(true);
    }
  };

  // Direct Save Pending Sale (No separate modal; requires Customer Name)
  const handleDirectSavePending = async () => {
    if (cart.length === 0) {
      notify.error('Cart is empty. Please add items to save as pending sale.');
      return;
    }

    const trimmedName = customerName.trim();
    if (!trimmedName) {
      notify.error('Customer Name is required to save as pending sale!');
      const input = document.getElementById('pos-customer-name-input');
      if (input) {
        input.focus();
        input.classList.add('ring-1', 'ring-rose-500', 'border-rose-500');
        setTimeout(() => input.classList.remove('ring-1', 'ring-rose-500', 'border-rose-500'), 2500);
      }
      return;
    }

    let formattedPendingPhone = '';
    if (String(whatsappNumber || '').trim()) {
      const phoneCheck = validateTextLkPhone(whatsappNumber, { required: false });
      if (!phoneCheck.valid) {
        notify.error(phoneCheck.error || 'Please enter a valid Text.lk phone number (e.g. 0719989000 or 94719989000).');
        return;
      }
      formattedPendingPhone = phoneCheck.formatted;
    }

    setPendingLoading(true);
    try {
      await pendingOrderService.createPendingOrder({
        note: trimmedName,
        phone: formattedPendingPhone,
        items: cart,
        totalAmount: cartTotal,
        discount: Number(activeDiscount) || 0
      });
      notify.success(`Sale for "${trimmedName}" saved as pending!`);
      setCart([]);
      setCustomerName('');
      setWhatsappNumber('');
      setDiscount('');
      setDiscountPercent(null);
      setIsPricingExpanded(false);
      setCashGiven('');
      if (refreshPOSData) refreshPOSData();
    } catch (error) {
      console.error(error);
      notify.error(error?.message || 'Failed to save pending sale');
    } finally {
      setPendingLoading(false);
    }
  };

  // Resume Pending Sale from Navbar Dropdown
  useEffect(() => {
    const handleResumePending = async (e) => {
      const order = e.detail;
      if (!order) return;
      if (order.items && Array.isArray(order.items)) {
        setCart(order.items);
      }
      if (order.note) {
        setCustomerName(order.note);
      }
      if (order.phone) {
        setWhatsappNumber(order.phone);
      }
      if (order.discount) {
        setDiscount(String(order.discount));
        setDiscountPercent(null);
      }
      notify.success(`Loaded pending sale for "${order.note || 'customer'}"`);

      try {
        await pendingOrderService.deletePendingOrder(order.id);
        if (refreshPOSData) refreshPOSData();
      } catch (err) {
        console.error('Error removing resumed pending order', err);
      }
    };

    window.addEventListener('pos-resume-pending-sale', handleResumePending);
    return () => window.removeEventListener('pos-resume-pending-sale', handleResumePending);
  }, [setCart, setCustomerName, setWhatsappNumber, setDiscount, refreshPOSData]);

  return (
    <div className="w-full h-full flex flex-col gap-3 overflow-hidden bg-[#0B0F17]">
      {/* Main 2-Column Split POS Layout (Full Viewport Constrained) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch flex-1 min-h-0 overflow-hidden">
        {/* ======================================================== */}
        {/* LEFT SIDE: Toolbar + Categories + Items Grid + Customer  */}
        {/* ======================================================== */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3 h-full min-h-0 overflow-hidden">
          {/* Top Bar: Search (Collapsible) + Utility Bill + Custom Item + Refresh + Categories */}
          <div className="relative z-20 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-3 space-y-2.5 shrink-0 overflow-visible">
            <div className="flex items-center gap-2">
              {/* Collapsible Search Bar */}
              <div className="relative">
                {isSearchExpanded || searchQuery ? (
                  <div className="relative flex items-center">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B] pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search items..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                      className="w-44 sm:w-60 md:w-64 bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-8 pr-8 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setIsSearchExpanded(false);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                      title="Close search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchExpanded(true);
                      setTimeout(() => searchInputRef.current?.focus(), 50);
                    }}
                    className="w-8 h-8 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] hover:border-[#3B82F6]/60 text-[#94A3B8] hover:text-[#F8FAFC] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                    title="Search items (Click to expand)"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Utility Bill Payment Button & Dropdown */}
              <div className="relative z-40" ref={utilityDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsUtilityOpen(!isUtilityOpen)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 shrink-0 cursor-pointer border ${
                    isUtilityOpen
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-[#1A2234] hover:bg-[#232D44] text-amber-300 border-[#2A354D] hover:border-amber-500/40'
                  }`}
                  title="Issue Utility Bill Payment (CEB, Water, Telecom, etc.)"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Utility Bill</span>
                </button>

                {isUtilityOpen && (
                  <div className="absolute left-0 mt-2 w-80 sm:w-88 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] shadow-2xl z-50 overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
                          <Zap className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-[#F8FAFC]">Utility Bill Payment</h4>
                          <p className="text-[11px] text-[#94A3B8]">Issue customer utility payment receipt</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsUtilityOpen(false)}
                        className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3.5 space-y-3">
                      {/* Provider Select */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[#94A3B8] block">
                          Utility Provider <span className="text-rose-400">*</span>
                        </label>
                        <select
                          value={utilityProvider}
                          onChange={(e) => setUtilityProvider(e.target.value)}
                          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-none cursor-pointer"
                        >
                          <option value="CEB Electricity">CEB Electricity Bill</option>
                          <option value="LECO Electricity">LECO Electricity Bill</option>
                          <option value="Water Board">National Water Board Bill</option>
                          <option value="SLT Mobitel">SLT Mobitel Telecom Bill</option>
                          <option value="Dialog Axiata">Dialog Axiata Bill / TV</option>
                          <option value="Mobitel Postpaid">Mobitel Postpaid / Reload</option>
                          <option value="Airtel / Hutch">Airtel / Hutch Bill</option>
                          <option value="Other Utility">Other Utility Bill</option>
                        </select>
                      </div>

                      {/* Bill Amount Input (Required) */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-[#94A3B8]">
                            Bill Amount (Rs) <span className="text-amber-300">*</span>
                          </label>
                          <span className="text-[10px] text-amber-300 font-medium bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                            Required
                          </span>
                        </div>
                        <input
                          type="number"
                          min="1"
                          placeholder="e.g. 1500.00"
                          value={utilityAmount}
                          onChange={(e) => setUtilityAmount(e.target.value)}
                          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
                        />
                      </div>

                      {/* Account Number (Optional) */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[#94A3B8] block">
                          Account Number <span className="text-[#64748B]">(optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 10492830 / 037..."
                          value={utilityAccountNo}
                          onChange={(e) => setUtilityAccountNo(e.target.value)}
                          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
                        />
                      </div>

                      {/* Reference Number (Optional) */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-[#94A3B8] block">
                          Reference Number <span className="text-[#64748B]">(optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. TXN-89412 / Ref No"
                          value={utilityRefNo}
                          onChange={(e) => setUtilityRefNo(e.target.value)}
                          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
                        />
                      </div>

                      {/* Dual Action Buttons: Save & Print vs Save Only */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSaveUtilityBill(true)}
                          disabled={utilitySaving}
                          className="w-full py-2 px-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                          title="Save to sales and immediately print utility payment receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Save &amp; Print</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveUtilityBill(false)}
                          disabled={utilitySaving}
                          className="w-full py-2 px-2.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                          title="Save to Today's Sales (+Rs 50)"
                        >
                          <Save className="w-3.5 h-3.5 text-[#94A3B8]" />
                          <span>Save Only</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Item Button */}
              <button
                type="button"
                onClick={() =>
                  addToCart({
                    id: 'custom-' + Date.now(),
                    name: 'Custom Service / Item',
                    price: 0,
                    qty: 1
                  })
                }
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1A2234] hover:bg-[#232D44] text-[#F8FAFC] border border-[#2A354D] hover:border-[#3B82F6]/50 rounded-lg text-xs font-medium transition-colors duration-150 shrink-0 cursor-pointer"
                title="Add Custom Item with manual price"
              >
                <Plus className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span className="hidden sm:inline">Custom Item</span>
              </button>

              <div className="flex-1" />

              {/* Refresh Button */}
              <button
                type="button"
                onClick={() => {
                  if (refreshPOSData) refreshPOSData();
                  setSearchQuery('');
                  notify.success('POS Data Refreshed!');
                }}
                className="p-1.5 bg-[#1A2234] hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] border border-[#2A354D] rounded-lg transition-colors duration-150 cursor-pointer shrink-0"
                title="Refresh Items"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Categories Slider with Frozen Favorites */}
            <div className="relative flex items-center gap-1.5 pt-0.5">
              {/* Frozen / Pinned Favorites Star Button */}
              <button
                type="button"
                onClick={() => {
                  setActiveCategoryIndex(0);
                  setSearchQuery('');
                }}
                title="Favorites"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 shrink-0 cursor-pointer flex items-center justify-center border ${
                  activeCategoryIndex === 0
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-[#1A2234] hover:bg-[#232D44] text-amber-300 border-[#2A354D] hover:border-amber-500/30'
                }`}
              >
                <Star className={`w-3.5 h-3.5 shrink-0 ${activeCategoryIndex === 0 ? 'fill-amber-300' : ''}`} />
              </button>

              {/* Subtle Divider */}
              <div className="h-4 w-px bg-[#1F2A3F] shrink-0 mx-0.5" />

              {/* Left Scroll Button */}
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                onMouseEnter={() => startHoverScroll('left')}
                onMouseLeave={stopHoverScroll}
                className="shrink-0 w-6 h-6 rounded-md bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer"
                title="Scroll left (Hover or click)"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {/* Scrollable Categories List (Favorites excluded from scrolling) */}
              <div
                ref={categoryScrollRef}
                className="flex overflow-x-auto gap-1.5 py-0.5 no-scrollbar flex-1 scroll-smooth"
              >
                {posCategories.map((cat, idx) => {
                  const actualIndex = idx + 1; // 0 is favorites
                  const isActive = activeCategoryIndex === actualIndex;
                  return (
                    <button
                      type="button"
                      key={cat.id || idx}
                      onClick={() => {
                        setActiveCategoryIndex(actualIndex);
                        setSearchQuery('');
                      }}
                      title={cat.category}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 shrink-0 cursor-pointer flex items-center justify-center border ${
                        isActive
                          ? 'bg-[#3B82F6] hover:bg-[#2563EB] text-white border-[#3B82F6]'
                          : 'bg-[#1A2234] hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] border-[#2A354D]'
                      }`}
                    >
                      <span>{cat.category}</span>
                    </button>
                  );
                })}
              </div>

              {/* Right Scroll Button */}
              <button
                type="button"
                onClick={() => scrollCategories('right')}
                onMouseEnter={() => startHoverScroll('right')}
                onMouseLeave={stopHoverScroll}
                className="shrink-0 w-6 h-6 rounded-md bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer"
                title="Scroll right (Hover or click)"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Services & Products Items Grid */}
          <div className="relative z-10 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-3 flex-1 min-h-0 flex flex-col overflow-hidden">
            <POSItemsGrid
              filteredItems={filteredItems}
              handleAddToCart={addToCart}
              favoriteItemIds={favoriteItemIds}
              toggleFavorite={toggleFavorite}
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              cart={cart}
            />
          </div>
        </div>

        {/* ======================================================== */}
        {/* RIGHT SIDE: Customer -> Current Sale -> Payment & Bill   */}
        {/* ======================================================== */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3 h-full min-h-0 overflow-visible">
          {/* Customer Details Bar (Top of Right Column) */}
          <div className="relative z-20 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-3 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F8FAFC]">
                Customer Details <span className="text-rose-400">*</span>
              </span>
              <div className="flex items-center gap-1.5">
                {currentCustomerArrears > 0 && (
                  <span className="text-[11px] font-medium font-mono tabular-nums text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-md">
                    Due: Rs {currentCustomerArrears.toFixed(0)}
                  </span>
                )}
                {currentCustomerAdvance > 0 && (
                  <span className="text-[11px] font-medium font-mono tabular-nums text-[#4ADE80] bg-[#22C55E]/15 border border-[#22C55E]/30 px-2 py-0.5 rounded-md">
                    Adv: Rs {currentCustomerAdvance.toFixed(0)}
                  </span>
                )}
              </div>
            </div>

            <CustomerInput
              customerName={customerName}
              setCustomerName={setCustomerName}
              customersList={effectiveCustomersList}
              whatsappNumber={whatsappNumber}
              setWhatsappNumber={setWhatsappNumber}
              isCredit={isCredit}
              favoriteCustomers={favoriteCustomerNames}
              dropdownDirection="down"
            />
          </div>

          {/* BOX 1: Current Order / Cart Box (Middle Right) */}
          <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#60A5FA]" />
                <h3 className="font-semibold text-[#F8FAFC] text-xs">
                  Current Sale ({cart.length})
                </h3>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-[11px] font-medium text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Cart Items List (Compact Single Line) */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5 space-y-1.5">
              {cart.length === 0 ? (
                <div className="text-center text-[#64748B] py-8 text-xs">
                  Cart is empty. Tap items on the left to add.
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-1.5 py-1.5 px-2.5 bg-[#0F1521] border border-[#1E293B] hover:border-[#2A354D] rounded-lg text-xs transition-colors shrink-0"
                  >
                    {/* Item Name & Unit Price on Single Line */}
                    <div className="flex-1 min-w-0 flex items-center gap-1.5 pr-1">
                      <span className="font-medium text-[#F8FAFC] truncate text-xs">{item.name}</span>
                      {String(item.id).startsWith('custom-') || item.price === 0 ? (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <span className="text-[11px] text-[#64748B] font-mono">@</span>
                          <input
                            type="number"
                            min="0"
                            placeholder="0"
                            value={item.price || ''}
                            onChange={(e) => updateCartItem(item.id, 'price', Math.max(0, Number(e.target.value) || 0))}
                            className="w-14 text-right bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded px-1.5 py-0.5 text-[#4ADE80] font-mono font-semibold text-[11px] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#64748B] font-mono shrink-0">
                          @{Number(item.price || 0).toFixed(0)}
                        </span>
                      )}
                    </div>

                    {/* Quantity Stepper (Compact & Direct Input) */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartItem(item.id, 'qty', Math.max(1, (Number(item.qty) || 1) - 1))}
                        className="w-5 h-5 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] font-semibold text-xs flex items-center justify-center cursor-pointer transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.qty ?? 1}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          updateCartItem(item.id, 'qty', isNaN(val) || val < 1 ? 1 : val);
                        }}
                        className="w-8 text-center bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded px-0.5 py-0.5 text-[#F8FAFC] font-mono font-semibold text-xs focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateCartItem(item.id, 'qty', (Number(item.qty) || 1) + 1)}
                        className="w-5 h-5 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] font-semibold text-xs flex items-center justify-center cursor-pointer transition-colors"
                      >
                        +
                      </button>
                    </div>

                    {/* Subtotal */}
                    <span className="w-16 text-right font-mono font-semibold text-[#60A5FA] text-xs shrink-0">
                      Rs {((Number(item.price) || 0) * (Number(item.qty) || 1)).toFixed(0)}
                    </span>

                    {/* Delete Button */}
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="p-1 text-[#64748B] hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
                      title="Remove Item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* BOX 2: Total & Cash Given / Payment Box (Expands Upwards) */}
          <div
            onClick={() => {
              if (!isPricingExpanded) setIsPricingExpanded(true);
            }}
            className={`bg-[#141B2A] rounded-[12px] shrink-0 overflow-hidden transition-all duration-200 ${
              isPricingExpanded
                ? 'border border-[#3B82F6]/50 max-h-[85%] overflow-y-auto custom-scrollbar'
                : 'border border-[#1F2A3F] hover:border-[#2A354D] cursor-pointer'
            }`}
          >
            {/* Header Strip with Expand / Collapse Toggle */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                setIsPricingExpanded((prev) => !prev);
              }}
              className="px-3.5 py-2.5 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between cursor-pointer select-none group"
              title={isPricingExpanded ? 'Click to switch to Compact View' : 'Click to expand with larger text & inputs'}
            >
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#60A5FA]" />
                <span className={`font-semibold text-[#F8FAFC] ${isPricingExpanded ? 'text-xs sm:text-sm' : 'text-xs'}`}>
                  Payment &amp; Bill
                </span>
                {discountPercent !== null && (
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>

              <button
                type="button"
                className={`flex items-center gap-1 font-medium transition-colors cursor-pointer rounded-md border ${
                  isPricingExpanded
                    ? 'text-xs px-2.5 py-1 bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                    : 'text-[11px] px-2 py-0.5 bg-[#1A2234] border-[#2A354D] text-[#94A3B8] group-hover:text-[#F8FAFC]'
                }`}
              >
                <span>{isPricingExpanded ? 'Compact View' : 'Expand View'}</span>
                {isPricingExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#60A5FA]" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#F8FAFC]" />
                )}
              </button>
            </div>

            <div className={isPricingExpanded ? 'p-3.5 space-y-3' : 'p-3 space-y-2 text-xs'}>
              {/* Subtotal */}
              <div className="flex items-center justify-between">
                <span className={`font-medium text-[#94A3B8] ${isPricingExpanded ? 'text-sm' : 'text-xs'}`}>
                  Sub Total:
                </span>
                <span className={`font-mono font-semibold text-[#F8FAFC] ${isPricingExpanded ? 'text-base sm:text-lg' : 'text-xs'}`}>
                  Rs {rawSubTotal.toFixed(2)}
                </span>
              </div>

              {/* Discount with % button */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className={`font-medium text-[#94A3B8] ${isPricingExpanded ? 'text-sm' : 'text-xs'}`}>
                    Discount:
                  </span>
                  {discountPercent !== null && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDiscount('');
                        setDiscountPercent(null);
                      }}
                      className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer font-medium underline"
                      title="Clear percentage discount"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <span
                      className={`absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-[#64748B] pointer-events-none font-medium ${
                        isPricingExpanded ? 'text-xs' : 'text-[10px]'
                      }`}
                    >
                      Rs
                    </span>
                    <input
                      type="number"
                      min="0"
                      placeholder="0.00"
                      value={activeDiscount}
                      onFocus={() => setIsPricingExpanded(true)}
                      onChange={(e) => {
                        setDiscount(e.target.value);
                        setDiscountPercent(null);
                      }}
                      className={`text-right bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg text-[#F8FAFC] placeholder:text-[#64748B] font-mono font-semibold focus:outline-none transition-colors ${
                        isPricingExpanded ? 'w-32 sm:w-36 pl-8 pr-2.5 py-1.5 text-base' : 'w-24 pl-6 pr-2 py-1 text-xs'
                      }`}
                    />
                  </div>

                  {/* % Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApplyPercentDiscount();
                    }}
                    className={`rounded-lg font-semibold font-mono transition-colors cursor-pointer flex items-center justify-center border ${
                      discountPercent !== null
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border-[#3B82F6]/30'
                    } ${isPricingExpanded ? 'px-3 py-2 text-sm' : 'px-2 py-1 text-xs'}`}
                    title="Enter % value & click to apply percentage from Total Bill"
                  >
                    <Percent className={isPricingExpanded ? 'w-4 h-4' : 'w-3 h-3'} />
                  </button>
                </div>
              </div>

              {/* Payment Mode Toggle */}
              <div className={`border-t border-[#1F2A3F] flex items-center justify-between ${isPricingExpanded ? 'pt-2.5' : 'pt-2'}`}>
                <span className={`font-medium text-[#94A3B8] ${isPricingExpanded ? 'text-sm' : 'text-xs'}`}>
                  Payment Mode:
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsCredit(false);
                    }}
                    className={`rounded-lg font-medium border transition-colors cursor-pointer ${
                      !isCredit
                        ? 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30'
                        : 'bg-[#1A2234] text-[#94A3B8] border-[#2A354D] hover:text-[#F8FAFC]'
                    } ${isPricingExpanded ? 'px-3.5 py-1.5 text-xs sm:text-sm' : 'px-2.5 py-1 text-xs'}`}
                  >
                    Cash
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsCredit(true);
                    }}
                    className={`rounded-lg font-medium border transition-colors cursor-pointer ${
                      isCredit
                        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        : 'bg-[#1A2234] text-[#94A3B8] border-[#2A354D] hover:text-[#F8FAFC]'
                    } ${isPricingExpanded ? 'px-3.5 py-1.5 text-xs sm:text-sm' : 'px-2.5 py-1 text-xs'}`}
                  >
                    Credit
                  </button>
                </div>
              </div>

              {/* Cash Given & Change Due */}
              {!isCredit && (
                <div className={`border-t border-[#1F2A3F] ${isPricingExpanded ? 'pt-2.5 space-y-2' : 'pt-2 space-y-1.5'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-medium text-[#CBD5E1] ${isPricingExpanded ? 'text-sm' : 'text-xs'}`}>
                        Cash Given:
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCashGiven(finalPayable.toFixed(2));
                        }}
                        className={`font-medium rounded-md bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border border-[#3B82F6]/30 transition-colors cursor-pointer ${
                          isPricingExpanded ? 'text-xs px-2.5 py-1' : 'text-[10px] px-2 py-0.5'
                        }`}
                      >
                        Exact
                      </button>
                    </div>

                    <div className="relative">
                      {isPricingExpanded && (
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#64748B] pointer-events-none font-medium">
                          Rs
                        </span>
                      )}
                      <input
                        type="number"
                        min="0"
                        placeholder="0.00"
                        value={cashGiven}
                        onFocus={() => setIsPricingExpanded(true)}
                        onChange={(e) => setCashGiven(e.target.value)}
                        className={`text-right bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg text-[#4ADE80] placeholder:text-[#64748B] font-mono font-bold focus:outline-none transition-colors ${
                          isPricingExpanded
                            ? 'w-36 sm:w-44 pl-8 pr-3 py-1.5 text-lg'
                            : 'w-24 px-2 py-1 text-xs'
                        }`}
                      />
                    </div>
                  </div>

                  {cashGiven !== '' && (
                    <div className={`space-y-1 ${isPricingExpanded ? 'pt-1' : 'pt-0.5'}`}>
                      {cashDiff >= 0 ? (
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#94A3B8]">Change Due:</span>
                          <span className={`font-mono font-bold text-[#60A5FA] ${isPricingExpanded ? 'text-base sm:text-lg' : 'text-xs'}`}>
                            Rs {cashDiff.toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1 bg-amber-500/15 border border-amber-500/30 rounded-lg p-2.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-amber-300">Partial Payment:</span>
                            <span className="font-mono font-semibold text-[#4ADE80]">
                              Rs {cashVal.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-500/20">
                            <span className="font-medium text-amber-300">Remaining Balance:</span>
                            <span className="font-mono font-bold text-rose-400">
                              Rs {Math.abs(cashDiff).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Customer Arrears & Advance */}
              {(currentCustomerArrears > 0 || currentCustomerAdvance > 0) && (
                <div
                  className={`bg-[#0F1521] rounded-lg border border-[#1E293B] ${
                    isPricingExpanded ? 'p-2.5 space-y-1.5 text-xs sm:text-sm' : 'p-2 space-y-1 text-xs'
                  }`}
                >
                  {currentCustomerArrears > 0 && (
                    <label className="flex items-center justify-between cursor-pointer select-none">
                      <span className="text-[#CBD5E1] flex items-center gap-1.5 font-medium">
                        <input
                          type="checkbox"
                          checked={includePreviousArrears}
                          onChange={(e) => setIncludePreviousArrears(e.target.checked)}
                          className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] focus:ring-offset-0 bg-[#1A2234] cursor-pointer"
                        />
                        <span>Include Previous Arrears:</span>
                      </span>
                      <span className="font-mono font-semibold text-rose-400">
                        +Rs {currentCustomerArrears.toFixed(2)}
                      </span>
                    </label>
                  )}

                  {currentCustomerAdvance > 0 && (
                    <div className="flex items-center justify-between font-medium">
                      <span className="text-[#4ADE80]">Advance Deducted:</span>
                      <span className="font-mono font-semibold text-[#4ADE80]">
                        -Rs {currentCustomerAdvance.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Keep change as advance toggle */}
              {!isCredit && cashDiff > 0 && (
                <label
                  className={`flex items-center gap-2 text-[#94A3B8] cursor-pointer select-none pt-0.5 ${
                    isPricingExpanded ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={keepChangeAsAdvance}
                    onChange={(e) => setKeepChangeAsAdvance(e.target.checked)}
                    className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] focus:ring-offset-0 bg-[#1A2234] cursor-pointer"
                  />
                  <span>Keep change (Rs {cashDiff.toFixed(2)}) as customer advance</span>
                </label>
              )}

              {/* Total Payable Banner */}
              <div
                className={`rounded-lg bg-[#0F1521] border border-[#1E293B] flex items-center justify-between ${
                  isPricingExpanded ? 'p-3.5 mt-1' : 'p-2.5 mt-1'
                }`}
              >
                <span
                  className={`font-semibold uppercase tracking-wider text-[#94A3B8] ${
                    isPricingExpanded ? 'text-xs sm:text-sm' : 'text-[11px]'
                  }`}
                >
                  Total Payable:
                </span>
                <span
                  className={`font-bold font-mono text-[#F8FAFC] tracking-tight ${
                    isPricingExpanded ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                  }`}
                >
                  Rs {finalPayable.toFixed(2)}
                </span>
              </div>

              {/* Primary Action Buttons */}
              <div className="pt-0.5">
                {/* Split-Button Group: Mark as Paid + Actions Dropdown */}
                <div
                  className={`w-full inline-flex items-stretch rounded-lg overflow-hidden bg-[#3B82F6] transition-opacity duration-150 ${
                    cart.length === 0 || checkoutLoading ? 'opacity-50' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActionMenuRect(null);
                      handleCompleteOrder(false);
                    }}
                    disabled={cart.length === 0 || checkoutLoading}
                    className={`flex-1 font-semibold bg-[#3B82F6] hover:bg-[#2563EB] active:bg-[#1D4ED8] text-white transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed text-center min-w-0 ${
                      isPricingExpanded ? 'py-2.5 px-3 text-xs sm:text-sm' : 'py-2 px-2.5 text-xs'
                    }`}
                  >
                    <CheckCircle2 className={`shrink-0 ${isPricingExpanded ? 'w-4 h-4' : 'w-3.5 h-3.5'}`} />
                    <span className="truncate">
                      {checkoutLoading
                        ? 'Processing...'
                        : isPartialPayment
                          ? `Confirm Partial (Rs ${cashVal.toFixed(2)})`
                          : isCredit
                            ? 'Confirm Bill'
                            : 'Complete Sale'}
                    </span>
                  </button>

                  {/* Seamless Inset Divider */}
                  <div className="w-px my-1.5 bg-white/25 shrink-0" />

                  {/* Actions Dropdown Trigger */}
                  <button
                    ref={actionTriggerRef}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (actionMenuRect) {
                        setActionMenuRect(null);
                      } else if (actionTriggerRef.current) {
                        const rect = actionTriggerRef.current.getBoundingClientRect();
                        setActionMenuRect({
                          bottom: window.innerHeight - rect.top + 6,
                          right: Math.max(8, window.innerWidth - rect.right)
                        });
                      }
                    }}
                    disabled={cart.length === 0 || checkoutLoading}
                    title="More bill actions"
                    aria-label="More bill actions"
                    className={`font-semibold bg-[#3B82F6] hover:bg-[#2563EB] active:bg-[#1D4ED8] text-white transition-colors duration-150 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0 px-3 ${
                      isPricingExpanded ? 'py-2.5' : 'py-2'
                    }`}
                  >
                    <ChevronUp
                      className={`shrink-0 transition-transform duration-150 ${
                        actionMenuRect ? 'rotate-180' : ''
                      } ${isPricingExpanded ? 'w-4 h-4' : 'w-3.5 h-3.5'}`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed 3-Dot Action Menu (avoids clipping inside Payment Box overflow) */}
      {actionMenuRect && (
        <div
          ref={actionMenuRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            bottom: `${actionMenuRect.bottom}px`,
            right: `${actionMenuRect.right}px`
          }}
          className="z-[90] w-48 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl py-1.5 text-xs text-[#F8FAFC] animate-in fade-in duration-100"
        >
          <button
            type="button"
            onClick={() => {
              setActionMenuRect(null);
              handlePrint();
            }}
            className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
            <span className="font-medium">View Bill</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActionMenuRect(null);
              if (cart.length === 0) {
                notify.error('Cart is empty');
                return;
              }
              setSmsPreviewSale(buildCartSaleSnapshot('Valued Customer', { forcePending: true }));
            }}
            className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
            <span className="font-medium">Send SMS Bill</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActionMenuRect(null);
              handleSendCartWhatsApp();
            }}
            className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
            <span className="font-medium">Send WhatsApp</span>
          </button>

          <div className="my-1 border-t border-[#1E293B]" />

          <button
            type="button"
            disabled={pendingLoading}
            onClick={() => {
              setActionMenuRect(null);
              handleDirectSavePending();
            }}
            className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-medium">{pendingLoading ? 'Saving...' : 'Save Pending'}</span>
          </button>
        </div>
      )}

      {/* Modals */}
      <Suspense fallback={null}>
        {previewInvoice && (
          <InvoicePreviewModal
            isOpen={!!previewInvoice}
            onClose={() => setPreviewInvoice(null)}
            invoiceData={previewInvoice}
            options={previewOptions}
          />
        )}
        {smsPreviewSale && (
          <SendSmsBillModal
            isOpen={!!smsPreviewSale}
            onClose={() => setSmsPreviewSale(null)}
            invoiceData={smsPreviewSale}
            initialPhone={smsPreviewSale.customerPhone || whatsappNumber || ''}
          />
        )}
      </Suspense>

      <DeleteConfirmModal
        isOpen={!!pendingToDelete}
        onClose={() => setPendingToDelete(null)}
        onConfirm={async () => {
          if (!pendingToDelete) return;
          try {
            await pendingOrderService.deletePendingOrder(pendingToDelete);
            if (refreshPOSData) refreshPOSData();
            notify.success('Pending sale deleted');
          } catch (e) {
            console.error(e);
            notify.error('Failed to delete');
          } finally {
            setPendingToDelete(null);
          }
        }}
        title="Delete Pending Sale?"
        message="Are you sure you want to delete this pending sale? This action cannot be undone."
      />
    </div>
  );
}
