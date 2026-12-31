import { Fragment, useState, useMemo, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  Search,
  Loader2,
  RefreshCw,
  Sparkles,
  GitMerge
} from 'lucide-react';
import {
  extractGoogleContacts,
  getPhoneMatchKey,
  cleanImportedContactName
} from '../../utils/contactsCsvParser';
import { validateTextLkPhone } from '../../services/smsService';
import { customerService } from '../../services/supabaseService';
import { notify } from '../../utils/toast';

export default function ImportContactsCsvModal({
  isOpen,
  onClose,
  existingCustomers = [],
  onImported
}) {
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [rowEdits, setRowEdits] = useState({});
  const [actionOverrides, setActionOverrides] = useState({});
  const [mergeEditsByTarget, setMergeEditsByTarget] = useState({});
  const [previewFilter, setPreviewFilter] = useState('all'); // 'all' | 'new' | 'auto-merge' | 'duplicates' | 'dual' | 'invalid'
  const [searchQuery, setSearchQuery] = useState('');
  const [autoMergeSameName, setAutoMergeSameName] = useState(true);
  const [mergeSamePhone, setMergeSamePhone] = useState(false);
  const [excludedKeys, setExcludedKeys] = useState(() => new Set());
  const [importing, setImporting] = useState(false);

  const resetPicker = () => {
    setFileName('');
    setParseResult(null);
    setRowEdits({});
    setActionOverrides({});
    setMergeEditsByTarget({});
    setPreviewFilter('all');
    setSearchQuery('');
    setAutoMergeSameName(true);
    setMergeSamePhone(false);
    setExcludedKeys(new Set());
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    if (importing) return;
    resetPicker();
    onClose();
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      notify.error('Please upload a valid .csv file exported from Google Contacts.');
      return;
    }

    try {
      const text = await file.text();
      const parsed = extractGoogleContacts(text);
      if (parsed.error) {
        notify.error(parsed.error);
        return;
      }
      setFileName(file.name);
      setParseResult(parsed);
      setRowEdits({});
      setActionOverrides({});
      setMergeEditsByTarget({});
      setPreviewFilter('all');
      setAutoMergeSameName(true);
      setMergeSamePhone(false);
      setExcludedKeys(new Set());
    } catch (err) {
      console.error('Error reading CSV:', err);
      notify.error('Failed to read the CSV file.');
    }
  };

  const updateRowField = (idx, field, value) => {
    setRowEdits((prev) => ({
      ...prev,
      [idx]: {
        ...(prev[idx] || {}),
        [field]: field === 'name' ? cleanImportedContactName(value, { trimEdges: false }) : value
      }
    }));
  };

  const updateTargetMergeField = (targetKey, field, value) => {
    setMergeEditsByTarget((prev) => ({
      ...prev,
      [targetKey]: {
        ...(prev[targetKey] || {}),
        [field]: value
      }
    }));
  };

  const { classifiedRows, dbMergePlansByTarget } = useMemo(() => {
    if (!parseResult?.contacts) return { classifiedRows: [], dbMergePlansByTarget: new Map() };

    // Index existing DB customers (prefer oldest / highest-history profile for same name)
    const existingByName = new Map();
    const existingByPhone = new Map();
    const sortedExisting = [...(existingCustomers || [])].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return (b.allTimeBillCount || 0) - (a.allTimeBillCount || 0);
    });

    sortedExisting.forEach((c) => {
      const nKey = String(c.name || '').trim().toLowerCase();
      if (nKey && !existingByName.has(nKey)) existingByName.set(nKey, c);
      const p1Key = getPhoneMatchKey(c.phone);
      const p2Key = getPhoneMatchKey(c.phone2);
      if (p1Key && !existingByPhone.has(p1Key)) existingByPhone.set(p1Key, c);
      if (p2Key && !existingByPhone.has(p2Key)) existingByPhone.set(p2Key, c);
    });

    const firstCsvByName = new Map();
    const firstCsvByPhone = new Map();

    // Pass 1: classify each CSV row & determine default/selected action
    const rows = parseResult.contacts.map((contact, idx) => {
      const edit = rowEdits[idx] || {};
      const rowKey = String(idx);
      const nameVal = edit.name !== undefined ? edit.name : contact.name;
      const rawPhone1 = edit.phone !== undefined ? edit.phone : contact.phone;
      const rawPhone2 = edit.phone2 !== undefined ? edit.phone2 : (contact.phone2 || '');
      const nKey = nameVal.trim().toLowerCase();

      const dbNameMatch = nKey ? existingByName.get(nKey) || null : null;
      const p1Check = validateTextLkPhone(rawPhone1, { required: true });
      const p2Check = rawPhone2.trim()
        ? validateTextLkPhone(rawPhone2, { required: false })
        : { valid: true, formatted: '', error: null };

      const phone1Formatted = p1Check.valid ? p1Check.formatted : rawPhone1;
      const phone2Formatted = p2Check.valid ? p2Check.formatted : rawPhone2;

      const p1Key = p1Check.valid ? getPhoneMatchKey(phone1Formatted) : '';
      const p2Key = p2Check.valid && phone2Formatted ? getPhoneMatchKey(phone2Formatted) : '';

      let matchType = 'new'; // 'new' | 'same-name-db' | 'same-name-csv' | 'same-phone-db' | 'same-phone-csv' | 'invalid'
      let statusNote = '';
      let existingMatch = null;
      let csvParentRow = null;

      if (!nameVal.trim()) {
        matchType = 'invalid';
        statusNote = 'Name is required.';
      } else if (!p1Check.valid) {
        matchType = 'invalid';
        statusNote = p1Check.error || 'Invalid Text.lk Phone 1 format.';
      } else if (rawPhone2.trim() && !p2Check.valid) {
        matchType = 'invalid';
        statusNote = p2Check.error || 'Invalid Text.lk Phone 2 format.';
      } else if (p1Key && p2Key && p1Key === p2Key) {
        matchType = 'invalid';
        statusNote = 'Phone 1 and Phone 2 cannot be identical.';
      } else if (dbNameMatch) {
        matchType = 'same-name-db';
        existingMatch = dbNameMatch;
        statusNote = `Matches "${dbNameMatch.name}" (${dbNameMatch.allTimeBillCount || 0} bills)`;
      } else if (nKey && firstCsvByName.has(nKey)) {
        matchType = 'same-name-csv';
        csvParentRow = firstCsvByName.get(nKey);
        statusNote = `Same name as CSV row #${csvParentRow.idx + 1}`;
      } else if ((p1Key && existingByPhone.has(p1Key)) || (p2Key && existingByPhone.has(p2Key))) {
        matchType = 'same-phone-db';
        existingMatch = existingByPhone.get(p1Key) || existingByPhone.get(p2Key);
        statusNote = `Same phone as "${existingMatch.name}" (${existingMatch.allTimeBillCount || 0} bills)`;
      } else if ((p1Key && firstCsvByPhone.has(p1Key)) || (p2Key && firstCsvByPhone.has(p2Key))) {
        matchType = 'same-phone-csv';
        csvParentRow = firstCsvByPhone.get(p1Key) || firstCsvByPhone.get(p2Key);
        statusNote = `Same phone as CSV "${csvParentRow.name}"`;
      }

      const rowObj = {
        ...contact,
        idx,
        rowKey,
        name: nameVal,
        phone: rawPhone1,
        phone2: rawPhone2,
        formattedPhone: phone1Formatted,
        formattedPhone2: p2Check.valid && p2Key !== p1Key ? phone2Formatted : '',
        p1Key,
        p2Key,
        matchType,
        statusNote,
        existingMatch,
        csvParentRow
      };

      if (matchType === 'new') {
        if (nKey && !firstCsvByName.has(nKey)) firstCsvByName.set(nKey, rowObj);
        if (p1Key && !firstCsvByPhone.has(p1Key)) firstCsvByPhone.set(p1Key, rowObj);
        if (p2Key && !firstCsvByPhone.has(p2Key)) firstCsvByPhone.set(p2Key, rowObj);
      }

      // Resolve effective action
      const override = actionOverrides[idx];
      let action;
      if (matchType === 'invalid') {
        action = 'invalid';
      } else if (matchType === 'same-name-db') {
        action = override || (autoMergeSameName ? 'auto-merge' : 'skip');
      } else if (matchType === 'same-name-csv') {
        action = override || (autoMergeSameName ? 'merge-csv' : 'skip');
      } else if (matchType === 'same-phone-db') {
        action = override || (mergeSamePhone ? 'merge-phone' : 'skip');
      } else if (matchType === 'same-phone-csv') {
        action = override || 'skip';
      } else {
        action = override || 'insert';
      }

      rowObj.action = action;
      return rowObj;
    });

    // Pass 2: aggregate merged phone additions per DB target so preview shows exact final result
    const targetGroups = new Map();
    rows.forEach((r) => {
      if (excludedKeys.has(r.rowKey)) return;
      if ((r.action === 'auto-merge' || r.action === 'merge-phone') && r.existingMatch) {
        const targetId = r.existingMatch.directoryId || r.existingMatch.id || `name:${r.existingMatch.name?.toLowerCase()}`;
        if (!targetGroups.has(targetId)) {
          targetGroups.set(targetId, {
            targetKey: targetId,
            existing: r.existingMatch,
            rows: []
          });
        }
        targetGroups.get(targetId).rows.push(r);
      }
    });

    const mergePlans = new Map();
    targetGroups.forEach((entry, targetKey) => {
      const existing = entry.existing;
      let autoP1 = existing.phone || '';
      let autoP2 = existing.phone2 || '';
      const seenKeys = new Set([getPhoneMatchKey(autoP1), getPhoneMatchKey(autoP2)].filter(Boolean));
      const addedPhones = [];

      entry.rows.forEach((r) => {
        [r.formattedPhone, r.formattedPhone2].forEach((cand) => {
          const clean = String(cand || '').trim();
          if (!clean) return;
          const k = getPhoneMatchKey(clean);
          if (!k || seenKeys.has(k)) return;
          if (!String(autoP1 || '').trim()) {
            autoP1 = clean;
            seenKeys.add(k);
            addedPhones.push(clean);
          } else if (!String(autoP2 || '').trim()) {
            autoP2 = clean;
            seenKeys.add(k);
            addedPhones.push(clean);
          }
        });
      });

      const edits = mergeEditsByTarget[targetKey] || {};
      const rawName = edits.nextName !== undefined ? edits.nextName : (existing.name || '');
      const rawP1 = edits.nextPhone !== undefined ? edits.nextPhone : autoP1;
      const rawP2 = edits.nextPhone2 !== undefined ? edits.nextPhone2 : autoP2;

      const p1Check = rawP1.trim()
        ? validateTextLkPhone(rawP1, { required: false })
        : { valid: true, formatted: '', error: null };
      const p2Check = rawP2.trim()
        ? validateTextLkPhone(rawP2, { required: false })
        : { valid: true, formatted: '', error: null };

      const finalName = rawName.trim();
      const finalP1 = p1Check.valid ? p1Check.formatted : rawP1.trim();
      const finalP2 = p2Check.valid ? p2Check.formatted : rawP2.trim();
      const samePhones = Boolean(p1Check.valid && p2Check.valid && finalP1 && finalP2 && finalP1 === finalP2);
      const hasError = !finalName || !p1Check.valid || !p2Check.valid || samePhones;

      mergePlans.set(targetKey, {
        targetKey,
        primaryDirectoryId: existing.directoryId || existing.id || null,
        existingName: existing.name || '',
        existingPhone: existing.phone || '',
        existingPhone2: existing.phone2 || '',
        area: existing.area || '',
        billCount: existing.allTimeBillCount || 0,
        dueCount: existing.records?.length || 0,
        rawName,
        rawP1,
        rawP2,
        p1Check,
        p2Check,
        samePhones,
        hasError,
        nextName: finalName,
        nextPhone: finalP1,
        nextPhone2: finalP2,
        nameChanged: finalName !== String(existing.name || '').trim(),
        phoneChanged:
          String(finalP1 || '') !== String(existing.phone || '') ||
          String(finalP2 || '') !== String(existing.phone2 || ''),
        addedPhones,
        leadRowIdx: entry.rows[0]?.idx
      });
    });

    // Attach merge target info back onto rows
    rows.forEach((r) => {
      if ((r.action === 'auto-merge' || r.action === 'merge-phone') && r.existingMatch) {
        const targetId = r.existingMatch.directoryId || r.existingMatch.id || `name:${r.existingMatch.name?.toLowerCase()}`;
        r.mergeTargetKey = targetId;
        r.mergePlan = mergePlans.get(targetId) || null;
      } else {
        r.mergeTargetKey = null;
        r.mergePlan = null;
      }
    });

    return { classifiedRows: rows, dbMergePlansByTarget: mergePlans };
  }, [parseResult, existingCustomers, rowEdits, actionOverrides, autoMergeSameName, mergeSamePhone, excludedKeys, mergeEditsByTarget]);

  const summary = useMemo(() => {
    let newCount = 0;
    let sameNameDupCount = 0;
    let samePhoneDupCount = 0;
    let invalidCount = 0;
    let dualNumberCount = 0;
    let cleanedNameCount = 0;

    classifiedRows.forEach((r) => {
      if (r.nameCleaned) cleanedNameCount += 1;
      if (r.formattedPhone2) dualNumberCount += 1;
      if (r.matchType === 'new') newCount += 1;
      else if (r.matchType === 'same-name-db' || r.matchType === 'same-name-csv') sameNameDupCount += 1;
      else if (r.matchType === 'same-phone-db' || r.matchType === 'same-phone-csv') samePhoneDupCount += 1;
      else invalidCount += 1;
    });

    return {
      totalParsed: classifiedRows.length,
      newCount,
      sameNameDupCount,
      samePhoneDupCount,
      duplicateTotal: sameNameDupCount + samePhoneDupCount,
      invalidCount,
      dualNumberCount,
      cleanedNameCount,
      skippedNoPhone: parseResult?.skippedCount || 0
    };
  }, [classifiedRows, parseResult]);

  const actionableRows = useMemo(
    () =>
      classifiedRows.filter(
        (r) =>
          !excludedKeys.has(r.rowKey) &&
          r.action !== 'invalid' &&
          r.action !== 'skip'
      ),
    [classifiedRows, excludedKeys]
  );

  const hasMergeValidationErrors = useMemo(
    () => Array.from(dbMergePlansByTarget.values()).some((p) => p.hasError),
    [dbMergePlansByTarget]
  );

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classifiedRows.filter((r) => {
      if (previewFilter === 'new' && r.matchType !== 'new') return false;
      if (previewFilter === 'auto-merge' && r.matchType !== 'same-name-db' && r.matchType !== 'same-name-csv') return false;
      if (
        previewFilter === 'duplicates' &&
        r.matchType !== 'same-name-db' &&
        r.matchType !== 'same-name-csv' &&
        r.matchType !== 'same-phone-db' &&
        r.matchType !== 'same-phone-csv'
      ) {
        return false;
      }
      if (previewFilter === 'dual' && !String(r.phone2 || '').trim()) return false;
      if (previewFilter === 'invalid' && r.matchType !== 'invalid') return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.phone2 && r.phone2.toLowerCase().includes(q)) ||
        (r.existingMatch?.name && r.existingMatch.name.toLowerCase().includes(q)) ||
        (r.area && r.area.toLowerCase().includes(q))
      );
    });
  }, [classifiedRows, searchQuery, previewFilter]);

  const toggleableVisibleKeys = useMemo(
    () => visibleRows.filter((r) => r.matchType !== 'invalid').map((r) => r.rowKey),
    [visibleRows]
  );

  const allVisibleSelected =
    toggleableVisibleKeys.length > 0 &&
    toggleableVisibleKeys.every((k) => !excludedKeys.has(k));

  const toggleSelectAllVisible = () => {
    setExcludedKeys((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        toggleableVisibleKeys.forEach((k) => next.add(k));
      } else {
        toggleableVisibleKeys.forEach((k) => next.delete(k));
      }
      return next;
    });
  };

  const toggleRowIncluded = (rowKey) => {
    setExcludedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  const handleImport = async () => {
    if (hasMergeValidationErrors) {
      notify.error('Please fix invalid names or phone numbers in the merge preview before submitting.');
      return;
    }

    // 1. Consolidate CSV 'insert' rows + any 'merge-csv' phone additions into their parent CSV row
    const insertMap = new Map();
    const extraInserts = [];

    actionableRows
      .filter((r) => r.action === 'insert')
      .forEach((r) => {
        const entry = {
          name: r.name.trim(),
          phone: r.formattedPhone,
          phone2: r.formattedPhone2,
          area: r.area || ''
        };
        insertMap.set(r.idx, entry);
      });

    actionableRows
      .filter((r) => r.action === 'merge-csv' && r.csvParentRow)
      .forEach((r) => {
        const parent = insertMap.get(r.csvParentRow.idx);
        if (!parent) {
          extraInserts.push({
            name: r.name.trim(),
            phone: r.formattedPhone,
            phone2: r.formattedPhone2,
            area: r.area || ''
          });
          return;
        }
        const seen = new Set([getPhoneMatchKey(parent.phone), getPhoneMatchKey(parent.phone2)].filter(Boolean));
        [r.formattedPhone, r.formattedPhone2].forEach((cand) => {
          const clean = String(cand || '').trim();
          const k = getPhoneMatchKey(clean);
          if (!clean || !k || seen.has(k)) return;
          if (!parent.phone) {
            parent.phone = clean;
            seen.add(k);
          } else if (!parent.phone2) {
            parent.phone2 = clean;
            seen.add(k);
          }
        });
      });

    // DB merge clusters (also handle rare orphan DB due with null primaryDirectoryId by creating a record)
    const dbClustersToMerge = [];
    dbMergePlansByTarget.forEach((plan) => {
      if (plan.primaryDirectoryId) {
        dbClustersToMerge.push({
          primaryDirectoryId: plan.primaryDirectoryId,
          nextName: plan.nextName,
          nameChanged: plan.nameChanged,
          nextPhone: plan.nextPhone,
          nextPhone2: plan.nextPhone2,
          phoneChanged: plan.phoneChanged,
          duplicateDirectoryIds: [],
          dueRecordIds: []
        });
      } else if (plan.nextName) {
        extraInserts.push({
          name: plan.nextName,
          phone: plan.nextPhone,
          phone2: plan.nextPhone2,
          area: plan.area || ''
        });
      }
    });

    const toInsert = [...insertMap.values(), ...extraInserts];

    if (toInsert.length === 0 && dbClustersToMerge.length === 0) {
      notify.error('No contacts selected to import or merge.');
      return;
    }

    setImporting(true);
    try {
      let insertedCount = 0;
      let mergedCount = 0;

      if (toInsert.length > 0) {
        const created = await customerService.bulkCreateCustomers(toInsert, { allowDuplicates: true });
        insertedCount = created.length;
      }

      if (dbClustersToMerge.length > 0) {
        const mergedRes = await customerService.autoMergeSameNameClusters(dbClustersToMerge);
        mergedCount = mergedRes.mergedGroups;
      }

      const parts = [];
      if (insertedCount > 0) parts.push(`${insertedCount} contacts imported`);
      if (mergedCount > 0) parts.push(`${mergedCount} existing profiles merged (phones updated, records preserved)`);
      notify.success(parts.join(' • ') || 'Import complete!');

      if (onImported) await onImported(insertedCount + mergedCount);
      resetPicker();
      onClose();
    } catch (err) {
      console.error('Failed to import contacts:', err);
      notify.error(err.message || 'Failed to import CSV contacts.');
    } finally {
      setImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] shadow-2xl flex flex-col overflow-hidden text-[#F8FAFC]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#F8FAFC] truncate">
                Import Google Contacts CSV
              </h3>
              <p className="text-[11px] text-[#94A3B8] truncate">
                Cleans symbols &amp; emojis, finds duplicates, previews Auto Merge (phone additions only, records preserved) &amp; lets you edit/clear before submit
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={importing}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex-1 min-h-0 flex flex-col gap-3.5 overflow-y-auto custom-scrollbar">
          {!parseResult ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const droppedFile = e.dataTransfer.files?.[0];
                if (droppedFile) handleFile(droppedFile);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                  : 'border-[#2A354D] hover:border-[#3B82F6]/60 bg-[#0F1521]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) handleFile(selected);
                }}
              />
              <div className="w-12 h-12 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] mx-auto mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                Drop your Google Contacts CSV file here, or click to browse
              </p>
              <p className="text-xs text-[#94A3B8] mt-1.5 max-w-lg mx-auto leading-relaxed">
                Supports <span className="font-mono text-[#CBD5E1]">contacts.google.com → Export → Google CSV</span>.
                Automatically cleans names, detects same-name &amp; same-phone duplicates, previews Auto Merge results, and validates Phone 1 &amp; Phone 2 before saving.
              </p>
            </div>
          ) : (
            <>
              {/* File Summary Bar */}
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-[#4ADE80] shrink-0" />
                  <span className="text-xs font-mono font-semibold text-[#F8FAFC] truncate">
                    {fileName}
                  </span>
                  <button
                    type="button"
                    onClick={resetPicker}
                    className="inline-flex items-center gap-1 text-[11px] text-[#60A5FA] hover:text-[#93C5FD] cursor-pointer shrink-0 ml-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Change file</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                    New: {summary.newCount}
                  </span>
                  {summary.sameNameDupCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                      Same Name (Auto Merge): {summary.sameNameDupCount}
                    </span>
                  )}
                  {summary.samePhoneDupCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Same Phone: {summary.samePhoneDupCount}
                    </span>
                  )}
                  {summary.dualNumberCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                      2 Numbers: {summary.dualNumberCount}
                    </span>
                  )}
                  {summary.cleanedNameCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      Cleaned: {summary.cleanedNameCount}
                    </span>
                  )}
                  {summary.invalidCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                      Invalid: {summary.invalidCount}
                    </span>
                  )}
                  {summary.skippedNoPhone > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#1A2234] text-[#94A3B8] border border-[#2A354D]">
                      No Phone: {summary.skippedNoPhone}
                    </span>
                  )}
                </div>
              </div>

              {/* Filter Tabs, Search & Duplicate Auto-Merge Toggles */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-52">
                      <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter preview contacts..."
                        className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1 bg-[#0F1521] border border-[#1E293B] p-0.5 rounded-lg text-[11px]">
                      {[
                        { id: 'all', label: `All (${summary.totalParsed})` },
                        { id: 'new', label: `New (${summary.newCount})` },
                        ...(summary.sameNameDupCount > 0
                          ? [{ id: 'auto-merge', label: `Auto Merge (${summary.sameNameDupCount})` }]
                          : []),
                        ...(summary.duplicateTotal > 0
                          ? [{ id: 'duplicates', label: `Duplicates (${summary.duplicateTotal})` }]
                          : []),
                        { id: 'dual', label: `2 Numbers (${summary.dualNumberCount})` },
                        ...(summary.invalidCount > 0
                          ? [{ id: 'invalid', label: `Invalid (${summary.invalidCount})` }]
                          : [])
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPreviewFilter(tab.id)}
                          className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                            previewFilter === tab.id
                              ? 'bg-[#3B82F6] text-white'
                              : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {summary.duplicateTotal > 0 && (
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      {summary.sameNameDupCount > 0 && (
                        <label
                          className="inline-flex items-center gap-1.5 text-[#60A5FA] cursor-pointer select-none font-medium"
                          title="Keeps existing customer name, area, bills & dues unchanged and adds missing phone numbers"
                        >
                          <input
                            type="checkbox"
                            checked={autoMergeSameName}
                            onChange={(e) => setAutoMergeSameName(e.target.checked)}
                            className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer"
                          />
                          <span>Auto-merge same-name ({summary.sameNameDupCount})</span>
                        </label>
                      )}
                      {summary.samePhoneDupCount > 0 && (
                        <label
                          className="inline-flex items-center gap-1.5 text-amber-300 cursor-pointer select-none font-medium"
                          title="Merge contacts sharing the same phone into their existing profile without losing bills"
                        >
                          <input
                            type="checkbox"
                            checked={mergeSamePhone}
                            onChange={(e) => setMergeSamePhone(e.target.checked)}
                            className="rounded border-[#2A354D] text-amber-400 focus:ring-amber-400 bg-[#1A2234] cursor-pointer"
                          />
                          <span>Auto-merge same-phone ({summary.samePhoneDupCount})</span>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Editable Pre-Submit Preview Table */}
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl overflow-hidden flex-1 min-h-[250px] flex flex-col">
                <div className="overflow-x-auto overflow-y-auto custom-scrollbar flex-1 max-h-[400px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#141B2A] border-b border-[#1F2A3F] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            disabled={toggleableVisibleKeys.length === 0}
                            onChange={toggleSelectAllVisible}
                            className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer disabled:opacity-40"
                            title="Select / Deselect all visible rows"
                          />
                        </th>
                        <th className="py-2.5 px-3 min-w-[180px]">Clean Name</th>
                        <th className="py-2.5 px-3 w-40">Phone Number 1</th>
                        <th className="py-2.5 px-3 w-40">Phone Number 2</th>
                        <th className="py-2.5 px-3 text-right w-56">Duplicate / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1F2A3F]">
                      {visibleRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-[#64748B]">
                            <Users className="w-6 h-6 mx-auto mb-1.5 opacity-60" />
                            No matching contacts in CSV preview
                          </td>
                        </tr>
                      ) : (
                        (() => {
                          const renderedMergeTargets = new Set();
                          return visibleRows.map((row) => {
                            const canToggle = row.matchType !== 'invalid';
                            const isChecked = canToggle && !excludedKeys.has(row.rowKey);
                            const canShowMergePreview =
                              isChecked &&
                              (row.action === 'auto-merge' || row.action === 'merge-phone') &&
                              row.mergePlan &&
                              !renderedMergeTargets.has(row.mergeTargetKey);
                            if (canShowMergePreview) {
                              renderedMergeTargets.add(row.mergeTargetKey);
                            }
                            const isDbMergeRow = canShowMergePreview;

                          return (
                            <Fragment key={row.rowKey}>
                              <tr
                                className={`hover:bg-[#1A2234]/40 ${
                                  !canToggle || (isChecked && row.action === 'skip') ? 'opacity-60' : ''
                                }`}
                              >
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="checkbox"
                                    disabled={!canToggle}
                                    checked={isChecked}
                                    onChange={() => toggleRowIncluded(row.rowKey)}
                                    className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer disabled:cursor-not-allowed"
                                  />
                                </td>
                                <td className="py-1.5 px-3">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={row.name}
                                      onChange={(e) => updateRowField(row.idx, 'name', e.target.value)}
                                      className="w-full bg-[#1A2234]/60 hover:bg-[#1A2234] focus:bg-[#1A2234] border border-transparent focus:border-[#3B82F6] rounded px-2 py-1 text-xs font-medium text-[#F8FAFC] outline-none"
                                    />
                                    {row.nameCleaned && (
                                      <span
                                        title="Symbols, emojis, or special characters cleaned from name"
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shrink-0"
                                      >
                                        <Sparkles className="w-2.5 h-2.5" />
                                        <span>Cleaned</span>
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-1.5 px-3">
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={row.phone}
                                      onChange={(e) => updateRowField(row.idx, 'phone', e.target.value)}
                                      placeholder="947XXXXXXXX"
                                      className="w-full bg-[#1A2234]/60 hover:bg-[#1A2234] focus:bg-[#1A2234] border border-transparent focus:border-[#3B82F6] rounded px-2 pr-6 py-1 text-xs font-mono text-[#CBD5E1] outline-none"
                                    />
                                    {String(row.phone || '').trim() && (
                                      <button
                                        type="button"
                                        onClick={() => updateRowField(row.idx, 'phone', '')}
                                        title="Clear Phone 1"
                                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-rose-400 cursor-pointer"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="py-1.5 px-3">
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={row.phone2}
                                      onChange={(e) => updateRowField(row.idx, 'phone2', e.target.value)}
                                      placeholder="Optional 2nd no"
                                      className="w-full bg-[#1A2234]/60 hover:bg-[#1A2234] focus:bg-[#1A2234] border border-transparent focus:border-[#3B82F6] rounded px-2 pr-6 py-1 text-xs font-mono text-[#94A3B8] placeholder:text-[#475569] outline-none"
                                    />
                                    {String(row.phone2 || '').trim() && (
                                      <button
                                        type="button"
                                        onClick={() => updateRowField(row.idx, 'phone2', '')}
                                        title="Clear Phone 2"
                                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-rose-400 cursor-pointer"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {row.matchType === 'invalid' ? (
                                    <span
                                      title={row.statusNote}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/15 text-rose-300 border border-rose-500/30"
                                    >
                                      <AlertCircle className="w-2.5 h-2.5" />
                                      <span>{row.statusNote || 'Invalid'}</span>
                                    </span>
                                  ) : row.matchType === 'new' ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      <span>New</span>
                                    </span>
                                  ) : (
                                    <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                      <span
                                        title={row.statusNote}
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border max-w-[130px] truncate ${
                                          row.matchType === 'same-name-db' || row.matchType === 'same-name-csv'
                                            ? 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30'
                                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                        }`}
                                      >
                                        <GitMerge className="w-2.5 h-2.5 shrink-0" />
                                        <span className="truncate">
                                          {row.matchType === 'same-name-db'
                                            ? 'Same Name'
                                            : row.matchType === 'same-name-csv'
                                              ? 'CSV Name Dup'
                                              : row.matchType === 'same-phone-db'
                                                ? `Phone: ${row.existingMatch?.name}`
                                                : 'CSV Phone Dup'}
                                        </span>
                                      </span>

                                      <select
                                        value={row.action}
                                        onChange={(e) =>
                                          setActionOverrides((prev) => ({
                                            ...prev,
                                            [row.idx]: e.target.value
                                          }))
                                        }
                                        className="bg-[#1A2234] border border-[#2A354D] rounded px-1.5 py-0.5 text-[10px] font-medium text-[#CBD5E1] outline-none cursor-pointer"
                                      >
                                        {row.matchType === 'same-name-db' && (
                                          <option value="auto-merge">Auto Merge</option>
                                        )}
                                        {row.matchType === 'same-name-csv' && (
                                          <option value="merge-csv">Merge Row</option>
                                        )}
                                        {row.matchType === 'same-phone-db' && (
                                          <option value="merge-phone">Merge Existing</option>
                                        )}
                                        <option value="insert">Import Separate</option>
                                        <option value="skip">Skip</option>
                                      </select>
                                    </div>
                                  )}
                                </td>
                              </tr>

                              {/* Live Pre-Submit Merge Result Preview for Existing Profile */}
                              {isDbMergeRow && (
                                <tr className="bg-[#141B2A]/85">
                                  <td />
                                  <td colSpan={4} className="px-3 pb-3 pt-1">
                                    {(() => {
                                      const plan = row.mergePlan;
                                      const p1Added = Boolean(plan.nextPhone && plan.nextPhone !== plan.existingPhone);
                                      const p2Added = Boolean(plan.nextPhone2 && plan.nextPhone2 !== plan.existingPhone2);
                                      return (
                                        <div className="bg-[#0F1521] border border-[#3B82F6]/35 rounded-lg p-2.5 space-y-2">
                                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <span className="font-semibold uppercase tracking-wider text-[#60A5FA] flex items-center gap-1">
                                                <GitMerge className="w-3 h-3" />
                                                <span>Merge Result Preview</span>
                                              </span>
                                              <span className="font-mono px-1.5 py-0.5 rounded bg-[#22C55E]/10 text-[#4ADE80] border border-[#22C55E]/25">
                                                Records preserved: {plan.billCount} bills • {plan.dueCount} dues
                                              </span>
                                            </div>
                                            <span className="font-mono text-[#94A3B8]">
                                              Old profile &ldquo;{plan.existingName}&rdquo; updated without losing history
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                                            <div>
                                              <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold block mb-0.5">
                                                Result Name
                                              </span>
                                              <input
                                                type="text"
                                                value={plan.rawName}
                                                onChange={(e) =>
                                                  updateTargetMergeField(plan.targetKey, 'nextName', e.target.value)
                                                }
                                                className={`w-full bg-[#1A2234] border rounded px-2 py-1 text-xs font-medium outline-none ${
                                                  !plan.nextName
                                                    ? 'border-rose-500/70 text-rose-300'
                                                    : plan.nameChanged
                                                      ? 'border-[#3B82F6]/60 text-[#60A5FA]'
                                                      : 'border-[#2A354D] text-[#F8FAFC]'
                                                }`}
                                              />
                                            </div>
                                            <div>
                                              <div className="flex items-center justify-between mb-0.5">
                                                <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                                                  Result Phone 1
                                                </span>
                                                {p1Added && (
                                                  <span className="px-1 py-0.2 rounded bg-[#22C55E]/15 text-[#4ADE80] text-[9px] font-mono">
                                                    Added
                                                  </span>
                                                )}
                                              </div>
                                              <div className="relative">
                                                <input
                                                  type="text"
                                                  value={plan.rawP1}
                                                  onChange={(e) =>
                                                    updateTargetMergeField(plan.targetKey, 'nextPhone', e.target.value)
                                                  }
                                                  placeholder="No phone"
                                                  className={`w-full bg-[#1A2234] border rounded px-2 pr-6 py-1 text-xs font-mono outline-none ${
                                                    !plan.p1Check.valid
                                                      ? 'border-rose-500/70 text-rose-300'
                                                      : p1Added
                                                        ? 'border-[#22C55E]/40 text-[#4ADE80]'
                                                        : 'border-[#2A354D] text-[#CBD5E1]'
                                                  }`}
                                                />
                                                {plan.rawP1.trim() && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      updateTargetMergeField(plan.targetKey, 'nextPhone', '')
                                                    }
                                                    title="Clear Result Phone 1"
                                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                                                  >
                                                    <X className="w-3 h-3" />
                                                  </button>
                                                )}
                                              </div>
                                              {!plan.p1Check.valid && (
                                                <p className="text-[10px] text-rose-400 mt-0.5">{plan.p1Check.error}</p>
                                              )}
                                            </div>
                                            <div>
                                              <div className="flex items-center justify-between mb-0.5">
                                                <span className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                                                  Result Phone 2
                                                </span>
                                                {p2Added && (
                                                  <span className="px-1 py-0.2 rounded bg-[#22C55E]/15 text-[#4ADE80] text-[9px] font-mono">
                                                    Added
                                                  </span>
                                                )}
                                              </div>
                                              <div className="relative">
                                                <input
                                                  type="text"
                                                  value={plan.rawP2}
                                                  onChange={(e) =>
                                                    updateTargetMergeField(plan.targetKey, 'nextPhone2', e.target.value)
                                                  }
                                                  placeholder="No phone 2"
                                                  className={`w-full bg-[#1A2234] border rounded px-2 pr-6 py-1 text-xs font-mono outline-none ${
                                                    !plan.p2Check.valid || plan.samePhones
                                                      ? 'border-rose-500/70 text-rose-300'
                                                      : p2Added
                                                        ? 'border-[#22C55E]/40 text-[#4ADE80]'
                                                        : 'border-[#2A354D] text-[#CBD5E1]'
                                                  }`}
                                                />
                                                {plan.rawP2.trim() && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      updateTargetMergeField(plan.targetKey, 'nextPhone2', '')
                                                    }
                                                    title="Clear Result Phone 2"
                                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                                                  >
                                                    <X className="w-3 h-3" />
                                                  </button>
                                                )}
                                              </div>
                                              {(!plan.p2Check.valid || plan.samePhones) && (
                                                <p className="text-[10px] text-rose-400 mt-0.5">
                                                  {plan.samePhones ? 'Cannot match Phone 1' : plan.p2Check.error}
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                          });
                        })()
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#0F1521] border-t border-[#1E293B] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[#94A3B8] font-mono">
            {parseResult
              ? `${actionableRows.filter((r) => r.action === 'insert').length} new • ${dbMergePlansByTarget.size} existing merge${dbMergePlansByTarget.size === 1 ? '' : 's'} ready`
              : 'Select a Google Contacts CSV file to preview'}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={importing}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={importing || actionableRows.length === 0 || hasMergeValidationErrors}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {importing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Applying...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>
                    Save &amp; Import {actionableRows.length > 0 ? actionableRows.length : ''} Contacts
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
