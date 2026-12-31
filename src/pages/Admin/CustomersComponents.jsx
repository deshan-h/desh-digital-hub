import { useState, useEffect, useRef } from 'react';
import { parseTimestamp } from '../../utils/helpers';
import { validateTextLkPhone, findDuplicateCustomer } from '../../services/smsService';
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
  AlertCircle,
  MessageSquare,
  MoreVertical,
  Upload,
  GitMerge,
  Loader2
} from 'lucide-react';

export const WhatsAppIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

/** Top header bar with dynamic sub-view title, refresh action, CSV import, and add trigger. */
export function CustomersHeader({
  activeCustomersTab,
  loading,
  onRefresh,
  onOpenCsvImport,
  isAddFormOpen,
  onToggleAddForm
}) {
  const isDirectory = activeCustomersTab === 'all';
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
          {isDirectory ? 'Customer Directory' : 'Customers & Dues'}
        </h1>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          {isDirectory
            ? 'Manage saved customer contacts, phone numbers, areas, and CSV imports'
            : 'Track customer credit balances, overdue payments, and account settlements'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="p-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] transition-colors duration-150 cursor-pointer shrink-0"
          title="Refresh customer records"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#3B82F6]' : ''}`} />
        </button>

        {isDirectory && onOpenCsvImport && (
          <button
            type="button"
            onClick={onOpenCsvImport}
            className="px-3 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] font-semibold text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Import Google Contacts CSV"
          >
            <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Import CSV</span>
          </button>
        )}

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
          <span>{isAddFormOpen ? 'Close Form' : isDirectory ? 'Add Customer' : 'Add Due'}</span>
        </button>
      </div>
    </div>
  );
}

