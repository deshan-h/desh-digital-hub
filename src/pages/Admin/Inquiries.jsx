import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { inquiryService } from '../../services/supabaseService';
import { buildInquiryReplySms } from '../../services/smsService';
import { notify } from '../../utils/toast';
import WhatsAppIcon from '../../components/common/WhatsAppIcon';
const SendSmsBillModal = lazy(() => import('../../components/common/SendSmsBillModal'));
import {
  MessageSquare,
  Phone,
  CheckCircle2,
  CheckCheck,
  Trash2,
  RefreshCw,
  Search,
  Clock,
  Inbox,
  Mail,
  RotateCcw,
  Globe,
  Tag,
  X,
  ChevronDown,
  Eye
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

const STATUS_BADGE_MAP = {
  new: {
    label: 'New',
    badgeClass: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/40',
    dotClass: 'bg-[#3B82F6]'
  },
  read: {
    label: 'Read',
    badgeClass: 'bg-[#1A2234] text-[#94A3B8] border-[#2A354D]',
    dotClass: 'bg-[#64748B]'
  },
  replied: {
    label: 'Replied',
    badgeClass: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35',
    dotClass: 'bg-[#22C55E]'
  }
};

function getStatusMeta(status) {
  return STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.read;
}

function formatSafeDate(dateValue, pattern) {
  if (!dateValue) return 'Recent';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return format(parsed, pattern);
}

function formatSafeRelative(dateValue) {
  if (!dateValue) return 'Just now';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return 'Just now';
  return formatDistanceToNow(parsed, { addSuffix: true });
}

export default function Inquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'new' | 'read' | 'replied'
  const [filterSource, setFilterSource] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [selectedInquiryId, setSelectedInquiryId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [smsReplyTarget, setSmsReplyTarget] = useState(null);

  const fetchInquiries = useCallback(async () => {
    try {
      setRefreshing(true);
      const data = await inquiryService.getInquiries();
      const list = data || [];
      setInquiries(list);
      setSelectedInquiryId((prev) => prev || (list[0]?.id ?? null));
    } catch (err) {
      console.error(err);
      notify.error('Failed to load inquiries');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    inquiryService
      .getInquiries()
      .then((data) => {
        if (!active) return;
        const list = data || [];
        setInquiries(list);
        if (list.length > 0) {
          setSelectedInquiryId((prev) => prev || list[0].id);
        }
      })
      .catch((err) => {
        console.error(err);
        if (active) notify.error('Failed to load inquiries');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await inquiryService.updateInquiryStatus(id, newStatus);
      setInquiries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      );
      notify.success(`Status updated to ${newStatus}`);
    } catch (err) {
      console.error(err);
      notify.error('Failed to update status');
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAllRead) return;
    try {
      setMarkingAllRead(true);
      const updated = await inquiryService.markAllAsRead();
      setInquiries(
        Array.isArray(updated)
          ? updated
          : inquiries.map((item) => ({ ...item, status: 'read' }))
      );
      notify.success('All messages marked as read');
    } catch (err) {
      console.error(err);
      notify.error('Failed to mark all messages as read');
    } finally {
      setMarkingAllRead(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      await inquiryService.deleteInquiry(deleteTarget.id);
      setInquiries((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (selectedInquiryId === deleteTarget.id) {
        setSelectedInquiryId(null);
      }
      setDeleteTarget(null);
      notify.success('Inquiry deleted successfully');
    } catch (err) {
      console.error(err);
      notify.error('Failed to delete inquiry');
    } finally {
      setDeleting(false);
    }
  };

  const handleReplyWhatsApp = (inquiry) => {
    let cleanPhone = (inquiry.phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '94' + cleanPhone.slice(1);
    } else if (!cleanPhone.startsWith('94') && cleanPhone.length === 9) {
      cleanPhone = '94' + cleanPhone;
    }

    const replyText = encodeURIComponent(
      `Hi ${inquiry.name}, thank you for contacting DESH Digital Hub regarding your inquiry for ${inquiry.service}. How can we assist you today?`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${replyText}`, '_blank', 'noopener,noreferrer');
    handleUpdateStatus(inquiry.id, 'replied');
  };

  const sourceOptions = useMemo(() => {
    const sources = new Set(['System Web', 'WhatsApp']);
    inquiries.forEach((item) => {
      if (item.source) sources.add(item.source);
    });
    return Array.from(sources);
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return inquiries.filter((item) => {
      const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
      const itemSource = item.source || 'System Web';
      const matchesSource = filterSource === 'all' || itemSource === filterSource;

      if (!matchesStatus || !matchesSource) return false;
      if (!q) return true;

      const inName = item.name && item.name.toLowerCase().includes(q);
      const inPhone = item.phone && item.phone.toLowerCase().includes(q);
      const inEmail = item.email && item.email.toLowerCase().includes(q);
      const inService = item.service && item.service.toLowerCase().includes(q);
      const inMsg = item.message && item.message.toLowerCase().includes(q);
      const inSource = itemSource.toLowerCase().includes(q);
      return inName || inPhone || inEmail || inService || inMsg || inSource;
    });
  }, [inquiries, filterStatus, filterSource, searchQuery]);

  const newCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries]
  );
  const readCount = useMemo(
    () => inquiries.filter((i) => i.status === 'read').length,
    [inquiries]
  );
  const repliedCount = useMemo(
    () => inquiries.filter((i) => i.status === 'replied').length,
    [inquiries]
  );

  const hasActiveFilters =
    filterStatus !== 'all' || filterSource !== 'all' || searchQuery.trim() !== '';

  const resetFilters = () => {
    setFilterStatus('all');
    setFilterSource('all');
    setSearchQuery('');
  };

  const activeInquiry = useMemo(() => {
    return (
      filteredInquiries.find((i) => i.id === selectedInquiryId) ||
      filteredInquiries[0] ||
      null
    );
  }, [filteredInquiries, selectedInquiryId]);

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#0B0F17]">
        <div className="animate-spin w-7 h-7 border-2 border-[#3B82F6] border-t-transparent rounded-full" />
        <p className="text-xs text-[#94A3B8] font-medium">Loading customer inquiries...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col gap-3.5 bg-[#0B0F17] text-[#F8FAFC]">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
              Messages & Inquiries
            </h1>
            {newCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#60A5FA] font-mono">
                {newCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Manage customer inquiries from website contact, booking, and WhatsApp channels
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={newCount === 0 || markingAllRead}
            className={`px-3.5 py-2 rounded-lg font-semibold text-xs transition-colors duration-150 flex items-center gap-1.5 shrink-0 ${
              newCount > 0 && !markingAllRead
                ? 'bg-[#3B82F6] hover:bg-[#2563EB] text-white cursor-pointer'
                : 'bg-[#1A2234] border border-[#2A354D] text-[#64748B] cursor-not-allowed'
            }`}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{markingAllRead ? 'Marking Read...' : 'Mark All Read'}</span>
          </button>

          <button
            type="button"
            onClick={fetchInquiries}
            disabled={refreshing}
            className="px-3 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Refresh Inquiries"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#94A3B8] ${refreshing ? 'animate-spin text-[#3B82F6]' : ''}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`text-left bg-[#141B2A] border rounded-[12px] p-3.5 flex flex-col justify-between transition-colors duration-150 cursor-pointer ${
            filterStatus === 'all'
              ? 'border-[#3B82F6]/50'
              : 'border-[#1F2A3F] hover:border-[#2A354D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Total Messages</span>
            <MessageSquare className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] font-mono mt-1">
            {inquiries.length}
          </div>
          <span className="text-[11px] text-[#64748B] mt-0.5">All channels combined</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus((prev) => (prev === 'new' ? 'all' : 'new'))}
          className={`text-left bg-[#141B2A] border rounded-[12px] p-3.5 flex flex-col justify-between transition-colors duration-150 cursor-pointer ${
            filterStatus === 'new'
              ? 'border-[#3B82F6]/60'
              : 'border-[#1F2A3F] hover:border-[#2A354D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">New / Unread</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] ring-4 ring-[#3B82F6]/15" />
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] font-mono mt-1">{newCount}</div>
          <span className="text-[11px] text-[#64748B] mt-0.5">Awaiting review</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus((prev) => (prev === 'read' ? 'all' : 'read'))}
          className={`text-left bg-[#141B2A] border rounded-[12px] p-3.5 flex flex-col justify-between transition-colors duration-150 cursor-pointer ${
            filterStatus === 'read'
              ? 'border-[#3B82F6]/50'
              : 'border-[#1F2A3F] hover:border-[#2A354D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Read</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#64748B] ring-4 ring-[#64748B]/15" />
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] font-mono mt-1">{readCount}</div>
          <span className="text-[11px] text-[#64748B] mt-0.5">Reviewed in inbox</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus((prev) => (prev === 'replied' ? 'all' : 'replied'))}
          className={`text-left bg-[#141B2A] border rounded-[12px] p-3.5 flex flex-col justify-between transition-colors duration-150 cursor-pointer ${
            filterStatus === 'replied'
              ? 'border-[#22C55E]/60'
              : 'border-[#1F2A3F] hover:border-[#2A354D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A3B8]">Replied / Resolved</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-4 ring-[#22C55E]/15" />
          </div>
          <div className="text-2xl font-bold text-[#F8FAFC] font-mono mt-1">{repliedCount}</div>
          <span className="text-[11px] text-[#64748B] mt-0.5">Customer responded</span>
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-2.5 flex flex-wrap lg:flex-nowrap items-center gap-2.5 shrink-0">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search customer, phone, service, or message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-8 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All', count: inquiries.length },
            { id: 'new', label: 'New', count: newCount },
            { id: 'read', label: 'Read', count: readCount },
            { id: 'replied', label: 'Replied', count: repliedCount }
          ].map((tab) => {
            const isActive = filterStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                    : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3B82F6]/30'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">({tab.count})</span>
              </button>
            );
          })}
        </div>

        {/* Source Filter Dropdown */}
        <div className="relative">
          <Globe className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
            className="appearance-none bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-8 pr-7 py-1.5 text-xs font-medium text-[#F8FAFC] focus:outline-none cursor-pointer"
          >
            <option value="all">All Sources</option>
            {sourceOptions.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="px-2.5 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#CBD5E1] transition-colors duration-150 cursor-pointer shrink-0"
          >
            Reset
          </button>
        )}
      </div>

      {/* Main Split Workspace: Inbox List + Message Detail */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3.5 min-h-[480px] lg:min-h-0">
        {/* Left: Message List */}
        <div className="w-full lg:w-[360px] xl:w-[400px] shrink-0 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] flex flex-col overflow-hidden">
          <div className="bg-[#0F1521] border-b border-[#1E293B] px-3.5 py-2.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Inbox className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span className="text-xs font-semibold text-[#F8FAFC]">Inbox</span>
            </div>
            <span className="text-[11px] font-mono text-[#64748B]">
              {filteredInquiries.length} of {inquiries.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1.5 max-h-[360px] lg:max-h-none">
            {filteredInquiries.length === 0 ? (
              <div className="py-16 px-4 text-center flex flex-col items-center justify-center gap-2">
                <Inbox className="w-8 h-8 text-[#64748B] stroke-[1.5]" />
                <p className="text-xs font-medium text-[#CBD5E1]">No inquiries match your filters</p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-1 px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#60A5FA] cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              filteredInquiries.map((inq) => {
                const isSelected = activeInquiry?.id === inq.id;
                const isNew = inq.status === 'new';
                const statusMeta = getStatusMeta(inq.status);
                const sourceLabel = inq.source || 'System Web';

                return (
                  <button
                    key={inq.id}
                    type="button"
                    onClick={() => setSelectedInquiryId(inq.id)}
                    className={`w-full text-left p-3 rounded-[10px] border transition-colors duration-150 cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-[#3B82F6]/10 border-[#3B82F6]/50'
                        : isNew
                        ? 'bg-[#1A2234]/70 border-[#2A354D] hover:border-[#3B82F6]/40'
                        : 'bg-[#141B2A] border-[#1F2A3F] hover:border-[#2A354D] hover:bg-[#1A2234]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border ${
                            isNew
                              ? 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/40'
                              : 'bg-[#1A2234] text-[#94A3B8] border-[#2A354D]'
                          }`}
                        >
                          {(inq.name || 'C').substring(0, 1).toUpperCase()}
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isNew && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0"
                              aria-label="Unread"
                            />
                          )}
                          <span
                            className={`text-xs truncate ${
                              isNew
                                ? 'font-semibold text-[#F8FAFC]'
                                : 'font-medium text-[#CBD5E1]'
                            }`}
                          >
                            {inq.name || 'Customer'}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wide shrink-0 ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/25 font-medium truncate max-w-[140px]">
                          {inq.service || 'General Inquiry'}
                        </span>
                        <span className="text-[10px] text-[#64748B] truncate">{sourceLabel}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#64748B] flex items-center gap-1 shrink-0">
                        <Clock className="w-2.5 h-2.5" />
                        {formatSafeRelative(inq.createdAt)}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {inq.message || 'No additional text provided.'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Detail Panel */}
        <div className="flex-1 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] flex flex-col overflow-hidden">
          {activeInquiry ? (
            <>
              {/* Elevated Detail Header */}
              <div className="bg-[#0F1521] border-b border-[#1E293B] px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-[10px] bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] font-bold text-sm shrink-0">
                    {(activeInquiry.name || 'C').substring(0, 2).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#F8FAFC] truncate">
                        {activeInquiry.name || 'Customer'}
                      </h2>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wide ${getStatusMeta(activeInquiry.status).badgeClass}`}
                      >
                        {getStatusMeta(activeInquiry.status).label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                      {activeInquiry.phone && (
                        <a
                          href={`tel:${activeInquiry.phone}`}
                          className="font-mono text-[#CBD5E1] hover:text-[#60A5FA] flex items-center gap-1.5 bg-[#1A2234] px-2 py-0.5 rounded-md border border-[#2A354D] transition-colors duration-150"
                        >
                          <Phone className="w-3 h-3 text-[#22C55E]" />
                          <span>{activeInquiry.phone}</span>
                        </a>
                      )}
                      {activeInquiry.email && (
                        <a
                          href={`mailto:${activeInquiry.email}`}
                          className="font-mono text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1.5 bg-[#1A2234] px-2 py-0.5 rounded-md border border-[#2A354D] transition-colors duration-150"
                        >
                          <Mail className="w-3 h-3 text-[#3B82F6]" />
                          <span>{activeInquiry.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs text-[#94A3B8] font-mono shrink-0">
                  <div>{formatSafeDate(activeInquiry.createdAt, 'yyyy-MM-dd • hh:mm a')}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {formatSafeRelative(activeInquiry.createdAt)}
                  </div>
                </div>
              </div>

              {/* Detail Content Body */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4">
                {/* Metadata Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-[10px] bg-[#0F1521] border border-[#1E293B] flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block">
                        Service Required
                      </span>
                      <span className="text-xs font-semibold text-amber-400 truncate block">
                        {activeInquiry.service || 'General Service Inquiry'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-[10px] bg-[#0F1521] border border-[#1E293B] flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/10 border border-[#3B82F6]/25 flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4 text-[#60A5FA]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block">
                        Source Channel
                      </span>
                      <span className="text-xs font-semibold text-[#CBD5E1] truncate block">
                        {activeInquiry.source || 'System Web'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Message Body Card */}
                <div className="p-4 sm:p-5 rounded-[12px] bg-[#0F1521] border border-[#1E293B] space-y-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">
                    Customer Note / Inquiry Details
                  </span>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed whitespace-pre-wrap">
                    {activeInquiry.message || 'No additional note provided by customer.'}
                  </p>
                </div>
              </div>

              {/* Elevated Action Footer */}
              <div className="bg-[#0F1521] border-t border-[#1E293B] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  {activeInquiry.status === 'new' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(activeInquiry.id, 'read')}
                      className="px-3 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#60A5FA]" />
                      <span>Mark as Read</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(activeInquiry.id, 'new')}
                      className="px-3 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#94A3B8]" />
                      <span>Mark as Unread</span>
                    </button>
                  )}

                  {activeInquiry.status !== 'replied' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(activeInquiry.id, 'replied')}
                      className="px-3 py-2 rounded-lg bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border border-[#22C55E]/35 text-[#22C55E] text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark as Replied</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeInquiry)}
                    className="px-3 py-2 rounded-lg bg-[#1A2234] hover:bg-rose-500/15 border border-[#2A354D] hover:border-rose-500/40 text-[#94A3B8] hover:text-rose-400 text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                    title="Delete Inquiry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                {activeInquiry.phone ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReplyWhatsApp(activeInquiry)}
                      className="px-4 py-2 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0F17] font-bold text-xs flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <WhatsAppIcon className="w-4 h-4 shrink-0" />
                      <span>Reply on WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSmsReplyTarget({
                          inquiry: activeInquiry,
                          message: buildInquiryReplySms(activeInquiry.name, activeInquiry.service)
                        })
                      }
                      className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>Reply via SMS</span>
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-16 gap-2.5 text-[#64748B]">
              <MessageSquare className="w-10 h-10 stroke-[1.5]" />
              <p className="text-xs font-medium text-[#94A3B8]">
                Select an inquiry from the inbox to view details
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-sm overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0F1521] border-b border-[#1E293B] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-semibold text-[#F8FAFC]">Delete Inquiry</h3>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 text-xs text-[#CBD5E1] leading-relaxed">
              Are you sure you want to delete the inquiry from{' '}
              <span className="font-semibold text-[#F8FAFC]">
                {deleteTarget.name || 'this customer'}
              </span>
              ? This action cannot be undone.
            </div>

            <div className="bg-[#0F1521] border-t border-[#1E293B] px-4 py-3 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] text-xs font-medium transition-colors duration-150 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send SMS Reply Modal */}
      <Suspense fallback={null}>
        {smsReplyTarget && (
          <SendSmsBillModal
            isOpen={!!smsReplyTarget}
            onClose={() => setSmsReplyTarget(null)}
            initialPhone={smsReplyTarget.inquiry?.phone || ''}
            presetMessage={smsReplyTarget.message}
            modalTitle="Reply via SMS"
            modalSubtitle={`${smsReplyTarget.inquiry?.name || 'Customer'} • ${smsReplyTarget.inquiry?.service || 'Inquiry'}`}
            messageLabel="SMS Reply Message"
            submitLabel="Send SMS Reply"
            onSent={async () => {
              if (smsReplyTarget.inquiry?.id) {
                await handleUpdateStatus(smsReplyTarget.inquiry.id, 'replied');
              }
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
