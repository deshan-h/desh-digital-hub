import React, { useState, useMemo, useDeferredValue } from 'react';
import { Trash2, Minus, Plus, Star, ChevronDown, X, MessageCircle } from 'lucide-react';
import {
  FcPackage,
  FcPrint,
  FcTemplate,
  FcDocument,
  FcRules,
  FcImageFile,
  FcDataBackup,
  FcCommandLine,
  FcSettings,
  FcGlobe
} from 'react-icons/fc';

const ICON_MAP = {
  Package: FcPackage,
  Printer: FcPrint,
  Layers: FcTemplate,
  FileText: FcDocument,
  Type: FcRules,
  Image: FcImageFile,
  Download: FcDataBackup,
  Code: FcCommandLine,
  Settings: FcSettings,
  Globe: FcGlobe
};

export const POSItem = React.memo(({ item, addToCart, isFavorite, onToggleFavorite, cartQty = 0 }) => {
  const isSelected = cartQty > 0;
  return (
    <button
      type="button"
      onClick={() => addToCart(item)}
      className={`relative group flex flex-col text-left transition-all duration-150 rounded-[10px] h-24 w-full overflow-hidden cursor-pointer border ${
        isSelected
          ? 'bg-[#1D4ED8] hover:bg-[#1E40AF] border-[#60A5FA] shadow-md shadow-[#2563EB]/25'
          : 'bg-[#0F1521] hover:bg-[#2563EB] border-[#1F2A3F] hover:border-[#60A5FA]'
      }`}
    >
      <div
        className={`absolute top-2 right-2 p-1 z-20 rounded-md transition-colors cursor-pointer ${
          isSelected ? 'hover:bg-white/15' : 'hover:bg-white/15'
        }`}
        onClick={(e) => onToggleFavorite(e, item)}
        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      >
        <Star
          className={`w-3.5 h-3.5 transition-colors ${
            isFavorite
              ? 'text-amber-300 fill-amber-300'
              : isSelected
                ? 'text-white/75 hover:text-amber-300'
                : 'text-[#64748B] group-hover:text-white/80 hover:text-amber-300'
          }`}
        />
      </div>
      <div className="flex-1 p-3 flex items-start z-10 pr-8">
        <span className="font-semibold text-[#F8FAFC] text-xs leading-snug line-clamp-2">
          {item.name}
        </span>
      </div>
      <div
        className={`w-full px-3 py-1.5 border-t mt-auto z-10 flex items-center justify-between transition-colors duration-150 ${
          isSelected
            ? 'bg-black/15 border-white/15'
            : 'bg-[#141B2A] group-hover:bg-black/15 border-[#1F2A3F] group-hover:border-white/15'
        }`}
      >
        <span
          className={`font-semibold font-mono tabular-nums text-xs tracking-wide transition-colors ${
            isSelected
              ? 'text-white'
              : 'text-[#4ADE80] group-hover:text-white'
          }`}
        >
          {item.price === 0 ? 'Custom' : `Rs ${item.price.toFixed(2)}`}
        </span>
        {isSelected ? (
          <span className="text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
            Added &times;{cartQty}
          </span>
        ) : (
          <span className="text-[11px] text-[#64748B] group-hover:text-white font-medium transition-colors">
            + Add
          </span>
        )}
      </div>
    </button>
  );
});