/** 4-column interactive KPI summary row for customer balances and directory stats. */
export function CustomersKpiCards({
  totalCustomersCount,
  favoriteCount,
  withPhoneCount = 0,
  areasCount = 0,
  totalPendingDues,
  pendingAccountsCount,
  totalAdvanceDues,
  advanceAccountsCount,
  settledAccountsCount,
  activeCustomersTab,
  duesStatusFilter,
  onSelectCard
}) {
  const isDirectory = activeCustomersTab === 'all';
  const cards = isDirectory
    ? [
        {
          id: 'directory',
          label: 'Total Contacts',
          value: totalCustomersCount,
          subtext: `${favoriteCount} starred contacts`,
          isActive: true,
          activeBorder: 'border-[#3B82F6]/50',
          indicator: <Users className="w-4 h-4 text-[#3B82F6]" />
        },
        {
          id: 'starred',
          label: 'Starred / Favorites',
          value: favoriteCount,
          subtext: 'Auto Top 10 (3-mo bill count)',
          isActive: false,
          activeBorder: 'border-amber-400/50',
          indicator: <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
        },
        {
          id: 'phones',
          label: 'Phone Saved',
          value: withPhoneCount,
          subtext: 'Ready for SMS & WhatsApp',
          isActive: false,
          activeBorder: 'border-[#22C55E]/50',
          indicator: <Phone className="w-4 h-4 text-[#22C55E]" />
        },
        {
          id: 'areas',
          label: 'Areas Covered',
          value: areasCount,
          subtext: 'Distinct customer towns',
          isActive: false,
          activeBorder: 'border-[#3B82F6]/50',
          indicator: <MapPin className="w-4 h-4 text-[#60A5FA]" />
        }
      ]
    : [
        {
          id: 'pending',
          label: 'Outstanding Dues',
          value: `Rs. ${totalPendingDues.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          subtext: `${pendingAccountsCount} accounts with arrears`,
          isActive: duesStatusFilter === 'PENDING',
          activeBorder: 'border-rose-500/50',
          indicator: <span className="w-2.5 h-2.5 rounded-full bg-rose-400 ring-4 ring-rose-400/15" />
        },
        {
          id: 'advance',
          label: 'Advance Balances',
          value: `Rs. ${totalAdvanceDues.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          subtext: `${advanceAccountsCount} accounts in credit`,
          isActive: duesStatusFilter === 'ADVANCE',
          activeBorder: 'border-amber-400/50',
          indicator: <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-4 ring-amber-400/15" />
        },
        {
          id: 'net',
          label: 'Net Receivable',
          value: `Rs. ${(totalPendingDues - totalAdvanceDues).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          subtext: 'Dues minus advances',
          isActive: duesStatusFilter === 'ALL',
          activeBorder: 'border-[#3B82F6]/50',
          indicator: <DollarSign className="w-4 h-4 text-[#60A5FA]" />
        },
        {
          id: 'settled',
          label: 'Settled Accounts',
          value: settledAccountsCount,
          subtext: 'Zero outstanding balance',
          isActive: duesStatusFilter === 'SETTLED',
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
          onClick={() => !isDirectory && onSelectCard(card.id)}
          className={`text-left bg-[#141B2A] border rounded-[12px] p-4 flex flex-col justify-between transition-colors duration-150 ${
            isDirectory ? 'cursor-default' : 'cursor-pointer'
          } ${card.isActive ? card.activeBorder : 'border-[#1F2A3F] hover:border-[#2A354D]'}`}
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
  filteredCount,
  duplicatePhonesCount = 0,
  showDuplicatesOnly = false,
  onToggleDuplicatesOnly,
  autoMergeCount = 0,
  onOpenAutoMerge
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
          value={
            activeCustomersTab === 'all' && (sortBy === 'due-desc' || sortBy === 'advance-desc')
              ? 'name-asc'
              : sortBy
          }
          onChange={(e) => onSortByChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
        >
          {activeCustomersTab !== 'all' && (
            <>
              <option value="due-desc">Highest Due (Rs ↓)</option>
              <option value="advance-desc">Advance Balance (Rs ↓)</option>
            </>
          )}
          <option value="name-asc">Customer Name (A-Z)</option>
          <option value="fav-desc">Favorites First</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* Duplicate Phones Filter Chip */}
      {duplicatePhonesCount > 0 && onToggleDuplicatesOnly && (
        <button
          type="button"
          onClick={onToggleDuplicatesOnly}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0 ${
            showDuplicatesOnly
              ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
              : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/35 text-amber-300'
          }`}
          title="Filter duplicate contacts sharing a phone number or name so you can merge them safely"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Duplicates ({duplicatePhonesCount})</span>
        </button>
      )}

      {/* Auto Merge Same-Name Duplicates Button */}
      {autoMergeCount > 0 && onOpenAutoMerge && (
        <button
          type="button"
          onClick={onOpenAutoMerge}
          className="px-3 py-1.5 rounded-lg border bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border-[#3B82F6]/45 text-[#60A5FA] text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0"
          title="Auto-merge same-name duplicates: adds new phone numbers to existing profiles without altering records"
        >
          <GitMerge className="w-3.5 h-3.5 shrink-0" />
          <span>Auto Merge ({autoMergeCount})</span>
        </button>
      )}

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
  phone2 = '',
  setPhone2,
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

  const phoneCheck = phone.trim() ? validateTextLkPhone(phone, { required: true }) : null;
  const phone2Check = phone2.trim() ? validateTextLkPhone(phone2, { required: false }) : null;
  const sameAsPhone1 =
    Boolean(phoneCheck?.valid && phone2Check?.valid && phoneCheck.formatted === phone2Check.formatted);
  const { duplicateNameCustomer, duplicatePhoneCustomer, duplicatePhone2Customer } = findDuplicateCustomer(
    directoryRecords,
    {
      name: activeCustomersTab === 'all' ? name : '',
      phone: phoneCheck?.valid ? phoneCheck.formatted : phone,
      phone2: phone2Check?.valid ? phone2Check.formatted : phone2,
      excludeNameKey: activeCustomersTab === 'dues' ? name : null
    }
  );
  const hasValidationError =
    (activeCustomersTab === 'all' && Boolean(duplicateNameCustomer)) ||
    Boolean(phoneCheck && !phoneCheck.valid) ||
    Boolean(phone2Check && !phone2Check.valid) ||
    sameAsPhone1 ||
    Boolean(duplicatePhoneCustomer) ||
    Boolean(duplicatePhone2Customer);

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
          activeCustomersTab === 'dues' ? 'xl:grid-cols-5' : 'xl:grid-cols-5'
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
                      [...(directoryRecords || [])]
                        .sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }))
                        .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="w-full text-left px-3 py-2 text-xs text-[#CBD5E1] hover:bg-[#1A2234] hover:text-[#60A5FA] cursor-pointer transition-colors truncate"
                          onClick={() => {
                            setName(c.name);
                            if (c.phone) setPhone(c.phone);
                            if (setPhone2) setPhone2(c.phone2 || '');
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
                className={`w-full bg-[#1A2234] border ${
                  duplicateNameCustomer
                    ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500'
                    : 'border-[#2A354D] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                } focus:ring-1 rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors`}
                placeholder="e.g. Nimal Perera"
              />
            )}
          </div>
          {activeCustomersTab === 'all' && duplicateNameCustomer && (
            <p className="mt-1 text-[10px] text-rose-400 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>Duplicate name: &ldquo;{duplicateNameCustomer.name}&rdquo; already exists</span>
            </p>
          )}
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
              className={`w-full bg-[#1A2234] border ${
                (phoneCheck && !phoneCheck.valid) || duplicatePhoneCustomer
                  ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500'
                  : 'border-[#2A354D] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
              } focus:ring-1 rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors`}
              placeholder="0712345678 or 94712345678"
            />
          </div>
          {phone.trim() && (
            <div className="mt-1 text-[10px] font-mono">
              {phoneCheck && !phoneCheck.valid ? (
                <span className="text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{phoneCheck.error}</span>
                </span>
              ) : duplicatePhoneCustomer ? (
                <span className="text-rose-400 flex items-center gap-1 font-sans">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>Number already used by &ldquo;{duplicatePhoneCustomer.name}&rdquo;</span>
                </span>
              ) : (
                <span className="text-[#4ADE80] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Text.lk: {phoneCheck?.formatted}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {activeCustomersTab === 'all' && setPhone2 && (
          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
              Phone Number 2
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
              <input
                type="tel"
                value={phone2}
                onChange={(e) => setPhone2(e.target.value)}
                className={`w-full bg-[#1A2234] border ${
                  (phone2Check && !phone2Check.valid) || sameAsPhone1 || duplicatePhone2Customer
                    ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500'
                    : 'border-[#2A354D] focus:border-[#3B82F6] focus:ring-[#3B82F6]'
                } focus:ring-1 rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors`}
                placeholder="Optional 2nd number"
              />
            </div>
            {phone2.trim() && (
              <div className="mt-1 text-[10px] font-mono">
                {phone2Check && !phone2Check.valid ? (
                  <span className="text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{phone2Check.error}</span>
                  </span>
                ) : sameAsPhone1 ? (
                  <span className="text-rose-400 flex items-center gap-1 font-sans">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>Same as Phone Number 1</span>
                  </span>
                ) : duplicatePhone2Customer ? (
                  <span className="text-rose-400 flex items-center gap-1 font-sans">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>Number already used by &ldquo;{duplicatePhone2Customer.name}&rdquo;</span>
                  </span>
                ) : (
                  <span className="text-[#4ADE80] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Text.lk: {phone2Check?.formatted}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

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
          disabled={isSubmitting || hasValidationError}
          className="w-full bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs py-2 px-4 rounded-lg transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? 'Saving...' : 'Save Record'}
        </button>
      </form>
    </div>
  );
};

/** Bulk actions toolbar shown when 1 or more customers are checked in the table. */
export function CustomersBulkActionBar({
  selectedCount,
  totalFilteredCount,
  onSelectAllFiltered,
  onClearSelection,
  onOpenMerge,
  onOpenBulkDelete
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="bg-[#141B2A] border border-[#3B82F6]/40 rounded-[12px] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        <span className="px-2.5 py-0.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#60A5FA] font-mono font-semibold">
          {selectedCount} selected
        </span>
        {totalFilteredCount > selectedCount && (
          <button
            type="button"
            onClick={onSelectAllFiltered}
            className="text-[11px] font-medium text-[#60A5FA] hover:text-[#93C5FD] cursor-pointer underline"
          >
            Select all {totalFilteredCount}
          </button>
        )}
        <button
          type="button"
          onClick={onClearSelection}
          className="text-[11px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
        >
          Clear
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={selectedCount < 2}
          onClick={onOpenMerge}
          title={selectedCount < 2 ? 'Select at least 2 customers to merge' : 'Merge selected customers into one profile'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/40 text-[#60A5FA] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <GitMerge className="w-3.5 h-3.5" />
          <span>Merge ({selectedCount})</span>
        </button>

        <button
          type="button"
          onClick={onOpenBulkDelete}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}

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
  onSelectCustomer,
  onWhatsAppReminder,
  onSmsReminder,
  onDirectWhatsApp,
  onDirectSms,
  onDeleteCustomerOrGroup,
  selectedKeys,
  onToggleSelect,
  onToggleSelectPage,
  onQuickMergeDuplicate,
  onResetFilters,
  onPageChange
}) {
  const [openMenuState, setOpenMenuState] = useState(null); // { group, top, bottom, right, openUp }
  const actionMenuRef = useRef(null);

  const pageKeys = paginatedGroups.map((g) => g.nameKey);
  const selectedOnPageCount = pageKeys.filter((k) => selectedKeys?.has(k)).length;
  const allPageSelected = pageKeys.length > 0 && selectedOnPageCount === pageKeys.length;

  useEffect(() => {
    if (!openMenuState) return undefined;
    const handleClose = (e) => {
      if (actionMenuRef.current?.contains(e.target)) return;
      setOpenMenuState(null);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenuState(null);
    };
    document.addEventListener('mousedown', handleClose);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClose);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuState]);

  return (
    <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden flex-1 min-h-0 flex flex-col">
      <div className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#0F1521] border-b border-[#1E293B]">
            <tr className="text-[#64748B] text-[10px] uppercase font-semibold tracking-wider">
              <th className="py-3 pl-3.5 pr-1.5 text-center w-9">
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = selectedOnPageCount > 0 && !allPageSelected;
                  }}
                  onChange={() => onToggleSelectPage && onToggleSelectPage(pageKeys)}
                  className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] focus:ring-offset-0 bg-[#1A2234] cursor-pointer align-middle"
                  title="Select all on this page"
                />
              </th>
              <th className="py-3 px-2 text-center w-9">★</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Customer Name</th>
              <th className="py-3 px-3.5 whitespace-nowrap w-40">Phone Number</th>
              <th className="py-3 px-3.5 whitespace-nowrap w-40 hidden md:table-cell">Phone Number 2</th>
              <th className="py-3 px-3.5 whitespace-nowrap w-40 hidden sm:table-cell">Area / Town</th>
              {activeCustomersTab !== 'all' && (
                <th className="py-3 px-3.5 text-right whitespace-nowrap w-44">
                  Outstanding Balance
                </th>
              )}
              <th className="py-3 px-3.5 text-right whitespace-nowrap w-44">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2A3F]">
            {loading ? (
              <tr>
                <td colSpan={activeCustomersTab === 'all' ? 7 : 8} className="py-14 text-center text-[#94A3B8]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-[#3B82F6]" />
                    <span className="text-xs font-medium">Loading customer records...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedGroups.length === 0 ? (
              <tr>
                <td colSpan={activeCustomersTab === 'all' ? 7 : 8} className="py-14 text-center">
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
                const isEditingName = editingRecordId === group.nameKey && editingField === 'name';
                const isEditingPhone = editingRecordId === group.nameKey && editingField === 'phone';
                const isEditingPhone2 = editingRecordId === group.nameKey && editingField === 'phone2';
                const isEditingArea = editingRecordId === group.nameKey && editingField === 'area';
                const isSelected = Boolean(selectedKeys?.has(group.nameKey));

                return (
                  <tr
                    key={group.nameKey}
                    className={`transition-colors duration-150 group ${
                      isSelected ? 'bg-[#3B82F6]/10 hover:bg-[#3B82F6]/15' : 'hover:bg-[#1A2234]/50'
                    } ${activeCustomersTab !== 'all' ? 'cursor-pointer' : ''}`}
                    onClick={() => {
                      if (activeCustomersTab !== 'all') onSelectCustomer(group);
                    }}
                  >
                    {/* Row Selection Checkbox */}
                    <td
                      className="py-2.5 pl-3.5 pr-1.5 text-center align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect && onToggleSelect(group.nameKey)}
                        className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] focus:ring-offset-0 bg-[#1A2234] cursor-pointer align-middle"
                        aria-label={`Select ${group.name}`}
                      />
                    </td>

                    {/* Auto Favorite Star (Top 10 by 3-month bill count) */}
                    <td
                      className="py-2.5 px-2 text-center align-middle"
                      title={
                        group.mostVisited
                          ? `Auto-starred • Top 10 (${group.recentBillCount || 0} bills in last 3 months)`
                          : `${group.recentBillCount || 0} bills in last 3 months`
                      }
                    >
                      <Star
                        className={`w-4 h-4 inline-block ${
                          group.mostVisited
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-[#334155]'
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
                          {isEditingName ? (
                            <div
                              className="flex items-center gap-1 bg-[#1A2234] rounded-lg px-1.5 py-1 border border-[#3B82F6]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="text"
                                value={editingValue}
                                autoFocus
                                onChange={(e) => setEditingValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') onSaveEdit(group, 'name');
                                  if (e.key === 'Escape') onCancelEdit();
                                }}
                                className="bg-transparent text-[#F8FAFC] text-xs px-1 w-36 outline-none font-medium"
                              />
                              <button
                                type="button"
                                onClick={() => onSaveEdit(group, 'name')}
                                className="text-[#22C55E] hover:opacity-80 cursor-pointer"
                                title="Save customer name"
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
                            <div className="flex items-center gap-1.5 flex-wrap group/name">
                              <span className="font-semibold text-[#F8FAFC] text-xs truncate max-w-[200px]">
                                {group.name}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartEdit(group.nameKey, 'name', group.name || '');
                                }}
                                className="opacity-0 group-hover/name:opacity-100 text-[#64748B] hover:text-[#60A5FA] p-0.5 transition-opacity cursor-pointer"
                                title="Edit customer name"
                              >
                                <Edit className="w-3 h-3" />
                              </button>
                              {group.hasDuplicatePhone && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onQuickMergeDuplicate) onQuickMergeDuplicate(group);
                                  }}
                                  title={
                                    group.duplicateReason === 'name'
                                      ? 'Duplicate contact name found — click to merge safely without losing bills'
                                      : group.duplicateReason === 'both'
                                        ? 'Duplicate name & phone number found — click to merge safely without losing bills'
                                        : 'Same phone number found on multiple contacts — click to merge safely without losing bills'
                                  }
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] font-medium cursor-pointer transition-colors"
                                >
                                  <GitMerge className="w-2.5 h-2.5" />
                                  <span>Duplicate • Merge</span>
                                </button>
                              )}
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                            {group.allTimeBillCount > 0 && (
                              <span className="text-[#60A5FA] font-mono">
                                {group.allTimeBillCount} {group.allTimeBillCount === 1 ? 'bill' : 'bills'}
                              </span>
                            )}
                            {activeCustomersTab !== 'all' && group.records.length > 0 && (
                              <span>
                                {group.records.length} {group.records.length === 1 ? 'due' : 'dues'}
                              </span>
                            )}
                          </div>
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
                            placeholder="Empty = clear"
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') onSaveEdit(group, 'phone');
                              if (e.key === 'Escape') onCancelEdit();
                            }}
                            className="bg-transparent text-[#F8FAFC] text-xs px-1 w-24 outline-none font-mono placeholder:text-[#475569]"
                          />
                          {editingValue.trim() && (
                            <button
                              type="button"
                              onClick={() => onSaveEdit(group, 'phone', '')}
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                              title="Clear phone number"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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
                            title="Edit or clear phone"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Phone Number 2 */}
                    <td
                      className="py-2.5 px-3.5 align-middle font-mono text-[#94A3B8] hidden md:table-cell"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isEditingPhone2 ? (
                        <div className="flex items-center gap-1 bg-[#1A2234] rounded-lg px-1.5 py-1 border border-[#3B82F6]">
                          <input
                            type="text"
                            value={editingValue}
                            autoFocus
                            placeholder="Empty = clear"
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') onSaveEdit(group, 'phone2');
                              if (e.key === 'Escape') onCancelEdit();
                            }}
                            className="bg-transparent text-[#F8FAFC] text-xs px-1 w-24 outline-none font-mono placeholder:text-[#475569]"
                          />
                          {editingValue.trim() && (
                            <button
                              type="button"
                              onClick={() => onSaveEdit(group, 'phone2', '')}
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                              title="Clear Phone Number 2"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSaveEdit(group, 'phone2')}
                            className="text-[#22C55E] hover:opacity-80 cursor-pointer"
                            title="Save Phone Number 2"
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
                        <div className="flex items-center gap-1.5 group/phone2">
                          <span className="text-xs">
                            {group.phone2 || <span className="text-[#475569] italic font-sans">—</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => onStartEdit(group.nameKey, 'phone2', group.phone2 || '')}
                            className="opacity-0 group-hover/phone2:opacity-100 text-[#64748B] hover:text-[#60A5FA] p-0.5 transition-opacity cursor-pointer"
                            title="Edit or clear Phone Number 2"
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

                    {/* Balance / Status (Outstanding Dues view only) */}
                    {activeCustomersTab !== 'all' && (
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
                    )}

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
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (openMenuState?.group?.nameKey === group.nameKey) {
                                setOpenMenuState(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              const openUp = rect.bottom + 200 > window.innerHeight;
                              setOpenMenuState({
                                group,
                                openUp,
                                top: rect.bottom + 6,
                                bottom: window.innerHeight - rect.top + 6,
                                right: Math.max(8, window.innerWidth - rect.right)
                              });
                            }}
                            className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] border border-[#2A354D] transition-colors cursor-pointer"
                            title="Actions"
                            aria-label="Customer actions"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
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

      {/* Fixed 3-Dot Action Dropdown Menu */}
      {openMenuState && (
        <div
          ref={actionMenuRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            ...(openMenuState.openUp
              ? { bottom: `${openMenuState.bottom}px` }
              : { top: `${openMenuState.top}px` }),
            right: `${openMenuState.right}px`
          }}
          className="z-[80] w-48 bg-[#141B2A] border border-[#2A354D] rounded-xl shadow-2xl py-1.5 text-xs text-[#F8FAFC] animate-in fade-in duration-100"
        >
          {activeCustomersTab === 'all' ? (
            <>
              {openMenuState.group.phone && (
                <>
                  {onDirectWhatsApp && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = openMenuState.group;
                        setOpenMenuState(null);
                        onDirectWhatsApp(target);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                      <span className="font-medium">WhatsApp Chat</span>
                    </button>
                  )}

                  {onDirectSms && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = openMenuState.group;
                        setOpenMenuState(null);
                        onDirectSms(target);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                      <span className="font-medium">Send SMS</span>
                    </button>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              {!openMenuState.group.hasAdvance && (
                <button
                  type="button"
                  onClick={() => {
                    const target = openMenuState.group;
                    setOpenMenuState(null);
                    onStartPay(target);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors text-[#60A5FA]"
                >
                  <DollarSign className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-medium">Pay / Settle Balance</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const target = openMenuState.group;
                  setOpenMenuState(null);
                  onSelectCustomer(target);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                <span className="font-medium">View Customer Records</span>
              </button>

              {openMenuState.group.hasPending && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const target = openMenuState.group;
                      setOpenMenuState(null);
                      onWhatsAppReminder(target);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                    <span className="font-medium">WhatsApp Reminder</span>
                  </button>

                  {onSmsReminder && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = openMenuState.group;
                        setOpenMenuState(null);
                        onSmsReminder(target);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#1A2234] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                      <span className="font-medium">SMS Due Reminder</span>
                    </button>
                  )}
                </>
              )}
            </>
          )}

          <div className="my-1 border-t border-[#1E293B]" />

          <button
            type="button"
            onClick={() => {
              const target = openMenuState.group;
              setOpenMenuState(null);
              onDeleteCustomerOrGroup(target);
            }}
            className="w-full px-3.5 py-2 text-left hover:bg-rose-500/10 text-rose-400 flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium">
              {activeCustomersTab === 'all' ? 'Delete Customer' : 'Clear Dues'}
            </span>
          </button>
        </div>
      )}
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
  onSendWhatsAppReminder,
  onSendSmsReminder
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
            {customer.hasPending && onSendSmsReminder && (
              <button
                type="button"
                onClick={() => onSendSmsReminder(customer)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#60A5FA] hover:bg-[#3B82F6] hover:text-white transition-colors text-xs font-semibold cursor-pointer"
                title="Send SMS Due Reminder"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>SMS Reminder</span>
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
  isSaving,
  existingCustomers = []
}) => {
  if (!isOpen || !customer) return null;
  const phoneCheck = phoneInput.trim() ? validateTextLkPhone(phoneInput, { required: true }) : null;
  const { duplicatePhoneCustomer } = findDuplicateCustomer(existingCustomers, {
    phone: phoneCheck?.valid ? phoneCheck.formatted : phoneInput,
    excludeId: customer.directoryId || null,
    excludeNameKey: customer.nameLower || customer.name
  });
  const canSubmit = !isSaving && Boolean(phoneCheck?.valid) && !duplicatePhoneCustomer;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/80">
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-md shadow-2xl overflow-hidden">
        {/* Elevated Modal Header */}
        <div className="px-5 py-4 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg border flex items-center justify-center bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]">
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
                placeholder="0712345678 or 94712345678"
                autoFocus
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] font-mono focus:outline-none transition-colors"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canSubmit) {
                    e.preventDefault();
                    onSaveAndSend();
                  }
                }}
              />
            </div>
            {phoneInput.trim() ? (
              <div className="mt-1.5 text-[11px] font-mono">
                {phoneCheck && !phoneCheck.valid ? (
                  <span className="text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{phoneCheck.error}</span>
                  </span>
                ) : duplicatePhoneCustomer ? (
                  <span className="text-rose-400 flex items-center gap-1 font-sans">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>Already registered to &ldquo;{duplicatePhoneCustomer.name}&rdquo;</span>
                  </span>
                ) : (
                  <span className="text-[#4ADE80] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Text.lk format: {phoneCheck?.formatted}</span>
                  </span>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-[#64748B] mt-1.5">
                Saved in Text.lk format (e.g. 94712345678) for future notices.
              </p>
            )}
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
            disabled={!canSubmit}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer bg-[#22C55E] hover:bg-[#16A34A]"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save & Send WhatsApp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

function MergeCustomersModalContent({
  selectedGroups,
  onClose,
  onConfirmMerge,
  isMerging
}) {
  const defaultPrimary =
    [...selectedGroups].sort((a, b) => {
      const aScore = (a.allTimeBillCount || 0) * 10 + (a.records?.length || 0) * 5 + (a.directoryId ? 2 : 0) + (a.phone ? 1 : 0);
      const bScore = (b.allTimeBillCount || 0) * 10 + (b.records?.length || 0) * 5 + (b.directoryId ? 2 : 0) + (b.phone ? 1 : 0);
      return bScore - aScore;
    })[0] || selectedGroups[0];

  const [primaryKey, setPrimaryKey] = useState(defaultPrimary.nameKey);
  const [targetName, setTargetName] = useState(defaultPrimary.name || '');
  const initialPhone1 = defaultPrimary.phone || selectedGroups.find((g) => g.phone)?.phone || '';
  const initialPhone2 =
    defaultPrimary.phone2 ||
    selectedGroups.find((g) => g.phone2)?.phone2 ||
    selectedGroups.find((g) => g.phone && g.phone !== initialPhone1)?.phone ||
    '';
  const [targetPhone, setTargetPhone] = useState(initialPhone1);
  const [targetPhone2, setTargetPhone2] = useState(initialPhone2);
  const [targetArea, setTargetArea] = useState(
    defaultPrimary.area || selectedGroups.find((g) => g.area)?.area || ''
  );

  const handleSelectPrimary = (group) => {
    setPrimaryKey(group.nameKey);
    setTargetName(group.name || '');
    const p1 = group.phone || selectedGroups.find((g) => g.phone)?.phone || '';
    const p2 =
      group.phone2 ||
      selectedGroups.find((g) => g.phone2)?.phone2 ||
      selectedGroups.find((g) => g.phone && g.phone !== p1)?.phone ||
      '';
    setTargetPhone(p1);
    setTargetPhone2(p2);
    setTargetArea(group.area || selectedGroups.find((g) => g.area)?.area || '');
  };

  const mergePhoneCheck = targetPhone.trim() ? validateTextLkPhone(targetPhone, { required: false }) : null;
  const mergePhone2Check = targetPhone2.trim() ? validateTextLkPhone(targetPhone2, { required: false }) : null;
  const mergeSamePhones = Boolean(
    mergePhoneCheck?.valid && mergePhone2Check?.valid && mergePhoneCheck.formatted === mergePhone2Check.formatted
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!targetName.trim()) return;
    if (mergePhoneCheck && !mergePhoneCheck.valid) return;
    if (mergePhone2Check && !mergePhone2Check.valid) return;
    if (mergeSamePhones) return;
    const primaryGroup = selectedGroups.find((g) => g.nameKey === primaryKey) || selectedGroups[0];
    const duplicateDirectoryIds = selectedGroups
      .filter((g) => g.nameKey !== primaryGroup.nameKey && g.directoryId)
      .map((g) => g.directoryId);
    const dueRecordIds = selectedGroups
      .filter((g) => g.nameKey !== primaryGroup.nameKey)
      .flatMap((g) => (g.records || []).map((r) => r.id).filter(Boolean));

    onConfirmMerge({
      primaryDirectoryId: primaryGroup.directoryId || null,
      targetName: targetName.trim(),
      targetPhone: mergePhoneCheck ? mergePhoneCheck.formatted : '',
      targetPhone2: mergePhone2Check ? mergePhone2Check.formatted : '',
      targetArea: targetArea.trim(),
      targetMostVisited: false,
      duplicateDirectoryIds,
      dueRecordIds
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/80 backdrop-blur-sm"
      onClick={() => !isMerging && onClose()}
    >
      <div
        className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
              <GitMerge className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                Merge {selectedGroups.length} Customers
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Choose which profile to keep and combine contacts cleanly
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isMerging}
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-[#1A2234] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-[#22C55E]/10 border border-[#22C55E]/25 rounded-lg px-3 py-2 text-[11px] text-[#86EFAC] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4ADE80]" />
            <span>
              All existing POS bills, repair jobs, pending orders, and customer dues from merged profiles will be transferred safely to the primary account without breaking any records.
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-2">
              Select Primary Customer to Keep
            </label>
            <div className="max-h-44 overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
              {selectedGroups.map((g) => {
                const isPrimary = g.nameKey === primaryKey;
                return (
                  <label
                    key={g.nameKey}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      isPrimary
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#F8FAFC]'
                        : 'bg-[#0F1521] border-[#1E293B] hover:border-[#2A354D] text-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="primaryCustomer"
                        checked={isPrimary}
                        onChange={() => handleSelectPrimary(g)}
                        className="text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">{g.name}</span>
                          {(g.allTimeBillCount || 0) > 0 && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 shrink-0">
                              {g.allTimeBillCount} {g.allTimeBillCount === 1 ? 'bill' : 'bills'}
                            </span>
                          )}
                          {(g.records?.length || 0) > 0 && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                              {g.records.length} {g.records.length === 1 ? 'due' : 'dues'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#94A3B8] font-mono truncate">
                          {g.phone || 'No phone'}
                          {g.phone2 ? ` • ${g.phone2}` : ''}
                          {g.area ? ` • ${g.area}` : ''}
                        </div>
                      </div>
                    </div>
                    {isPrimary && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#3B82F6]/20 text-[#60A5FA] border border-[#3B82F6]/30 shrink-0">
                        Keep
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#1E293B]">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">
                Final Customer Name *
              </label>
              <input
                type="text"
                required
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg px-3 py-2 text-xs text-[#F8FAFC] outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">
                Phone Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={targetPhone}
                  onChange={(e) => setTargetPhone(e.target.value)}
                  placeholder="07XXXXXXXX or 947XXXXXXXX"
                  className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-3 pr-8 py-2 text-xs text-[#F8FAFC] font-mono outline-none"
                />
                {targetPhone.trim() && (
                  <button
                    type="button"
                    onClick={() => setTargetPhone('')}
                    title="Clear Phone Number"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {targetPhone.trim() && (
                <p className={`mt-1 text-[10px] font-mono ${mergePhoneCheck?.valid ? 'text-[#4ADE80]' : 'text-rose-400'}`}>
                  {mergePhoneCheck?.valid ? `Text.lk: ${mergePhoneCheck.formatted}` : mergePhoneCheck?.error}
                </p>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">
                Phone Number 2
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={targetPhone2}
                  onChange={(e) => setTargetPhone2(e.target.value)}
                  placeholder="Optional 2nd number"
                  className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-3 pr-8 py-2 text-xs text-[#F8FAFC] font-mono outline-none"
                />
                {targetPhone2.trim() && (
                  <button
                    type="button"
                    onClick={() => setTargetPhone2('')}
                    title="Clear Phone Number 2"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {targetPhone2.trim() && (
                <p className={`mt-1 text-[10px] font-mono ${mergePhone2Check?.valid && !mergeSamePhones ? 'text-[#4ADE80]' : 'text-rose-400'}`}>
                  {mergeSamePhones
                    ? 'Cannot match Phone Number 1'
                    : mergePhone2Check?.valid
                      ? `Text.lk: ${mergePhone2Check.formatted}`
                      : mergePhone2Check?.error}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">
                Area / Town
              </label>
              <input
                type="text"
                value={targetArea}
                onChange={(e) => setTargetArea(e.target.value)}
                placeholder="Melsiripura"
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg px-3 py-2 text-xs text-[#F8FAFC] outline-none"
              />
            </div>
          </div>

          {/* Pre-submit Final Merge Result Preview */}
          {(() => {
            const totalBills = selectedGroups.reduce((sum, g) => sum + (g.allTimeBillCount || 0), 0);
            const totalDues = selectedGroups.reduce((sum, g) => sum + (g.records?.length || 0), 0);
            const previewP1 = mergePhoneCheck?.valid ? mergePhoneCheck.formatted : (targetPhone.trim() || '—');
            const previewP2 = mergePhone2Check?.valid ? mergePhone2Check.formatted : (targetPhone2.trim() || '—');
            return (
              <div className="bg-[#0F1521] border border-[#3B82F6]/35 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                    Final Result Preview
                  </span>
                  <span className="text-[10px] font-mono text-[#94A3B8]">
                    1 profile kept • {selectedGroups.length - 1} duplicate{selectedGroups.length - 1 === 1 ? '' : 's'} removed
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  <div className="truncate">
                    <span className="text-[#64748B]">Name: </span>
                    <span className="font-semibold text-[#F8FAFC]">{targetName.trim() || '—'}</span>
                  </div>
                  <div className="truncate">
                    <span className="text-[#64748B]">Area: </span>
                    <span className="text-[#CBD5E1]">{targetArea.trim() || '—'}</span>
                  </div>
                  <div className="truncate font-mono">
                    <span className="text-[#64748B] font-sans">Phone 1: </span>
                    <span className="text-[#CBD5E1]">{previewP1}</span>
                  </div>
                  <div className="truncate font-mono">
                    <span className="text-[#64748B] font-sans">Phone 2: </span>
                    <span className="text-[#CBD5E1]">{previewP2}</span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-[#4ADE80]">
                  Preserved after merge: {totalBills} {totalBills === 1 ? 'bill' : 'bills'} • {totalDues} {totalDues === 1 ? 'due entry' : 'due entries'}
                </div>
              </div>
            );
          })()}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1E293B]">
            <button
              type="button"
              disabled={isMerging}
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#CBD5E1] bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isMerging ||
                !targetName.trim() ||
                mergeSamePhones ||
                Boolean(mergePhoneCheck && !mergePhoneCheck.valid) ||
                Boolean(mergePhone2Check && !mergePhone2Check.valid)
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isMerging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitMerge className="w-3.5 h-3.5" />}
              <span>{isMerging ? 'Merging...' : 'Confirm & Merge'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Modal to combine multiple duplicate/selected customers into a single primary profile. */
export const MergeCustomersModal = ({
  isOpen,
  selectedGroups = [],
  onClose,
  onConfirmMerge,
  isMerging
}) => {
  if (!isOpen || selectedGroups.length < 2) return null;
  const modalKey = selectedGroups.map((g) => g.nameKey).join('|');
  return (
    <MergeCustomersModalContent
      key={modalKey}
      selectedGroups={selectedGroups}
      onClose={onClose}
      onConfirmMerge={onConfirmMerge}
      isMerging={isMerging}
    />
  );
};

function AutoMergePreviewModalContent({
  clusters,
  onClose,
  onConfirmAutoMerge,
  isAutoMerging
}) {
  const [excludedKeys, setExcludedKeys] = useState(() => new Set());
  const [phoneEdits, setPhoneEdits] = useState({});

  const updateClusterPhone = (nameKey, field, value) => {
    setPhoneEdits((prev) => ({
      ...prev,
      [nameKey]: {
        ...(prev[nameKey] || {}),
        [field]: value
      }
    }));
  };

  const resolvedClusters = clusters.map((c) => {
    const edits = phoneEdits[c.nameKey] || {};
    const rawName = edits.nextName !== undefined ? edits.nextName : (c.name || '');
    const rawP1 = edits.nextPhone !== undefined ? edits.nextPhone : (c.nextPhone || '');
    const rawP2 = edits.nextPhone2 !== undefined ? edits.nextPhone2 : (c.nextPhone2 || '');

    const trimmedName = rawName.trim();
    const nameInvalid = !trimmedName;
    const p1Check = rawP1.trim()
      ? validateTextLkPhone(rawP1, { required: false })
      : { valid: true, formatted: '', error: null };
    const p2Check = rawP2.trim()
      ? validateTextLkPhone(rawP2, { required: false })
      : { valid: true, formatted: '', error: null };

    const finalP1 = p1Check.valid ? p1Check.formatted : rawP1.trim();
    const finalP2 = p2Check.valid ? p2Check.formatted : rawP2.trim();
    const samePhones = Boolean(p1Check.valid && p2Check.valid && finalP1 && finalP2 && finalP1 === finalP2);
    const hasError = nameInvalid || !p1Check.valid || !p2Check.valid || samePhones;
    const nameChanged = trimmedName !== String(c.name || '').trim();
    const phoneChanged =
      String(finalP1 || '') !== String(c.existingPhone || '') ||
      String(finalP2 || '') !== String(c.existingPhone2 || '');

    return {
      ...c,
      rawName,
      nameInvalid,
      nextName: trimmedName,
      nameChanged,
      rawP1,
      rawP2,
      p1Check,
      p2Check,
      samePhones,
      hasError,
      nextPhone: finalP1,
      nextPhone2: finalP2,
      phoneChanged
    };
  });

  const selectedClusters = resolvedClusters.filter((c) => !excludedKeys.has(c.nameKey));
  const selectedHasErrors = selectedClusters.some((c) => c.hasError);
  const allSelected = selectedClusters.length === clusters.length && clusters.length > 0;
  const totalDuplicatesRemoved = selectedClusters.reduce((sum, c) => sum + (c.duplicateCount || 0), 0);
  const totalPhonesAdded = selectedClusters.reduce((sum, c) => {
    let added = 0;
    if (c.nextPhone && c.nextPhone !== c.existingPhone) added += 1;
    if (c.nextPhone2 && c.nextPhone2 !== c.existingPhone2) added += 1;
    return sum + added;
  }, 0);

  const toggleCluster = (nameKey) => {
    setExcludedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(nameKey)) next.delete(nameKey);
      else next.add(nameKey);
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setExcludedKeys(new Set(clusters.map((c) => c.nameKey)));
    } else {
      setExcludedKeys(new Set());
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/80 backdrop-blur-sm"
      onClick={() => !isAutoMerging && onClose()}
    >
      <div
        className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
              <GitMerge className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                Preview Auto Merge Result ({selectedClusters.length} / {clusters.length} Groups)
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Review, edit or clear result numbers before saving • +{totalPhonesAdded} phone{totalPhonesAdded === 1 ? '' : 's'}, -{totalDuplicatesRemoved} duplicate{totalDuplicatesRemoved === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isAutoMerging}
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-[#1A2234] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="bg-[#22C55E]/10 border border-[#22C55E]/25 rounded-lg px-3 py-2 text-[11px] text-[#86EFAC] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4ADE80]" />
            <span>
              Original customer names, areas, POS bills, repair jobs, and dues stay unchanged. You can edit or click &times; to clear any phone number below before submitting.
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] px-1">
            <label className="inline-flex items-center gap-2 text-[#CBD5E1] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer"
              />
              <span>Select all {clusters.length} groups</span>
            </label>
            <span className="font-mono text-[#94A3B8]">
              {selectedClusters.length} ready to apply
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-2.5 pr-1">
            {resolvedClusters.map((c) => {
              const isChecked = !excludedKeys.has(c.nameKey);
              const p1WasAdded = Boolean(c.nextPhone && c.nextPhone !== c.existingPhone);
              const p2WasAdded = Boolean(c.nextPhone2 && c.nextPhone2 !== c.existingPhone2);

              return (
                <div
                  key={c.nameKey}
                  className={`bg-[#0F1521] border rounded-lg p-3 transition-colors ${
                    isChecked
                      ? c.hasError
                        ? 'border-rose-500/60'
                        : 'border-[#1E293B] hover:border-[#2A354D]'
                      : 'border-[#1E293B]/60 opacity-55'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCluster(c.nameKey)}
                      className="mt-0.5 rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                          <input
                            type="text"
                            value={c.rawName}
                            onChange={(e) => updateClusterPhone(c.nameKey, 'nextName', e.target.value)}
                            placeholder="Customer name"
                            className={`bg-[#141B2A] border rounded px-2 py-1 text-xs font-semibold outline-none min-w-[160px] flex-1 max-w-[260px] ${
                              c.nameInvalid
                                ? 'border-rose-500/70 text-rose-300'
                                : c.nameChanged
                                  ? 'border-[#3B82F6]/60 text-[#60A5FA]'
                                  : 'border-[#1F2A3F] focus:border-[#3B82F6] text-[#F8FAFC]'
                            }`}
                          />
                          {c.area && (
                            <span className="text-[10px] text-[#94A3B8] font-mono">• {c.area}</span>
                          )}
                          {(c.billCount > 0 || c.dueCount > 0) && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                              {c.billCount} bills • {c.dueCount} dues kept
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 shrink-0">
                          Removes {c.duplicateCount} dup{c.duplicateCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      {c.nameInvalid && (
                        <p className="text-[10px] text-rose-400">Customer name cannot be empty.</p>
                      )}

                      {/* Editable & Clearable Final Merge Result Card */}
                      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-md px-3 py-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                              Result Phone 1
                            </span>
                            {p1WasAdded && (
                              <span className="px-1.5 py-0.2 rounded bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 text-[9px] font-mono">
                                Added
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              value={c.rawP1}
                              onChange={(e) => updateClusterPhone(c.nameKey, 'nextPhone', e.target.value)}
                              placeholder="No phone (cleared)"
                              className={`w-full bg-[#1A2234] border rounded px-2 py-1 pr-6 text-xs font-mono outline-none ${
                                !c.p1Check.valid
                                  ? 'border-rose-500/70 text-rose-300'
                                  : p1WasAdded
                                    ? 'border-[#22C55E]/40 text-[#4ADE80]'
                                    : 'border-[#2A354D] text-[#CBD5E1]'
                              }`}
                            />
                            {c.rawP1.trim() && (
                              <button
                                type="button"
                                onClick={() => updateClusterPhone(c.nameKey, 'nextPhone', '')}
                                title="Clear Result Phone 1"
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          {!c.p1Check.valid && (
                            <p className="text-[10px] text-rose-400 mt-0.5">{c.p1Check.error}</p>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                              Result Phone 2
                            </span>
                            {p2WasAdded && (
                              <span className="px-1.5 py-0.2 rounded bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 text-[9px] font-mono">
                                Added
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              value={c.rawP2}
                              onChange={(e) => updateClusterPhone(c.nameKey, 'nextPhone2', e.target.value)}
                              placeholder="No phone 2"
                              className={`w-full bg-[#1A2234] border rounded px-2 py-1 pr-6 text-xs font-mono outline-none ${
                                !c.p2Check.valid || c.samePhones
                                  ? 'border-rose-500/70 text-rose-300'
                                  : p2WasAdded
                                    ? 'border-[#22C55E]/40 text-[#4ADE80]'
                                    : 'border-[#2A354D] text-[#CBD5E1]'
                              }`}
                            />
                            {c.rawP2.trim() && (
                              <button
                                type="button"
                                onClick={() => updateClusterPhone(c.nameKey, 'nextPhone2', '')}
                                title="Clear Result Phone 2"
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          {(!c.p2Check.valid || c.samePhones) && (
                            <p className="text-[10px] text-rose-400 mt-0.5">
                              {c.samePhones ? 'Cannot match Phone 1' : c.p2Check.error}
                            </p>
                          )}
                        </div>
                      </div>

                      {c.unplacedPhones?.length > 0 && (
                        <div className="text-[10px] font-mono text-amber-300/90">
                          Note: Extra number(s) beyond 2 phone slots skipped: {c.unplacedPhones.join(', ')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1E293B]">
            <button
              type="button"
              disabled={isAutoMerging}
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#CBD5E1] bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isAutoMerging || selectedClusters.length === 0 || selectedHasErrors}
              onClick={() => onConfirmAutoMerge(selectedClusters)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAutoMerging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitMerge className="w-3.5 h-3.5" />}
              <span>
                {isAutoMerging
                  ? 'Applying Merge...'
                  : `Confirm & Merge ${selectedClusters.length} Group${selectedClusters.length === 1 ? '' : 's'}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Confirmation & pre-submit result preview modal for Auto Merge of same-name duplicates. */
export const AutoMergePreviewModal = ({
  isOpen,
  clusters = [],
  onClose,
  onConfirmAutoMerge,
  isAutoMerging
}) => {
  if (!isOpen || clusters.length === 0) return null;
  const modalKey = clusters.map((c) => c.nameKey).join('|');
  return (
    <AutoMergePreviewModalContent
      key={modalKey}
      clusters={clusters}
      onClose={onClose}
      onConfirmAutoMerge={onConfirmAutoMerge}
      isAutoMerging={isAutoMerging}
    />
  );
};
