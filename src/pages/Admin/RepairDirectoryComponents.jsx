import {
  Search,
  Plus,
  X,
  Trash2,
  RefreshCw,
  ChevronDown,
  Download,
  SlidersHorizontal,
  TrendingUp,
  List,
  Calendar,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Send,
  FileText,
  Eye,
  Pencil,
  Lock,
  MessageSquare
} from 'lucide-react';
import WhatsAppIcon from '../../components/common/WhatsAppIcon';
import { Button, Badge, Card, DataTable } from '../../components/ui';
import {
  STATUS_STYLE_MAP,
  computeJobFinancials,
  formatTicketDate
} from './repairDirectoryUtils';

const PRIORITY_TONE_MAP = {
  Low: 'slate',
  Standard: 'blue',
  Urgent: 'rose'
};

/** Top header bar for the Repair Jobs directory page. */
export function RepairHeader({
  onNewJob,
  onExportCSV,
  hasActiveFilters,
  showFiltersBar,
  onClearFilters,
  onToggleFilters
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
          Repair Jobs
        </h1>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          Track, manage, and update active repair tickets and service orders
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="md" icon={Plus} onClick={onNewJob}>
          <span>New Intake Job</span>
        </Button>

        <Button variant="secondary" size="md" icon={Download} onClick={onExportCSV}>
          <span>Export CSV</span>
        </Button>

        <Button
          variant={hasActiveFilters ? 'outline' : 'secondary'}
          size="md"
          icon={SlidersHorizontal}
          onClick={() => (hasActiveFilters && showFiltersBar ? onClearFilters() : onToggleFilters())}
          className={hasActiveFilters ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]' : ''}
          title={hasActiveFilters ? 'Clear active filters' : 'Toggle filters toolbar'}
        >
          <span>{hasActiveFilters ? 'Reset Filter' : 'Filter'}</span>
        </Button>
      </div>
    </div>
  );
}