export const CategoryTab = React.memo(({ cat, isActive, onClick }) => {
  let CatIcon = ICON_MAP[cat.category === 'Online Services' ? 'Globe' : (cat.icon || 'Package')] || FcPackage;
  if (cat.category === 'Favorites') CatIcon = Star;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative shrink-0 flex flex-col items-center w-28 h-24 border transition-colors duration-150 rounded-[12px] p-2 overflow-hidden cursor-pointer ${
        isActive
          ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
          : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3B82F6]/40'
      }`}
    >
      <div className="z-10 w-full h-full relative flex flex-col items-center">
        {CatIcon && (
          <CatIcon
            className={`w-6 h-6 mt-0.5 shrink-0 ${
              cat.category === 'Favorites' ? 'text-amber-300 fill-amber-300' : ''
            }`}
          />
        )}
        <div className="flex-1 w-full flex items-center justify-center mt-1">
          <span
            className={`text-[10px] font-semibold tracking-wider uppercase text-center leading-tight ${
              isActive ? 'text-[#60A5FA]' : 'text-[#CBD5E1]'
            }`}
          >
            {cat.category}
          </span>
        </div>
      </div>
    </button>
  );
});

export const CartItem = React.memo(({ item, updateCartItem, removeFromCart }) => (
  <div className="flex items-center justify-between py-2.5 px-1 border-b border-[#1F2A3F] group">
    <button
      type="button"
      onClick={() => removeFromCart(item.id)}
      className="text-[#64748B] hover:text-rose-400 mr-2 transition-colors cursor-pointer"
      title="Remove item"
    >
      <Trash2 className="w-4 h-4" />
    </button>
    <span className="font-medium text-xs text-[#CBD5E1] flex-1 truncate mr-2">{item.name}</span>
    <div className="flex items-center space-x-1 w-20 justify-center">
      <button
        type="button"
        onClick={() => updateCartItem(item.id, 'qty', Number(item.qty) - 1)}
        className="w-5 h-5 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Minus className="w-3 h-3" />
      </button>
      <input
        type="number"
        value={item.qty}
        onChange={(e) => updateCartItem(item.id, 'qty', e.target.value)}
        className="w-8 text-center text-xs font-semibold font-mono text-[#F8FAFC] bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded py-0.5 focus:outline-none transition-colors"
      />
      <button
        type="button"
        onClick={() => updateCartItem(item.id, 'qty', Number(item.qty) + 1)}
        className="w-5 h-5 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
    <div className="w-20 text-right">
      {item.id === 'cu-1' || String(item.id).startsWith('custom-') ? (
        <input
          type="number"
          value={item.price}
          onChange={(e) => updateCartItem(item.id, 'price', Number(e.target.value))}
          className="w-16 bg-[#1A2234] text-[#4ADE80] font-semibold font-mono px-1.5 py-1 rounded-md border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-right text-xs focus:outline-none"
        />
      ) : (
        <span className="text-[#F8FAFC] font-semibold font-mono text-xs">
          Rs {(item.price * item.qty).toFixed(2)}
        </span>
      )}
    </div>
  </div>
));

export const POSItemsGrid = React.memo(({
  filteredItems,
  handleAddToCart,
  favoriteItemIds,
  toggleFavorite,
  activeCategory,
  searchQuery,
  cart = []
}) => {
  const cartQtyMap = useMemo(() => {
    const map = {};
    (cart || []).forEach((c) => {
      if (c?.id !== undefined && c?.id !== null) {
        const key = String(c.id);
        map[key] = (map[key] || 0) + (Number(c.qty) || 1);
      }
    });
    return map;
  }, [cart]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 relative">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2.5 relative z-10 pb-1">
        {filteredItems.map((item) => (
          <POSItem
            key={`${item.id}-${item.name}`}
            item={item}
            addToCart={handleAddToCart}
            isFavorite={Array.isArray(favoriteItemIds) && favoriteItemIds.some((id) => String(id) === String(item.id))}
            onToggleFavorite={toggleFavorite}
            cartQty={cartQtyMap[String(item.id)] || 0}
          />
        ))}
      </div>
      {filteredItems.length === 0 && (
        <div className="text-center text-[#64748B] text-xs py-10">
          {activeCategory?.category === 'Favorites'
            ? 'No favorites yet. Click the star icon on any item to add it here.'
            : `No items found for "${searchQuery}"`}
        </div>
      )}
    </div>
  );
});

export const CustomerInput = React.memo(({
  customerName,
  setCustomerName,
  customersList = [],
  whatsappNumber,
  setWhatsappNumber,
  isCredit,
  favoriteCustomers = [],
  onToggleFavorite
}) => {
  const [localVal, setLocalVal] = useState(customerName);
  const [prevCustomerName, setPrevCustomerName] = useState(customerName);
  if (customerName !== prevCustomerName) {
    setPrevCustomerName(customerName);
    setLocalVal(customerName);
  }

  const deferredLocalVal = useDeferredValue(localVal);
  const [showDropdown, setShowDropdown] = useState(false);

  const commitChange = (val) => {
    setCustomerName(val);
    const matchedCustomer = customersList?.find((c) => c.name === val);
    if (matchedCustomer && matchedCustomer.phone && !whatsappNumber) {
      setWhatsappNumber(matchedCustomer.phone);
    }
  };

  const isCurrentFav = useMemo(() => {
    const trimmed = (localVal || '').trim().toLowerCase();
    if (!trimmed) return false;
    const match = customersList?.find((c) => c.name?.toLowerCase() === trimmed);
    if (match && match.mostVisited !== undefined) return Boolean(match.mostVisited);
    return favoriteCustomers?.some((n) => n?.toLowerCase() === trimmed) || false;
  }, [localVal, customersList, favoriteCustomers]);

  const filteredCustomers = useMemo(() => {
    const searchVal = deferredLocalVal.toLowerCase().trim();
    if (!customersList) return [];
    if (!searchVal) return customersList.slice(0, 30);

    const results = [];
    for (let i = 0; i < customersList.length; i++) {
      if (customersList[i].name?.toLowerCase().includes(searchVal)) {
        results.push(customersList[i]);
        if (results.length >= 30) break;
      }
    }
    return results;
  }, [customersList, deferredLocalVal]);

  return (
    <div className="flex-1 relative">
      <div className="relative">
        <input
          id="pos-customer-name-input"
          type="text"
          placeholder={isCredit ? 'Customer Name (Required for Credit)' : 'Customer Name (Required for Bill Print)'}
          value={localVal}
          onChange={(e) => {
            setLocalVal(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          onBlur={(e) => {
            const val = e.target.value;
            setTimeout(() => {
              setShowDropdown(false);
            }, 200);
            commitChange(val);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const val = e.target.value.trim().toLowerCase();
              if (val) {
                const exactMatch = customersList?.find((c) => c.name?.toLowerCase().startsWith(val));
                const match = exactMatch || customersList?.find((c) => c.name?.toLowerCase().includes(val));
                if (match && match.name !== localVal) {
                  e.preventDefault();
                  setLocalVal(match.name);
                  commitChange(match.name);
                  setShowDropdown(false);
                }
              }
            }
          }}
          className={`w-full text-xs bg-[#1A2234] border ${
            isCredit && !localVal.trim()
              ? 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500'
              : 'border-[#2A354D] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
          } focus:ring-1 text-[#F8FAFC] placeholder:text-[#64748B] rounded-lg pl-3 pr-14 py-2 focus:outline-none transition-colors duration-150`}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {localVal.trim() && onToggleFavorite && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onToggleFavorite(localVal.trim());
              }}
              className={`p-1 rounded-md border transition-colors cursor-pointer ${
                isCurrentFav
                  ? 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                  : 'border-[#2A354D] bg-[#141B2A] text-[#64748B] hover:text-amber-300 hover:border-amber-500/30'
              }`}
              title={isCurrentFav ? 'Favorited (Click to remove)' : 'Add to Favorites'}
            >
              <Star className={`w-3.5 h-3.5 ${isCurrentFav ? 'fill-amber-300 text-amber-300' : 'text-current'}`} />
            </button>
          )}
          <button
            type="button"
            className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer p-1 hover:bg-[#232D44] rounded-md transition-colors"
            onClick={() => setShowDropdown(!showDropdown)}
            title="Toggle customer list"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {showDropdown && filteredCustomers.length > 0 && (
        <div
          className="absolute z-[70] bottom-full mb-1.5 w-full max-h-52 overflow-y-auto bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] shadow-xl custom-scrollbar py-1"
          style={{ colorScheme: 'dark' }}
        >
          {filteredCustomers.map((c, idx) => {
            const isFav =
              Boolean(c.mostVisited) ||
              (favoriteCustomers && favoriteCustomers.some((n) => n?.toLowerCase() === c.name?.toLowerCase()));
            return (
              <div
                key={idx}
                className="px-3 py-2 hover:bg-[#1A2234] cursor-pointer text-[#CBD5E1] hover:text-[#F8FAFC] text-xs font-medium border-b border-[#1F2A3F] last:border-0 flex items-center justify-between transition-colors group"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setLocalVal(c.name);
                  commitChange(c.name);
                  setShowDropdown(false);
                }}
              >
                <div className="flex items-center gap-2 truncate">
                  {onToggleFavorite && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onToggleFavorite(c);
                      }}
                      className="p-1 rounded hover:bg-[#232D44] transition-colors shrink-0 cursor-pointer"
                      title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          isFav ? 'text-amber-300 fill-amber-300' : 'text-[#64748B] group-hover:text-[#94A3B8]'
                        }`}
                      />
                    </button>
                  )}
                  <span className="truncate">{c.name}</span>
                </div>
                {c.phone && (
                  <span className="text-[#94A3B8] text-[11px] font-mono bg-[#0F1521] px-1.5 py-0.5 rounded border border-[#1E293B] shrink-0">
                    {c.phone}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

export const SavePendingModal = ({
  isOpen,
  onClose,
  pendingCustomerName,
  setPendingCustomerName,
  customersList,
  pendingWhatsappNumber,
  setPendingWhatsappNumber,
  favoriteCustomerNames,
  toggleCustomerFavorite,
  handleSavePending,
  pendingLoading
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#0B0F17]/80 z-[60] flex items-center justify-center p-4">
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-md overflow-visible shadow-2xl">
        <div className="px-5 py-3.5 bg-[#0F1521] border-b border-[#1E293B] rounded-t-[12px] flex justify-between items-center">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Save Pending Sale</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium text-[#94A3B8]">Customer Details</span>
            <CustomerInput
              customerName={pendingCustomerName}
              setCustomerName={setPendingCustomerName}
              customersList={customersList}
              whatsappNumber={pendingWhatsappNumber}
              setWhatsappNumber={setPendingWhatsappNumber}
              isCredit={true}
              favoriteCustomers={favoriteCustomerNames}
              onToggleFavorite={toggleCustomerFavorite}
            />
          </div>
          <button
            type="button"
            onClick={handleSavePending}
            disabled={pendingLoading || !pendingCustomerName.trim()}
            className="w-full bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold py-2.5 rounded-lg text-xs transition-colors duration-150 disabled:opacity-50 cursor-pointer"
          >
            {pendingLoading ? 'Saving...' : 'Save Pending Sale'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const POSReminderModal = ({
  data,
  onClose,
  reminderWhatsapp,
  setReminderWhatsapp,
  handleSendReminder,
  isUpdatingCustomer
}) => {
  if (!data) return null;

  return (
    <div className="fixed inset-0 bg-[#0B0F17]/80 z-[60] flex items-center justify-center p-4">
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-sm overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-[#0F1521] border-b border-[#1E293B] flex justify-between items-center">
          <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#60A5FA]" />
            <span>Send Reminder</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-xs text-[#CBD5E1]">
            Send a WhatsApp message to <span className="text-[#F8FAFC] font-semibold">{data.order?.note}</span> that their sale is ready.
          </p>
          <div>
            <label className="text-[11px] font-medium text-[#94A3B8] mb-1.5 block">
              WhatsApp Number
            </label>
            <input
              type="text"
              autoFocus
              value={reminderWhatsapp}
              onChange={(e) => setReminderWhatsapp(e.target.value)}
              placeholder="07XXXXXXXX"
              className="w-full text-sm bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] rounded-lg px-3 py-2 focus:outline-none transition-colors font-mono"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendReminder();
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleSendReminder}
            disabled={!reminderWhatsapp.trim() || isUpdatingCustomer}
            className="w-full bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold py-2.5 rounded-lg text-xs transition-colors duration-150 disabled:opacity-50 cursor-pointer"
          >
            {isUpdatingCustomer ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </div>
    </div>
  );
};
