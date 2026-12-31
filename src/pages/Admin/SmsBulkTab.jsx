import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Send,
  Users,
  Search,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  FolderPlus,
  Sparkles,
  Tag,
  MessageSquare,
  Star,
  Clock,
  Loader2,
  Edit3,
  Check,
  X,
  FolderOpen
} from 'lucide-react';
import {
  buildBulkCampaignSms,
  estimateSmsSegments,
  getPhoneCompareKey,
  renderSmsTemplate,
  sendBulkSms,
  validateTextLkPhone
} from '../../services/smsService';
import { settingsService } from '../../services/supabaseService';
import { SHOP_DETAILS } from '../../services/printService';
import { computeAutoStarredCustomers } from '../../utils/helpers';
import { notify } from '../../utils/toast';

const GROUPS_STORAGE_KEY = 'desh_sms_contact_groups';
const CARD_CLASS = 'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4';
const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-2 rounded-lg outline-none transition-colors duration-150';

const readLocalGroups = () => {
  try {
    const raw = localStorage.getItem(GROUPS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalGroups = (groups) => {
  try {
    localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Non-blocking storage error
  }
};

export default function SmsBulkTab({ customersList = [], salesHistory = [] }) {
  const [groups, setGroups] = useState(() => readLocalGroups());
  const [savingGroups, setSavingGroups] = useState(false);

  // Selected saved group IDs to target in this Bulk SMS send
  const [selectedGroupIds, setSelectedGroupIds] = useState(() => new Set());
  // Manually marked customer IDs from the customer directory checklist
  const [markedCustomerIds, setMarkedCustomerIds] = useState(() => new Set());

  // Customer directory list filters
  const [searchQuery, setSearchQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [listFilter, setListFilter] = useState('all'); // 'all' | 'starred'
  const [includePhone2, setIncludePhone2] = useState(false);

  // Group creation / update controls
  const [groupNameInput, setGroupNameInput] = useState('');
  const [editingGroupId, setEditingGroupId] = useState(null);

  // Campaign message state
  const [activePreset, setActivePreset] = useState('newYearWishes');
  const [messageText, setMessageText] = useState(() => buildBulkCampaignSms('newYearWishes'));
  const [scheduleInput, setScheduleInput] = useState('');
  const messageTextareaRef = useRef(null);

  // Send confirmation & live progress
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(null); // { completed, total, sentCount, failedCount }
  const [lastDispatchResult, setLastDispatchResult] = useState(null);

  // Load saved SMS contact groups from Supabase on mount
  useEffect(() => {
    let active = true;
    settingsService
      .getSetting('sms_contact_groups')
      .then((cloud) => {
        if (active && Array.isArray(cloud)) {
          setGroups(cloud);
          writeLocalGroups(cloud);
        }
      })
      .catch(() => {
        // Fallback to localStorage already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const persistGroups = async (nextGroups) => {
    setGroups(nextGroups);
    writeLocalGroups(nextGroups);
    setSavingGroups(true);
    try {
      await settingsService.saveSetting('sms_contact_groups', nextGroups);
    } catch (err) {
      console.error('Failed to sync contact groups:', err);
      notify.error('Groups saved locally, but cloud sync failed.');
    } finally {
      setSavingGroups(false);
    }
  };

  const autoStarredInfo = useMemo(
    () => computeAutoStarredCustomers(salesHistory, { months: 3, limit: 10 }),
    [salesHistory]
  );

  // Normalize valid customers from customersList (those with at least one valid Text.lk phone)
  const validCustomers = useMemo(() => {
    const out = [];
    const seenIds = new Set();

    (customersList || []).forEach((c) => {
      if (!c?.id || seenIds.has(c.id)) return;
      const p1 = validateTextLkPhone(c.phone || '', { required: false });
      const p2 = validateTextLkPhone(c.phone2 || '', { required: false });
      const primaryPhone = p1.valid && p1.formatted ? p1.formatted : p2.valid && p2.formatted ? p2.formatted : '';
      const secondaryPhone = p1.valid && p1.formatted && p2.valid && p2.formatted && p2.formatted !== p1.formatted
        ? p2.formatted
        : '';

      if (!primaryPhone) return;
      seenIds.add(c.id);
      const nameLower = String(c.name || '').trim().toLowerCase();
      out.push({
        id: c.id,
        name: String(c.name || 'Customer').trim(),
        nameLower,
        phone: primaryPhone,
        phone2: secondaryPhone,
        area: String(c.area || '').trim(),
        isStarred: autoStarredInfo.starredKeys.has(nameLower)
      });
    });

    out.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    return out;
  }, [customersList, autoStarredInfo]);

  const customerById = useMemo(() => {
    const map = new Map();
    validCustomers.forEach((c) => map.set(c.id, c));
    return map;
  }, [validCustomers]);

  const uniqueAreas = useMemo(() => {
    const set = new Set();
    validCustomers.forEach((c) => {
      if (c.area) set.add(c.area);
    });
    return Array.from(set).sort();
  }, [validCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return validCustomers.filter((c) => {
      if (listFilter === 'starred' && !c.isStarred) return false;
      if (areaFilter && c.area !== areaFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.phone2 && c.phone2.toLowerCase().includes(q)) ||
        (c.area && c.area.toLowerCase().includes(q))
      );
    });
  }, [validCustomers, searchQuery, areaFilter, listFilter]);

  const toggleMarkedCustomer = (id) => {
    setMarkedCustomerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleMarkAllVisible = () => {
    setMarkedCustomerIds((prev) => {
      const next = new Set(prev);
      const allMarked =
        filteredCustomers.length > 0 && filteredCustomers.every((c) => next.has(c.id));
      if (allMarked) {
        filteredCustomers.forEach((c) => next.delete(c.id));
      } else {
        filteredCustomers.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const handleMarkStarred = () => {
    const starredIds = validCustomers.filter((c) => c.isStarred).map((c) => c.id);
    if (starredIds.length === 0) {
      notify.info('No auto-starred customers found yet.');
      return;
    }
    setMarkedCustomerIds((prev) => new Set([...prev, ...starredIds]));
    notify.success(`Marked ${starredIds.length} top starred customers.`);
  };

  const handleSaveOrUpdateGroup = async () => {
    const cleanName = groupNameInput.trim();
    if (!cleanName) {
      notify.error('Please enter a group name first.');
      return;
    }
    const memberIds = Array.from(markedCustomerIds).filter((id) => customerById.has(id));
    if (memberIds.length === 0) {
      notify.error('Please mark at least 1 customer from the list to save a group.');
      return;
    }

    if (editingGroupId) {
      const nextGroups = groups.map((g) =>
        g.id === editingGroupId
          ? {
              ...g,
              name: cleanName,
              memberIds,
              updatedAt: new Date().toISOString()
            }
          : g
      );
      await persistGroups(nextGroups);
      setSelectedGroupIds((prev) => new Set([...prev, editingGroupId]));
      setEditingGroupId(null);
      setGroupNameInput('');
      notify.success(`Updated group "${cleanName}" (${memberIds.length} contacts).`);
      return;
    }

    const duplicateName = groups.find(
      (g) => String(g.name || '').trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicateName) {
      notify.error(`A group named "${duplicateName.name}" already exists.`);
      return;
    }

    const newGroup = {
      id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      memberIds,
      createdAt: new Date().toISOString()
    };
    const nextGroups = [newGroup, ...groups];
    await persistGroups(nextGroups);
    setSelectedGroupIds((prev) => new Set([...prev, newGroup.id]));
    setGroupNameInput('');
    notify.success(`Created group "${cleanName}" with ${memberIds.length} contacts!`);
  };

  const handleLoadGroupForEdit = (group) => {
    const validIds = (group.memberIds || []).filter((id) => customerById.has(id));
    setMarkedCustomerIds(new Set(validIds));
    setGroupNameInput(group.name || '');
    setEditingGroupId(group.id);
    notify.info(`Loaded "${group.name}" (${validIds.length} members) into the checklist for editing.`);
  };

  const handleDeleteGroup = async (group) => {
    const nextGroups = groups.filter((g) => g.id !== group.id);
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      next.delete(group.id);
      return next;
    });
    if (editingGroupId === group.id) {
      setEditingGroupId(null);
      setGroupNameInput('');
    }
    await persistGroups(nextGroups);
    notify.success(`Deleted group "${group.name}".`);
  };

  const toggleGroupSelection = (groupId) => {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  // Combine selected saved groups + manually marked customers, deduplicated by normalized phone number
  const resolvedRecipients = useMemo(() => {
    const selectedMemberIds = new Set(markedCustomerIds);
    groups.forEach((g) => {
      if (selectedGroupIds.has(g.id)) {
        (g.memberIds || []).forEach((id) => selectedMemberIds.add(id));
      }
    });

    const seenPhones = new Set();
    const targets = [];

    selectedMemberIds.forEach((id) => {
      const cust = customerById.get(id);
      if (!cust) return;
      const phonesToAdd = includePhone2 && cust.phone2 ? [cust.phone, cust.phone2] : [cust.phone];
      phonesToAdd.forEach((p) => {
        const key = getPhoneCompareKey(p) || p;
        if (!key || seenPhones.has(key)) return;
        seenPhones.add(key);
        targets.push({
          id: cust.id,
          name: cust.name,
          phone: p
        });
      });
    });

    return targets;
  }, [markedCustomerIds, selectedGroupIds, groups, customerById, includePhone2]);

  const applyPreset = (presetId) => {
    setActivePreset(presetId);
    if (presetId === 'custom') return;
    if (presetId === 'customerFollowUp') {
      setMessageText(buildBulkCampaignSms('customerFollowUp', { keepNamePlaceholder: true }));
    } else {
      setMessageText(buildBulkCampaignSms(presetId));
    }
  };

  const handleInsertVariable = (tokenName) => {
    const token = `{{${tokenName}}}`;
    const el = messageTextareaRef.current;
    if (!el) {
      setMessageText((prev) => `${prev}${token}`);
      return;
    }
    const start = el.selectionStart ?? messageText.length;
    const end = el.selectionEnd ?? messageText.length;
    const next = messageText.slice(0, start) + token + messageText.slice(end);
    setMessageText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const sampleRecipientName = resolvedRecipients[0]?.name || 'Kasun Perera';
  const defaultYear = String(
    new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear()
  );
  const previewRenderedMessage = useMemo(
    () =>
      renderSmsTemplate(messageText, {
        shopName: SHOP_DETAILS?.name || 'DESH Digital Hub',
        shopPhone: SHOP_DETAILS?.phone || '071 998 9000',
        year: defaultYear,
        customerName: sampleRecipientName
      }),
    [messageText, sampleRecipientName, defaultYear]
  );
  const messageStats = useMemo(() => estimateSmsSegments(previewRenderedMessage), [previewRenderedMessage]);
  const hasPerCustomerTag = /\{\{\s*customerName\s*\}\}/i.test(messageText);

  const formattedScheduleTime = useMemo(() => {
    if (!scheduleInput) return '';
    // input type="datetime-local" gives YYYY-MM-DDTHH:mm -> Text.lk expects YYYY-MM-DD HH:mm
    return scheduleInput.replace('T', ' ').slice(0, 16);
  }, [scheduleInput]);

  const handleConfirmSendBulk = async () => {
    if (resolvedRecipients.length === 0 || !messageText.trim()) return;
    setSending(true);
    setSendProgress({ completed: 0, total: resolvedRecipients.length, sentCount: 0, failedCount: 0 });
    setLastDispatchResult(null);

    try {
      const result = await sendBulkSms({
        contacts: resolvedRecipients,
        message: messageText,
        scheduleTime: formattedScheduleTime,
        onProgress: (p) => setSendProgress(p)
      });
      setLastDispatchResult(result);
      setIsConfirmOpen(false);
      if (result.failedCount === 0) {
        notify.success(`Bulk SMS sent successfully to ${result.sentCount} contacts!`);
      } else if (result.sentCount > 0) {
        notify.error(`Sent to ${result.sentCount} contacts, ${result.failedCount} failed.`);
      } else {
        notify.error(result.errors[0] || 'Failed to send bulk SMS campaign.');
      }
    } catch (err) {
      console.error('Bulk SMS failed:', err);
      notify.error(err.message || 'Bulk SMS dispatch failed.');
      setIsConfirmOpen(false);
    } finally {
      setSending(false);
    }
  };

  const allVisibleMarked =
    filteredCustomers.length > 0 && filteredCustomers.every((c) => markedCustomerIds.has(c.id));

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (5 cols): Saved Groups + Customer Checklist */}
        <div className="xl:col-span-5 space-y-4">
          {/* Saved Contact Groups */}
          <div className={CARD_CLASS}>
            <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">
                    Contact Groups ({groups.length})
                  </h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    Select one or multiple groups to receive this SMS
                  </p>
                </div>
              </div>
              {savingGroups && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#60A5FA]" />}
            </div>

            {groups.length === 0 ? (
              <div className="bg-[#0F1521] border border-dashed border-[#2A354D] rounded-lg p-4 text-center text-xs text-[#64748B]">
                No contact groups created yet. Mark customers below, type a group name (e.g. &ldquo;New Year 2027&rdquo;), and click <span className="text-[#CBD5E1] font-semibold">Save Group</span>.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {groups.map((grp) => {
                  const isSelected = selectedGroupIds.has(grp.id);
                  const isEditingThis = editingGroupId === grp.id;
                  const validMemberCount = (grp.memberIds || []).filter((id) => customerById.has(id)).length;

                  return (
                    <div
                      key={grp.id}
                      onClick={() => toggleGroupSelection(grp.id)}
                      className={`p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50'
                          : 'bg-[#0F1521] border-[#1E293B] hover:border-[#2A354D]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#F8FAFC] truncate">
                              {grp.name}
                            </span>
                            {isEditingThis && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                Editing
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-[#94A3B8]">
                            {validMemberCount} valid {validMemberCount === 1 ? 'contact' : 'contacts'}
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadGroupForEdit(grp)}
                          title="Load members into checklist to edit group"
                          className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#60A5FA] hover:bg-[#1A2234] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(grp)}
                          title="Delete group"
                          className="p-1.5 rounded-md text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer Directory Checklist + Create Group Bar */}
          <div className={CARD_CLASS}>
            <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3 mb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#60A5FA]" />
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  Mark Customers ({markedCustomerIds.size} marked)
                </h3>
              </div>
              <span className="text-[10px] font-mono text-[#94A3B8]">
                {validCustomers.length} valid numbers
              </span>
            </div>

            {/* Save Marked Customers as Group */}
            <div className="bg-[#0F1521] border border-[#1E293B] rounded-lg p-2.5 mb-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={groupNameInput}
                  onChange={(e) => setGroupNameInput(e.target.value)}
                  placeholder={editingGroupId ? 'Rename or update group...' : 'New group name (e.g. New Year 2027)'}
                  className={INPUT_CLASS}
                />
                {editingGroupId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGroupId(null);
                      setGroupNameInput('');
                    }}
                    title="Cancel editing group"
                    className="p-2 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveOrUpdateGroup}
                  disabled={savingGroups || markedCustomerIds.size === 0 || !groupNameInput.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  {editingGroupId ? <Check className="w-3.5 h-3.5" /> : <FolderPlus className="w-3.5 h-3.5" />}
                  <span>{editingGroupId ? 'Update' : 'Save Group'}</span>
                </button>
              </div>
            </div>

            {/* Filter & Quick Mark Toolbar */}
            <div className="space-y-2 mb-3">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[150px]">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, phone, area..."
                    className={`${INPUT_CLASS} pl-8`}
                  />
                </div>
                {uniqueAreas.length > 0 && (
                  <select
                    value={areaFilter}
                    onChange={(e) => setAreaFilter(e.target.value)}
                    className="bg-[#1A2234] border border-[#2A354D] rounded-lg px-2.5 py-1.5 text-xs text-[#CBD5E1] outline-none cursor-pointer max-w-[130px]"
                  >
                    <option value="">All Areas</option>
                    {uniqueAreas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleMarkAllVisible}
                    className="px-2 py-1 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] cursor-pointer font-medium"
                  >
                    {allVisibleMarked ? 'Unmark Visible' : `Mark Visible (${filteredCustomers.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkStarred}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 cursor-pointer font-medium"
                  >
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>Top 10</span>
                  </button>
                  {markedCustomerIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setMarkedCustomerIds(new Set())}
                      className="px-2 py-1 rounded text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <label className="inline-flex items-center gap-1.5 text-[#94A3B8] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={listFilter === 'starred'}
                    onChange={(e) => setListFilter(e.target.checked ? 'starred' : 'all')}
                    className="rounded border-[#2A354D] text-amber-400 focus:ring-amber-400 bg-[#1A2234] cursor-pointer"
                  />
                  <span>Starred only</span>
                </label>
              </div>
            </div>

            {/* Customer Checklist */}
            <div className="max-h-72 overflow-y-auto custom-scrollbar divide-y divide-[#1F2A3F] bg-[#0F1521] border border-[#1E293B] rounded-lg">
              {filteredCustomers.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  No valid customer contacts match your filter.
                </div>
              ) : (
                filteredCustomers.map((c) => {
                  const isMarked = markedCustomerIds.has(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isMarked ? 'bg-[#3B82F6]/10' : 'hover:bg-[#1A2234]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isMarked}
                          onChange={() => toggleMarkedCustomer(c.id)}
                          className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {c.isStarred && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
                            <span className="text-xs font-medium text-[#F8FAFC] truncate">
                              {c.name}
                            </span>
                          </div>
                          {c.area && (
                            <span className="text-[10px] text-[#64748B] truncate block">
                              {c.area}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-mono text-[11px] text-[#94A3B8]">
                        <div>{c.phone}</div>
                        {c.phone2 && (
                          <div className="text-[10px] text-[#64748B]">{c.phone2}</div>
                        )}
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Bulk SMS Composer, Preview & Dispatch */}
        <div className="xl:col-span-7 space-y-4">
          <div className={`${CARD_CLASS} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#4ADE80] shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#F8FAFC]">
                    Bulk Promotional &amp; Wishes SMS
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Send New Year wishes, promos, or announcements to your selected groups &amp; marked customers.
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/35 text-[#60A5FA] text-xs font-mono font-semibold tabular-nums">
                {resolvedRecipients.length} Unique {resolvedRecipients.length === 1 ? 'Recipient' : 'Recipients'}
              </span>
            </div>

            {/* Campaign Presets */}
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block mb-2">
                Quick Campaign Presets
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'newYearWishes', label: 'New Year Wishes', icon: Sparkles },
                  { id: 'promoOffer', label: 'Promotional Offer', icon: Tag },
                  { id: 'customerFollowUp', label: 'Greeting (With Name)', icon: Users },
                  { id: 'custom', label: 'Custom Message', icon: Plus }
                ].map((preset) => {
                  const Icon = preset.icon;
                  const active = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6]/60 text-[#60A5FA]'
                          : 'bg-[#0F1521] hover:bg-[#1A2234] border-[#1E293B] text-[#CBD5E1]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Audience Summary */}
            <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[#F8FAFC]">Target Audience:</span>
                  {selectedGroupIds.size > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 text-[11px] font-mono">
                      {selectedGroupIds.size} {selectedGroupIds.size === 1 ? 'group' : 'groups'}
                    </span>
                  )}
                  {markedCustomerIds.size > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 text-[11px] font-mono">
                      {markedCustomerIds.size} marked
                    </span>
                  )}
                  {selectedGroupIds.size === 0 && markedCustomerIds.size === 0 && (
                    <span className="text-[#64748B]">Select groups or mark customers on the left</span>
                  )}
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includePhone2}
                    onChange={(e) => setIncludePhone2(e.target.checked)}
                    className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer"
                  />
                  <span>Also send to Phone 2</span>
                </label>
              </div>

              {resolvedRecipients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto custom-scrollbar pt-1">
                  {resolvedRecipients.slice(0, 24).map((r) => (
                    <span
                      key={r.phone}
                      className="px-2 py-0.5 rounded-full bg-[#141B2A] border border-[#1F2A3F] text-[10px] text-[#CBD5E1] font-mono"
                    >
                      {r.name} ({r.phone})
                    </span>
                  ))}
                  {resolvedRecipients.length > 24 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#1A2234] border border-[#2A354D] text-[10px] text-[#94A3B8] font-mono">
                      +{resolvedRecipients.length - 24} more
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Variable Chips + Message Composer */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold mr-1">
                    Insert:
                  </span>
                  {['shopName', 'shopPhone', 'customerName', 'year'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleInsertVariable(v)}
                      className="px-2 py-0.5 rounded bg-[#1A2234] hover:bg-[#3B82F6]/20 border border-[#2A354D] hover:border-[#3B82F6]/50 text-[11px] font-mono text-[#60A5FA] cursor-pointer transition-colors"
                    >
                      {`{{${v}}}`}
                    </button>
                  ))}
                </div>

                <span className="text-[10px] font-mono text-[#94A3B8]">
                  {hasPerCustomerTag ? 'Personalized per contact' : 'Fast batch send (50/req)'}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1.5">
                    Campaign Message
                  </label>
                  <textarea
                    ref={messageTextareaRef}
                    rows={6}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Write your New Year wishes or promotional offer..."
                    className={`${INPUT_CLASS} font-mono resize-none leading-relaxed`}
                  />
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Live Preview ({sampleRecipientName})
                    </span>
                    <span className="text-[10px] font-mono text-[#64748B] tabular-nums">
                      {messageStats.length} chars • {messageStats.segments}{' '}
                      {messageStats.segments === 1 ? 'SMS' : 'SMS parts'}
                    </span>
                  </div>
                  <div className="flex-1 bg-[#0F1521] border border-[#1E293B] rounded-lg p-3 text-xs font-mono text-[#E2E8F0] whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-[155px] custom-scrollbar">
                    {previewRenderedMessage || 'Type a message to see preview...'}
                  </div>
                </div>
              </div>
            </div>

            {/* Optional Schedule + Total Estimate + Dispatch Button */}
            <div className="pt-3 border-t border-[#1E293B] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="w-full sm:w-64">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5 mb-1">
                  <Clock className="w-3 h-3 text-[#60A5FA]" />
                  <span>Schedule Send (Optional)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="datetime-local"
                    value={scheduleInput}
                    onChange={(e) => setScheduleInput(e.target.value)}
                    className={`${INPUT_CLASS} font-mono py-1.5`}
                  />
                  {scheduleInput && (
                    <button
                      type="button"
                      onClick={() => setScheduleInput('')}
                      title="Clear schedule (send immediately)"
                      className="p-1.5 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-1.5">
                {resolvedRecipients.length > 0 && (
                  <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                    Est. usage: {resolvedRecipients.length} recipients &times; {messageStats.segments || 1} part{messageStats.segments > 1 ? 's' : ''} ={' '}
                    <span className="text-[#F8FAFC] font-semibold">
                      {resolvedRecipients.length * Math.max(1, messageStats.segments)} SMS units
                    </span>
                  </span>
                )}
                <button
                  type="button"
                  disabled={sending || resolvedRecipients.length === 0 || !messageText.trim()}
                  onClick={() => setIsConfirmOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {formattedScheduleTime
                      ? `Schedule Bulk SMS (${resolvedRecipients.length})`
                      : `Send Bulk SMS (${resolvedRecipients.length})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Live Progress & Last Result */}
            {sending && sendProgress && (
              <div className="bg-[#0F1521] border border-[#3B82F6]/40 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#60A5FA] flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Sending Bulk SMS Campaign...
                  </span>
                  <span className="font-mono text-[#F8FAFC] tabular-nums">
                    {sendProgress.completed} / {sendProgress.total}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#1A2234] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#3B82F6] transition-all duration-200"
                    style={{
                      width: `${Math.round((sendProgress.completed / Math.max(1, sendProgress.total)) * 100)}%`
                    }}
                  />
                </div>
              </div>
            )}

            {lastDispatchResult && !sending && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                  lastDispatchResult.failedCount === 0
                    ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#4ADE80]'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                {lastDispatchResult.failedCount === 0 ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="font-semibold">
                    Campaign Complete: {lastDispatchResult.sentCount} sent, {lastDispatchResult.failedCount} failed (out of {lastDispatchResult.totalTargets})
                  </div>
                  {lastDispatchResult.errors?.length > 0 && (
                    <div className="text-[11px] font-mono opacity-90">
                      {lastDispatchResult.errors.slice(0, 3).join(' | ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal Before Bulk SMS Dispatch */}
      {isConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/80 backdrop-blur-sm"
          onClick={() => !sending && setIsConfirmOpen(false)}
        >
          <div
            className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-w-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#F8FAFC]">
                    Confirm Bulk SMS Dispatch
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    {resolvedRecipients.length} unique recipients • ~{resolvedRecipients.length * Math.max(1, messageStats.segments)} SMS units
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={() => setIsConfirmOpen(false)}
                className="text-[#94A3B8] hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-[#1A2234] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {formattedScheduleTime && (
                <div className="px-3 py-2 rounded-lg bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-xs font-mono text-[#60A5FA]">
                  Scheduled Time: {formattedScheduleTime}
                </div>
              )}

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Message Preview
                </div>
                <div className="bg-[#0F1521] border border-[#1E293B] rounded-lg p-3 text-xs font-mono text-[#F8FAFC] whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto custom-scrollbar">
                  {previewRenderedMessage}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1E293B]">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setIsConfirmOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[#CBD5E1] bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleConfirmSendBulk}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{sending ? 'Sending...' : `Send to ${resolvedRecipients.length} Contacts`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