/** 4-column interactive KPI summary row using shared Card primitives. */
export function RepairKpiCards({
  kpiStats,
  totalCount,
  statusFilter,
  onSelectStatus
}) {
  const cards = [
    {
      id: 'All',
      label: 'Total Active',
      value: kpiStats.totalActive,
      subtext: `+${kpiStats.todayNewCount} today • ${totalCount} total`,
      activeBorder: 'border-[#3B82F6]/50',
      indicator: <TrendingUp className="w-4 h-4 text-[#3B82F6]" />,
      toggleable: false
    },
    {
      id: 'In Progress',
      label: 'In Progress',
      value: kpiStats.inProgressCount,
      subtext: `${kpiStats.diagnosticsCount} in diagnostics`,
      activeBorder: 'border-[#3B82F6]/60',
      indicator: <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-4 ring-amber-400/15" />,
      toggleable: true
    },
    {
      id: 'Pending',
      label: 'Pending Parts / Queue',
      value: kpiStats.pendingPartsCount,
      subtext: 'Awaiting service or parts',
      activeBorder: 'border-amber-400/60',
      indicator: <span className="w-2.5 h-2.5 rounded-full bg-orange-400 ring-4 ring-orange-400/15" />,
      toggleable: true
    },
    {
      id: 'Completed',
      label: 'Ready for Collection',
      value: kpiStats.readyCount,
      subtext: `LKR ${kpiStats.readyBalancePending.toLocaleString()} pending collection`,
      activeBorder: 'border-[#22C55E]/60',
      indicator: <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-4 ring-[#22C55E]/15" />,
      toggleable: true
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 shrink-0">
      {cards.map((card) => {
        const isActive = statusFilter === card.id;
        return (
          <Card
            key={card.id}
            hoverable
            onClick={() => onSelectStatus(card.toggleable && isActive ? 'All' : card.id)}
            className={`p-4 flex flex-col justify-between ${isActive ? card.activeBorder : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#94A3B8]">{card.label}</span>
              {card.indicator}
            </div>
            <div className="text-2xl font-bold text-[#F8FAFC] font-mono tabular-nums mt-1.5">
              {card.value}
            </div>
            <span className="text-[11px] text-[#64748B] mt-1 tabular-nums">{card.subtext}</span>
          </Card>
        );
      })}
    </div>
  );
}

/** Search input, filter dropdowns, refresh action, and row density toggle. */
export function RepairFiltersBar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  technicianFilter,
  onTechnicianChange,
  technicianOptions,
  dateRangeFilter,
  onDateRangeChange,
  loading,
  onRefresh,
  isCompactView,
  onToggleCompactView
}) {
  return (
    <Card noPadding className="p-2.5 flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by ticket, customer, device, serial..."
          className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-8 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="relative">
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending Parts</option>
          <option value="In Diagnostics">In Diagnostics</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Ready for Collection</option>
          <option value="Paid">Paid / Collected</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      <div className="relative">
        <select
          value={priorityFilter}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
        >
          <option value="All">Priority (All)</option>
          <option value="Low">Priority: Low</option>
          <option value="Standard">Priority: Standard</option>
          <option value="Urgent">Priority: Urgent</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      <div className="relative">
        <select
          value={technicianFilter}
          onChange={(e) => onTechnicianChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-3 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer max-w-[165px] truncate"
        >
          <option value="All">Technician (All)</option>
          {technicianOptions.map((tech) => (
            <option key={tech} value={tech}>{tech}</option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      <div className="relative">
        <Calendar className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <select
          value={dateRangeFilter}
          onChange={(e) => onDateRangeChange(e.target.value)}
          className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-8 pr-7 py-1.5 text-xs font-medium text-[#CBD5E1] focus:outline-none cursor-pointer"
        >
          <option value="all">Date Range (All Time)</option>
          <option value="30">Last 30 Days</option>
          <option value="7">Last 7 Days</option>
          <option value="today">Today</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={onRefresh}
        disabled={loading}
        className="p-2"
        title="Refresh jobs"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#3B82F6]' : 'text-[#94A3B8]'}`} />
      </Button>

      <Button
        variant="secondary"
        size="sm"
        icon={List}
        onClick={onToggleCompactView}
        className="py-1.5 px-3 text-xs font-medium text-[#CBD5E1]"
      >
        <span>View: {isCompactView ? 'Compact' : 'Cozy'}</span>
      </Button>
    </Card>
  );
}

/** Config-driven Repair Jobs DataTable with reusable Badges, Buttons, and Pagination. */
export function RepairJobsTable({
  loading,
  paginatedRepairs,
  totalFilteredCount,
  safeCurrentPage,
  totalPages,
  pageSize,
  pageNumbers,
  isCompactView,
  openMenuJobId,
  menuContainerRef,
  canDelete,
  onToggleMenu,
  onCloseMenu,
  onViewJob,
  onEditJob,
  onOpenFinalBill,
  onStatusChange,
  onWhatsApp,
  onSendSms,
  onDeleteJob,
  onPageChange
}) {
  const columns = [
    {
      key: 'ticket',
      header: 'TICKET & DATE',
      className: 'whitespace-nowrap',
      render: (job) => (
        <>
          <div className="font-mono font-semibold text-[#F8FAFC] select-all">
            #DESH-REP-{job.id.slice(0, 6).toUpperCase()}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
            {formatTicketDate(job.createdAt)}
          </div>
        </>
      )
    },
    {
      key: 'customer',
      header: 'CUSTOMER',
      className: 'max-w-[165px]',
      render: (job) => (
        <>
          <div className="font-semibold text-[#F8FAFC] truncate" title={job.customerName}>
            {job.customerName}
          </div>
          <div className="mt-0.5">
            {job.whatsapp ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onWhatsApp(e, job.whatsapp, job.customerName, job.id);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#22C55E] transition-colors cursor-pointer font-mono tabular-nums"
                  title="Open WhatsApp chat"
                >
                  <span>{job.whatsapp}</span>
                  <WhatsAppIcon className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                </button>
                {onSendSms && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSendSms(job);
                    }}
                    className="text-[#64748B] hover:text-[#60A5FA] transition-colors cursor-pointer"
                    title="Send Repair Bill via SMS"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <span className="text-[11px] text-[#64748B]">No phone</span>
            )}
          </div>
        </>
      )
    },
    {
      key: 'device',
      header: 'DEVICE & FAULT',
      className: 'max-w-[200px] xl:max-w-[240px]',
      render: (job) => {
        const deviceTitle = job.brandModel || job.deviceType || 'Computer';
        const rawEstSingleLine = job.repairEstimation ? job.repairEstimation.replace(/\s*\n+\s*/g, ' • ') : '';
        const faultSubtitle = job.repairPerformed
          ? `${job.repairPerformed}${job.issue ? ` • ${job.issue}` : ''}`
          : (rawEstSingleLine || job.issue || 'Diagnostic check');

        return (
          <>
            <div className="font-semibold text-[#F8FAFC] truncate" title={deviceTitle}>
              {deviceTitle}
            </div>
            <div className="text-[11px] text-[#64748B] truncate mt-0.5" title={faultSubtitle}>
              {faultSubtitle}
            </div>
          </>
        );
      }
    },
    {
      key: 'priority',
      header: 'PRIORITY',
      className: 'whitespace-nowrap',
      render: (job) => {
        const jobPriority = job.priority || 'Standard';
        return (
          <Badge tone={PRIORITY_TONE_MAP[jobPriority] || 'blue'} dot>
            {jobPriority}
          </Badge>
        );
      }
    },
    {
      key: 'technician',
      header: 'TECHNICIAN',
      className: 'whitespace-nowrap text-[#CBD5E1] font-medium max-w-[130px]',
      render: (job) => (
        <span className="truncate block" title={job.assignedTechnician || 'DESH Digital Hub'}>
          {job.assignedTechnician || 'DESH Digital Hub'}
        </span>
      )
    },
    {
      key: 'status',
      header: 'STATUS',
      className: 'whitespace-nowrap',
      render: (job) => {
        const isPaidJob = job.status === 'Paid';
        const statusBadgeClass = STATUS_STYLE_MAP[job.status] || STATUS_STYLE_MAP.Pending;
        return (
          <div className="inline-flex flex-col items-start gap-0.5" onClick={(e) => e.stopPropagation()}>
            <div className="relative inline-block">
              <select
                value={job.status}
                disabled={isPaidJob}
                onChange={(e) => onStatusChange(job, e.target.value)}
                className={`appearance-none text-[11px] font-medium rounded-full border transition-colors duration-150 focus:outline-none ${statusBadgeClass} ${
                  isPaidJob
                    ? 'px-2.5 py-1 cursor-not-allowed opacity-90'
                    : 'pl-2.5 pr-6 py-1 cursor-pointer'
                }`}
                title={isPaidJob ? 'Paid jobs are locked and cannot be modified' : 'Change repair status'}
              >
                <option value="Pending" className="bg-[#141B2A] text-amber-300">Pending Parts</option>
                <option value="In Diagnostics" className="bg-[#141B2A] text-indigo-300">In Diagnostics</option>
                <option value="In Progress" className="bg-[#141B2A] text-[#60A5FA]">In Progress</option>
                <option value="Completed" className="bg-[#141B2A] text-[#4ADE80]">Ready for Collection</option>
                <option value="Paid" className="bg-[#141B2A] text-slate-300">Paid / Collected</option>
              </select>
              {!isPaidJob && (
                <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-75" />
              )}
            </div>
            {job.status === 'Pending' && (
              <span className="text-[10px] text-[#64748B] pl-1">In Queue</span>
            )}
          </div>
        );
      }
    },
    {
      key: 'cost',
      header: 'COST & PAYMENT',
      align: 'right',
      className: 'whitespace-nowrap font-mono tabular-nums',
      render: (job) => {
        const fin = computeJobFinancials(job);
        return (
          <>
            <div className="font-semibold text-[#F8FAFC]">
              {fin.total > 0 ? `LKR ${fin.total.toLocaleString()}` : 'Pending Quote'}
            </div>
            {job.status === 'Paid' ? (
              <div className="text-[11px] text-[#22C55E] font-sans font-medium mt-0.5">
                Fully Paid
              </div>
            ) : (
              <div className="text-[11px] text-[#64748B] mt-0.5 space-x-1.5">
                {fin.advance > 0 && <span>Adv: LKR {fin.advance.toLocaleString()}</span>}
                {fin.balance > 0 && (
                  <span className="text-[#94A3B8]">
                    Due: LKR {fin.balance.toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </>
        );
      }
    },
    {
      key: 'actions',
      header: 'ACTIONS',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (job, rowIndex, totalRows) => {
        const isMenuOpen = openMenuJobId === job.id;
        const openUpwards = totalRows > 2 && rowIndex >= totalRows - 2;
        const isPaidJob = job.status === 'Paid';
        const isCompletedOrPaid = job.status === 'Completed' || isPaidJob;

        return (
          <div
            className="relative inline-flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMenu(job.id);
              }}
              className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC]"
              title="Actions"
              aria-label="Job Actions"
            >
              <MoreVertical className="w-4 h-4" />
            </Button>

            {isMenuOpen && (
              <div
                className={`absolute right-0 w-48 bg-[#141B2A] border border-[#2A354D] rounded-lg shadow-2xl py-1 z-30 text-left ${
                  openUpwards ? 'bottom-full mb-1' : 'top-full mt-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onCloseMenu();
                    onViewJob(job);
                  }}
                  className="w-full px-3 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1A2234] flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>{isCompletedOrPaid ? 'View / Print Final Bill' : 'View / Print Estimate'}</span>
                </button>

                <button
                  type="button"
                  disabled={isPaidJob}
                  onClick={() => {
                    if (isPaidJob) return;
                    onCloseMenu();
                    onEditJob(job);
                  }}
                  title={isPaidJob ? 'Paid jobs cannot be updated' : 'Update repair job'}
                  className={`w-full px-3 py-1.5 text-xs flex items-center justify-between gap-2 ${
                    isPaidJob
                      ? 'text-[#64748B] opacity-55 cursor-not-allowed'
                      : 'text-[#CBD5E1] hover:bg-[#1A2234] cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {isPaidJob ? (
                      <Lock className="w-3.5 h-3.5 text-[#64748B]" />
                    ) : (
                      <Pencil className="w-3.5 h-3.5 text-[#60A5FA]" />
                    )}
                    <span>Update Job</span>
                  </span>
                  {isPaidJob && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#1A2234] border border-[#2A354D] text-[#64748B]">
                      Paid
                    </span>
                  )}
                </button>

                {job.whatsapp && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        onCloseMenu();
                        onWhatsApp(e, job.whatsapp, job.customerName, job.id);
                      }}
                      className="w-full px-3 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1A2234] flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-[#22C55E]" />
                      <span>WhatsApp Customer</span>
                    </button>
                    {onSendSms && (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMenu();
                          onSendSms(job);
                        }}
                        className="w-full px-3 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1A2234] flex items-center gap-2 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>Send Bill via SMS</span>
                      </button>
                    )}
                  </>
                )}

                {!isCompletedOrPaid && (
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMenu();
                      onOpenFinalBill(job);
                    }}
                    className="w-full px-3 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1A2234] flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>Mark Ready &amp; Final Bill</span>
                  </button>
                )}

                {job.status === 'Completed' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onOpenFinalBill(job);
                      }}
                      className="w-full px-3 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1A2234] flex items-center gap-2 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#60A5FA]" />
                      <span>Edit Final Bill</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onStatusChange(job, 'Paid');
                      }}
                      className="w-full px-3 py-1.5 text-xs text-[#4ADE80] hover:bg-[#22C55E]/10 flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                      <span>Mark Paid &amp; Add Sale</span>
                    </button>
                  </>
                )}

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMenu();
                      onDeleteJob(job.id);
                    }}
                    className="w-full px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer border-t border-[#1F2A3F] mt-1 pt-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Job</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      }
    }
  ];

  const footer = (
    <div className="px-4 py-2.5 border-t border-[#1F2A3F] bg-[#141B2A] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shrink-0">
      <span className="text-[#64748B] tabular-nums">
        {totalFilteredCount === 0
          ? 'Showing 0 results'
          : `Showing ${(safeCurrentPage - 1) * pageSize + 1}–${Math.min(safeCurrentPage * pageSize, totalFilteredCount)} of ${totalFilteredCount} results`}
      </span>

      <div className="flex items-center gap-1 self-end sm:self-auto">
        <Button
          variant="ghost"
          size="sm"
          icon={ChevronLeft}
          disabled={safeCurrentPage <= 1}
          onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
        >
          <span>Previous</span>
        </Button>

        {pageNumbers.map((page) => {
          const isActive = page === safeCurrentPage;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              className={`w-7 h-7 rounded-md text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer border ${
                isActive
                  ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
              }`}
            >
              {page}
            </button>
          );
        })}

        <Button
          variant="ghost"
          size="sm"
          disabled={safeCurrentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safeCurrentPage + 1))}
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );

  return (
    <DataTable
      columns={columns}
      data={paginatedRepairs}
      isLoading={loading}
      loadingMessage="Loading repair jobs..."
      emptyMessage="No repair jobs found"
      emptySubMessage="Try clearing active filters or click '+ New Intake Job' to add a ticket."
      compact={isCompactView}
      tableWrapperRef={menuContainerRef}
      footer={footer}
      onRowClick={(job) => (job.status === 'Paid' ? onViewJob(job) : onEditJob(job))}
    />
  );
}
