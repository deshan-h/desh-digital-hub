import { useState, useEffect, useRef } from 'react';
import { parseTimestamp } from '../../utils/helpers';
import {
  Plus,
  User,
  Phone,
  MapPin,
  CheckCircle,
  RotateCcw,
  Trash2,
  Clock,
  X,
  ChevronDown,
  Search,
  DollarSign,
  Users,
  RefreshCw,
  Star,
  Edit,
  Eye,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const WhatsAppIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

/** Top header bar with view switcher, refresh action, and primary add trigger. */
export function CustomersHeader({
  activeCustomersTab,
  onTabChange,
  pendingCount,
  totalCustomersCount,
  loading,
  onRefresh,
  isAddFormOpen,
  onToggleAddForm
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
          Customers &amp; Dues
        </h1>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          Manage customer directory, credit balances, and account settlements
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented Tab Switcher */}
        <div className="flex items-center gap-1 bg-[#0F1521] border border-[#1E293B] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => onTabChange('dues')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors duration-150 cursor-pointer ${
              activeCustomersTab === 'dues'
                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Outstanding Dues</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                activeCustomersTab === 'dues'
                  ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                  : 'bg-[#1A2234] text-rose-400'
              }`}
            >
              {pendingCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('all')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors duration-150 cursor-pointer ${
              activeCustomersTab === 'all'
                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Customer Directory</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                activeCustomersTab === 'all'
                  ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                  : 'bg-[#1A2234] text-[#94A3B8]'
              }`}
            >
              {totalCustomersCount}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="p-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] transition-colors duration-150 cursor-pointer shrink-0"
          title="Refresh customer records"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#3B82F6]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={onToggleAddForm}
          className={`px-3.5 py-2 rounded-lg font-semibold text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0 ${
            isAddFormOpen
              ? 'bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1]'
              : 'bg-[#3B82F6] hover:bg-[#2563EB] text-white'
          }`}
        >
          {isAddFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
          <span>{isAddFormOpen ? 'Close Form' : activeCustomersTab === 'all' ? 'Add Customer' : 'Add Due'}</span>
        </button>
      </div>
    </div>
  );
}

/** 4-column interactive KPI summary row for customer balances and directory stats. */
export function CustomersKpiCards({
  totalCustomersCount,
  favoriteCount,
  totalPendingDues,
  pendingAccountsCount,
  totalAdvanceDues,
  advanceAccountsCount,
  settledAccountsCount,
  activeCustomersTab,
  duesStatusFilter,
  onSelectCard
}) {
  const cards = [
    {
      id: 'directory',
      label: 'Total Customers',
      value: totalCustomersCount,
      subtext: `${favoriteCount} frequent / starred`,
      isActive: activeCustomersTab === 'all',
      activeBorder: 'border-[#3B82F6]/50',
      indicator: <Users className="w-4 h-4 text-[#3B82F6]" />
    },
    {
      id: 'pending',
      label: 'Outstanding Dues',
      value: `Rs. ${totalPendingDues.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: `${pendingAccountsCount} accounts with arrears`,
      isActive: activeCustomersTab === 'dues' && duesStatusFilter === 'PENDING',
      activeBorder: 'border-rose-500/50',
      indicator: <span className="w-2.5 h-2.5 rounded-full bg-rose-400 ring-4 ring-rose-400/15" />
    },
    {
      id: 'advance',
      label: 'Advance Balances',
      value: `Rs. ${totalAdvanceDues.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: `${advanceAccountsCount} accounts in credit`,
      isActive: activeCustomersTab === 'dues' && duesStatusFilter === 'ADVANCE',
      activeBorder: 'border-amber-400/50',
      indicator: <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-4 ring-amber-400/15" />
    },
    {
      id: 'settled',
      label: 'Settled Accounts',
      value: settledAccountsCount,
      subtext: 'Zero outstanding balance',
      isActive: activeCustomersTab === 'dues' && duesStatusFilter === 'SETTLED',
      activeBorder: 'border-[#22C55E]/50',
      indicator: <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-4 ring-[#22C55E]/15" />
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 shrink-0">
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          onClick={() => onSelectCard(card.id)}
          className={`text-left bg-[#141B2A] border rounded-[12px] p-4 flex flex-col justify-between transition-colors duration-150 cursor-pointer ${
            card.isActive ? card.activeBorder : 'border-[#1F2A3F] hover:border-[#2A354D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">{card.label}</span>
            {card.indicator}
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#F8FAFC] font-mono mt-1.5 truncate">
            {card.value}
          </div>
          <span className="text-[11px] text-[#64748B] mt-1">{card.subtext}</span>
        </button>
      ))}
    </div>
  );
}

/** Search input, area/phone/sort/status filter controls, and reset action. */
export function CustomersFiltersBar({
  searchCustomer,
  onSearchCustomerChange,
  searchArea,
  onSearchAreaChange,
  uniqueAreas,
  searchPhone,
  onSearchPhoneChange,
  sortBy,
  onSortByChange,
  activeCustomersTab,
  duesStatusFilter,
  onDuesStatusFilterChange,
  hasActiveFilters,
  onResetFilters,
  filteredCount
}) {
  return (
    <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-2.5 flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
      {/* Main Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder="Search customer name, phone, area..."
          value={searchCustomer}
          onChange={(e) => onSearchCustomerChange(e.target.value)}
          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-8 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150"
        />
        {searchCustomer && (
          <button
            type="button"
            onClick={() => onSearchCustomerChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Area Filter */}
      <div className="relative">
        <MapPin className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <select
          value={searchArea}
          onChange={(e) => onSearchAreaChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-8 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer max-w-[165px] truncate"
        >
          <option value="">All Areas</option>
          {uniqueAreas.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* Phone Filter */}
      <div className="relative w-36 sm:w-40">
        <Phone className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder="Filter phone..."
          value={searchPhone}
          onChange={(e) => onSearchPhoneChange(e.target.value)}
          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors duration-150"
        />
      </div>

      {/* Balance Status (Dues Tab) */}
      {activeCustomersTab === 'dues' && (
        <div className="relative">
          <select
            value={duesStatusFilter}
            onChange={(e) => onDuesStatusFilterChange(e.target.value)}
            className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Active Balances</option>
            <option value="PENDING">Pending Dues Only</option>
            <option value="ADVANCE">Advance Balances Only</option>
            <option value="SETTLED">Settled Accounts</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      )}

      {/* Sort By */}
      <div className="relative">
        <select
          value={sortBy}
          onChange={(e) => onSortByChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
        >
          <option value="due-desc">Highest Due (Rs ↓)</option>
          <option value="advance-desc">Advance Balance (Rs ↓)</option>
          <option value="fav-desc">Favorites First</option>
          <option value="name-asc">Customer Name (A-Z)</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* Reset Button */}
      <button
        type="button"
        onClick={onResetFilters}
        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0 ${
          hasActiveFilters
            ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
            : 'bg-[#1A2234] hover:bg-[#232D44] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
        }`}
        title="Reset all filters"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset</span>
      </button>

      {/* Filtered Count */}
      <span className="ml-auto xl:ml-0 px-2.5 py-1 rounded-md bg-[#0F1521] border border-[#1E293B] text-[11px] font-mono text-[#94A3B8] shrink-0">
        {filteredCount} {filteredCount === 1 ? 'client' : 'clients'}
      </span>
    </div>
  );
}

/** Inline form card to create a new customer or log a manual due entry. */
export const AddCustomerForm = ({
  name,
  setName,
  phone,
  setPhone,
  area,
  setArea,
  amount,
  setAmount,
  isPosArrears,
  setIsPosArrears,
  isSubmitting,
  handleSubmit,
  activeCustomersTab,
  directoryRecords,
  onClose
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="shrink-0 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-visible">
      <div className="bg-[#0F1521] border-b border-[#1E293B] px-4 py-3 rounded-t-[12px] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#3B82F6]/15 border border-[#3B82F6]/40 flex items-center justify-center text-[#60A5FA]">
            <Plus className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">
            {activeCustomersTab === 'all' ? 'Add New Customer' : 'Add Manual Due Record'}
          </h2>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer"
            title="Close form"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className={`p-4 grid grid-cols-1 md:grid-cols-2 ${
          activeCustomersTab === 'dues' ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
        } gap-3.5 items-end`}
      >
        <div>
          <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
            Customer Name *
          </label>
          <div className="relative">
            <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none z-10" />
            {activeCustomersTab === 'dues' ? (
              <div className="relative w-full" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] focus:outline-none transition-colors cursor-pointer flex justify-between items-center text-left"
                >
                  <span className={name ? 'text-[#F8FAFC] truncate' : 'text-[#64748B]'}>
                    {name || 'Select Customer'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                </button>

                {isDropdownOpen && (
                  <div className="absolute z-50 mt-1 w-full max-h-52 overflow-y-auto bg-[#141B2A] border border-[#2A354D] rounded-lg shadow-xl custom-scrollbar py-1">
                    {directoryRecords?.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-[#64748B]">No customers found</div>
                    ) : (
                      directoryRecords?.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="w-full text-left px-3 py-2 text-xs text-[#CBD5E1] hover:bg-[#1A2234] hover:text-[#60A5FA] cursor-pointer transition-colors truncate"
                          onClick={() => {
                            setName(c.name);
                            if (c.phone) setPhone(c.phone);
                            if (c.area) setArea(c.area);
                            setIsDropdownOpen(false);
                          }}
                        >
                          {c.name}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors"
                placeholder="e.g. Nimal Perera"
              />
            )}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
            Phone Number *
          </label>
          <div className="relative">
            <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors"
              placeholder="e.g. 0712345678"
            />
          </div>
        </div>

        {activeCustomersTab === 'all' && (
          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
              Area / Town
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors"
                placeholder="e.g. Melsiripura town"
              />
            </div>
          </div>
        )}

        {activeCustomersTab === 'dues' && (
          <>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
                Amount (Rs) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] font-semibold text-xs">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
                Arrears Type
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsPosArrears(false)}
                  className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    !isPosArrears
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-400'
                      : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Other
                </button>
                <button
                  type="button"
                  onClick={() => setIsPosArrears(true)}
                  className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    isPosArrears
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                      : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  POS Sale
                </button>
              </div>
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs py-2 px-4 rounded-lg transition-colors duration-150 disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? 'Saving...' : 'Save Record'}
        </button>
      </form>
    </div>
  );
};

/** Paginated customers & dues data table with inline phone/area editing and quick settle. */
export function CustomersTable({
  loading,
  paginatedGroups,
  totalFilteredCount,
  safeCurrentPage,
  totalPages,
  pageSize,
  pageNumbers,
  activeCustomersTab,
  editingRecordId,
  editingField,
  editingValue,
  setEditingValue,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  payingRecordId,
  payingAmount,
  setPayingAmount,
  onStartPay,
  onCancelPay,
  onConfirmPay,
  onToggleFavorite,
  onSelectCustomer,
  onWhatsAppReminder,
  onDeleteCustomerOrGroup,
  onResetFilters,
  onPageChange
}) {
  return (
    <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden flex-1 min-h-0 flex flex-col">
      <div className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#0F1521] border-b border-[#1E293B]">
            <tr className="text-[#64748B] text-[10px] uppercase font-semibold tracking-wider">
              <th className="py-3 px-3 text-center w-10">★</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Customer Name</th>
              <th className="py-3 px-3.5 whitespace-nowrap w-40">Phone Number</th>
              <th className="py-3 px-3.5 whitespace-nowrap w-40 hidden sm:table-cell">Area / Town</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap w-44">
                {activeCustomersTab === 'all' ? 'Account Balance' : 'Outstanding Balance'}
              </th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap w-44">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2A3F]">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-14 text-center text-[#94A3B8]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-[#3B82F6]" />
                    <span className="text-xs font-medium">Loading customer records...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedGroups.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-[#64748B]">
                    <Users className="w-9 h-9 stroke-[1.5] text-[#64748B]" />
                    <p className="text-sm font-semibold text-[#CBD5E1]">No customer records found</p>
                    <p className="text-xs text-[#64748B]">Try adjusting your search or active filters.</p>
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="mt-2 px-3 py-1.5 bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] hover:text-[#F8FAFC] rounded-lg text-xs font-medium border border-[#2A354D] transition-colors cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedGroups.map((group) => {
                const isPaying = payingRecordId === group.nameKey;
                const isEditingPhone = editingRecordId === group.nameKey && editingField === 'phone';
                const isEditingArea = editingRecordId === group.nameKey && editingField === 'area';

                return (
                  <tr
                    key={group.nameKey}
                    className="hover:bg-[#1A2234]/50 transition-colors duration-150 group cursor-pointer"
                    onClick={() => onSelectCustomer(group)}
                  >
                    {/* Favorite Star */}
                    <td
                      className="py-2.5 px-3 text-center align-middle"
                      onClick={(e) => onToggleFavorite(group, e)}
                    >
                      <Star
                        className={`w-4 h-4 transition-colors cursor-pointer inline-block ${
                          group.mostVisited
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-[#64748B] hover:text-amber-400'
                        }`}
                      />
                    </td>

                    {/* Customer Name */}
                    <td className="py-2.5 px-3.5 align-middle">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center font-semibold text-xs text-[#CBD5E1] shrink-0">
                          {(group.name || 'C').substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F8FAFC] text-xs truncate max-w-[200px]">
                            {group.name}
                          </div>
                          {group.records.length > 0 && (
                            <div className="text-[11px] text-[#64748B]">
                              {group.records.length} {group.records.length === 1 ? 'entry' : 'entries'}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td
                      className="py-2.5 px-3.5 align-middle font-mono text-[#CBD5E1]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isEditingPhone ? (
                        <div className="flex items-center gap-1 bg-[#1A2234] rounded-lg px-1.5 py-1 border border-[#3B82F6]">
                          <input
                            type="text"
                            value={editingValue}
                            autoFocus
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') onSaveEdit(group, 'phone');
                              if (e.key === 'Escape') onCancelEdit();
                            }}
                            className="bg-transparent text-[#F8FAFC] text-xs px-1 w-24 outline-none font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => onSaveEdit(group, 'phone')}
                            className="text-[#22C55E] hover:opacity-80 cursor-pointer"
                            title="Save phone"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={onCancelEdit}
                            className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 group/phone">
                          <span className="text-xs">
                            {group.phone || <span className="text-[#64748B] italic font-sans">No phone</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => onStartEdit(group.nameKey, 'phone', group.phone || '')}
                            className="opacity-0 group-hover/phone:opacity-100 text-[#64748B] hover:text-[#60A5FA] p-0.5 transition-opacity cursor-pointer"
                            title="Edit phone"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Area */}
                    <td
                      className="py-2.5 px-3.5 align-middle hidden sm:table-cell"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isEditingArea ? (
                        <div className="flex items-center gap-1 bg-[#1A2234] rounded-lg px-1.5 py-1 border border-[#3B82F6]">
                          <input
                            type="text"
                            value={editingValue}
                            autoFocus
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') onSaveEdit(group, 'area');
                              if (e.key === 'Escape') onCancelEdit();
                            }}
                            className="bg-transparent text-[#F8FAFC] text-xs px-1 w-24 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => onSaveEdit(group, 'area')}
                            className="text-[#22C55E] hover:opacity-80 cursor-pointer"
                            title="Save area"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={onCancelEdit}
                            className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 group/area">
                          <span className="text-xs text-[#94A3B8]">
                            {group.area || <span className="text-[#64748B] italic">None</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => onStartEdit(group.nameKey, 'area', group.area || '')}
                            className="opacity-0 group-hover/area:opacity-100 text-[#64748B] hover:text-[#60A5FA] p-0.5 transition-opacity cursor-pointer"
                            title="Edit area"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Balance / Status */}
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap align-middle">
                      {group.hasPending ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 font-mono font-semibold text-rose-400 text-xs">
                          -Rs. {group.totalPending.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      ) : group.hasAdvance ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/40 font-mono font-semibold text-[#60A5FA] text-xs">
                          +Rs. {group.advanceBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#22C55E]/10 border border-[#22C55E]/30 font-medium text-[#22C55E] text-[11px]">
                          Settled
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      className="py-2.5 px-3.5 text-right whitespace-nowrap align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        {isPaying ? (
                          <div className="flex items-center gap-1 bg-[#1A2234] px-1.5 py-1 rounded-lg border border-[#3B82F6]">
                            <input
                              type="number"
                              placeholder="Amount"
                              value={payingAmount}
                              onChange={(e) => setPayingAmount(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') onConfirmPay(group);
                                if (e.key === 'Escape') onCancelPay();
                              }}
                              className="bg-transparent text-xs text-[#22C55E] font-mono font-semibold w-20 px-1 outline-none text-right"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => onConfirmPay(group)}
                              className="p-1 bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25 rounded cursor-pointer"
                              title="Confirm Payment"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={onCancelPay}
                              className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            {group.hasPending && (
                              <button
                                type="button"
                                onClick={() => onWhatsAppReminder(group)}
                                className="p-1.5 rounded-lg bg-[#22C55E]/10 hover:bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/30 transition-colors cursor-pointer"
                                title="Send WhatsApp Reminder"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {!group.hasAdvance && (
                              <button
                                type="button"
                                onClick={() => onStartPay(group)}
                                className="px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border border-[#3B82F6]/40 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Pay
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onSelectCustomer(group)}
                              className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] border border-[#2A354D] transition-colors cursor-pointer"
                              title="View Customer Records"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => onDeleteCustomerOrGroup(group)}
                              className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-rose-500/15 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/30 transition-colors cursor-pointer"
                              title={activeCustomersTab === 'all' ? 'Delete Customer' : 'Clear Dues'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer / Pagination */}
      <div className="px-4 py-2.5 border-t border-[#1F2A3F] bg-[#0F1521] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex items-center gap-3 text-[#64748B]">
          <span>
            {totalFilteredCount === 0
              ? 'Showing 0 results'
              : `Showing ${(safeCurrentPage - 1) * pageSize + 1}–${Math.min(
                  safeCurrentPage * pageSize,
                  totalFilteredCount
                )} of ${totalFilteredCount} customers`}
          </span>
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8] px-2 py-0.5 rounded bg-[#141B2A] border border-[#1F2A3F]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
            {activeCustomersTab === 'dues' ? 'Outstanding Dues' : 'Directory'}
          </span>
        </div>

        <div className="flex items-center gap-1 self-end sm:self-auto">
          <button
            type="button"
            disabled={safeCurrentPage <= 1}
            onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
            className="px-2.5 py-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          {pageNumbers.map((page) => {
            const isActive = page === safeCurrentPage;
            return (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`w-7 h-7 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
                }`}
              >
                {page}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safeCurrentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, safeCurrentPage + 1))}
            className="px-2.5 py-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer inline-flex items-center gap-1"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Modal showing a customer's billing & payment history with inline settlement controls. */
export const CustomerHistoryModal = ({
  customer,
  onClose,
  isAdmin,
  payingRecordId,
  setPayingRecordId,
  payingAmount,
  setPayingAmount,
  handlePartialPayment,
  toggleStatus,
  handleDelete,
  onSendWhatsAppReminder
}) => {
  if (!customer) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/80">
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Elevated Modal Header */}
        <div className="px-5 py-4 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-[#F8FAFC] truncate">{customer.name}</h3>
            <div className="text-xs text-[#94A3B8] flex flex-wrap gap-3 mt-1 items-center">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#3B82F6]" />
                {customer.area || '-'}
              </span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Phone className="w-3.5 h-3.5 text-[#3B82F6]" />
                {customer.phone || '-'}
              </span>
              {customer.hasPending && (
                <span className="inline-flex items-center gap-1 text-rose-400 font-mono font-semibold text-xs bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/30">
                  <AlertCircle className="w-3 h-3" />
                  Due: Rs. {Number(customer.totalPending).toFixed(2)}
                </span>
              )}
              {customer.hasAdvance && (
                <span className="inline-flex items-center gap-1 text-[#60A5FA] font-mono font-semibold text-xs bg-[#3B82F6]/15 px-2 py-0.5 rounded-full border border-[#3B82F6]/40">
                  Advance: Rs. {Number(customer.advanceBalance).toFixed(2)}
                </span>
              )}
              {!customer.hasPending && !customer.hasAdvance && (
                <span className="inline-flex items-center gap-1 text-[#22C55E] font-medium text-xs bg-[#22C55E]/10 px-2 py-0.5 rounded-full border border-[#22C55E]/30">
                  <CheckCircle2 className="w-3 h-3" />
                  Settled
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {customer.hasPending && onSendWhatsAppReminder && (
              <button
                type="button"
                onClick={() => onSendWhatsAppReminder(customer)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E] hover:text-white transition-colors text-xs font-semibold cursor-pointer"
                title="Send WhatsApp Due Reminder"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
                <span>WhatsApp Reminder</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] rounded-lg transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable History Timeline */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          {customer.records.length === 0 ? (
            <div className="text-center text-[#64748B] py-12 flex flex-col items-center">
              <Clock className="w-10 h-10 mb-2.5 text-[#64748B]" />
              <p className="text-sm font-medium text-[#CBD5E1]">No billing history</p>
              <p className="text-xs text-[#64748B] mt-0.5">This customer has no due or payment records yet.</p>
            </div>
          ) : (
            <div className="relative border-l border-[#1F2A3F] space-y-3 pb-1 ml-2">
              {customer.records.map((record) => {
                const isPayment = record.type === 'Payment';
                const isPending = !isPayment && record.status === 'Pending';

                return (
                  <div key={record.id} className="relative pl-5">
                    <div
                      className={`absolute -left-[6px] top-4 w-2.5 h-2.5 rounded-full border-2 border-[#141B2A] ${
                        isPending ? 'bg-amber-400' : 'bg-[#22C55E]'
                      }`}
                    />

                    <div
                      className={`bg-[#0F1521] border border-[#1F2A3F] rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        !isPending && !isPayment ? 'opacity-75 hover:opacity-100 transition-opacity' : ''
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-5">
                        <span className="text-[11px] font-medium text-[#94A3B8] min-w-[82px]">
                          {record.timestamp
                            ? parseTimestamp(record.timestamp).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })
                            : 'Just now'}
                        </span>

                        <span
                          className={`font-mono font-bold text-sm ${
                            isPayment
                              ? 'text-[#22C55E]'
                              : isPending
                              ? 'text-rose-400'
                              : 'text-[#22C55E]'
                          }`}
                        >
                          {isPayment ? '-' : ''}Rs {Number(record.amount || 0).toFixed(2)}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {isPayment ? (
                            <span className="text-[10px] uppercase tracking-wider font-semibold bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30 px-2 py-0.5 rounded-full">
                              Payment
                            </span>
                          ) : isPending ? (
                            <span className="text-[10px] uppercase tracking-wider font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">
                              Pending
                            </span>
                          ) : (
                            <span className="text-[10px] uppercase tracking-wider font-semibold bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30 px-2 py-0.5 rounded-full">
                              Paid
                            </span>
                          )}
                          {record.description && (
                            <span className="text-[11px] text-[#64748B] truncate max-w-[180px]">
                              {record.description}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 justify-end sm:justify-start">
                        {isPayment ? (
                          isAdmin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(record.id);
                                onClose();
                              }}
                              className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-rose-500/15 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/30 transition-colors cursor-pointer"
                              title="Delete Payment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        ) : (
                          <>
                            {isPending ? (
                              payingRecordId === record.id ? (
                                <div
                                  className="flex items-center gap-1.5 bg-[#1A2234] border border-[#3B82F6] rounded-lg px-2 py-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span className="text-[#94A3B8] text-xs font-semibold">Rs</span>
                                  <input
                                    type="number"
                                    value={payingAmount}
                                    onChange={(e) => setPayingAmount(e.target.value)}
                                    className="w-20 bg-transparent text-[#F8FAFC] text-xs font-mono font-semibold focus:outline-none"
                                    autoFocus
                                    placeholder="0.00"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        handlePartialPayment(record, payingAmount, customer);
                                        onClose();
                                      } else if (e.key === 'Escape') {
                                        setPayingRecordId(null);
                                      }
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handlePartialPayment(record, payingAmount, customer);
                                      onClose();
                                    }}
                                    className="p-1 bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25 rounded cursor-pointer"
                                    title="Confirm"
                                  >
                                    <CheckCircle className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPayingRecordId(null)}
                                    className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] rounded cursor-pointer"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPayingRecordId(record.id);
                                    setPayingAmount(record.amount.toString());
                                  }}
                                  className="p-1.5 rounded-lg transition-colors bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30 hover:bg-[#22C55E]/20 cursor-pointer"
                                  title="Mark as Paid"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleStatus(record, customer);
                                  onClose();
                                }}
                                className="p-1.5 rounded-lg transition-colors bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer"
                                title="Undo Paid"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete(record.id);
                                  onClose();
                                }}
                                className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-rose-500/15 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/30 transition-colors cursor-pointer"
                                title="Delete Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/** Modal prompting for a missing/invalid customer phone number before sending WhatsApp reminder. */
export const CustomerPhoneModal = ({
  isOpen,
  customer,
  phoneInput,
  setPhoneInput,
  onClose,
  onSaveAndSend,
  isSaving
}) => {
  if (!isOpen || !customer) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/80">
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-md shadow-2xl overflow-hidden">
        {/* Elevated Modal Header */}
        <div className="px-5 py-4 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E]">
              <WhatsAppIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8FAFC]">WhatsApp Reminder</h3>
              <p className="text-xs text-[#94A3B8]">Add phone number to send reminder</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-[#1A2234] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-[#0F1521] border border-[#1F2A3F] rounded-lg p-3 flex justify-between items-center">
            <div>
              <span className="text-[11px] text-[#64748B] block">Customer</span>
              <span className="text-xs font-semibold text-[#F8FAFC]">{customer.name}</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[#64748B] block">Due Amount</span>
              <span className="text-xs font-mono font-bold text-rose-400">
                Rs. {Number(customer.totalPending).toFixed(2)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
              Phone / WhatsApp Number *
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g. 071 234 5678"
                autoFocus
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onSaveAndSend();
                  }
                }}
              />
            </div>
            <p className="text-[11px] text-[#64748B] mt-1.5">
              This phone number will be saved to the customer&apos;s account for future notices.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#0F1521] border-t border-[#1E293B]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] bg-[#1A2234] hover:bg-[#232D44] rounded-lg transition-colors border border-[#2A354D] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSaveAndSend}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save & Send WhatsApp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
