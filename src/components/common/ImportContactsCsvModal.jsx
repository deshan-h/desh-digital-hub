import { useState, useMemo, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  Search,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { extractGoogleContacts, getPhoneMatchKey } from '../../utils/contactsCsvParser';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [updateMissingPhones, setUpdateMissingPhones] = useState(true);
  const [excludedKeys, setExcludedKeys] = useState(() => new Set());
  const [importing, setImporting] = useState(false);

  const resetPicker = () => {
    setFileName('');
    setParseResult(null);
    setSearchQuery('');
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
      setExcludedKeys(new Set());
    } catch (err) {
      console.error('Error reading CSV:', err);
      notify.error('Failed to read the CSV file.');
    }
  };

  const classifiedRows = useMemo(() => {
    if (!parseResult?.contacts) return [];

    const existingByPhone = new Map();
    const existingByName = new Map();
    (existingCustomers || []).forEach((c) => {
      const pKey = getPhoneMatchKey(c.phone);
      if (pKey) existingByPhone.set(pKey, c);
      const nKey = String(c.name || '').trim().toLowerCase();
      if (nKey) existingByName.set(nKey, c);
    });

    const seenPhoneKeys = new Set();
    const seenNameKeys = new Set();

    return parseResult.contacts.map((contact, idx) => {
      const pKey = contact.phoneValid !== false ? getPhoneMatchKey(contact.phone) : '';
      const nKey = contact.name.trim().toLowerCase();
      const rowKey = `${idx}-${pKey || nKey}`;

      let status = 'new';
      let existingMatch = null;

      if (contact.phoneValid === false) {
        status = 'invalid-phone';
      } else if (pKey && seenPhoneKeys.has(pKey)) {
        status = 'duplicate';
      } else if (nKey && seenNameKeys.has(nKey)) {
        status = 'duplicate';
      } else if (pKey && existingByPhone.has(pKey)) {
        status = 'duplicate';
        existingMatch = existingByPhone.get(pKey);
      } else if (nKey && existingByName.has(nKey)) {
        existingMatch = existingByName.get(nKey);
        status = !existingMatch.phone ? 'update-phone' : 'duplicate';
      }

      if (contact.phoneValid !== false && pKey) seenPhoneKeys.add(pKey);
      if (contact.phoneValid !== false && nKey) seenNameKeys.add(nKey);

      return {
        ...contact,
        rowKey,
        status,
        existingId: existingMatch?.id || null
      };
    });
  }, [parseResult, existingCustomers]);

  const summary = useMemo(() => {
    let newCount = 0;
    let updateCount = 0;
    let duplicateCount = 0;
    let invalidPhoneCount = 0;
    classifiedRows.forEach((r) => {
      if (r.status === 'new') newCount += 1;
      else if (r.status === 'update-phone') updateCount += 1;
      else if (r.status === 'invalid-phone') invalidPhoneCount += 1;
      else duplicateCount += 1;
    });
    return {
      totalParsed: classifiedRows.length,
      newCount,
      updateCount,
      duplicateCount,
      invalidPhoneCount,
      skippedNoPhone: parseResult?.skippedCount || 0
    };
  }, [classifiedRows, parseResult]);

  const actionableRows = useMemo(
    () =>
      classifiedRows.filter((r) => {
        if (excludedKeys.has(r.rowKey)) return false;
        if (r.status === 'new') return true;
        if (r.status === 'update-phone' && updateMissingPhones) return true;
        return false;
      }),
    [classifiedRows, excludedKeys, updateMissingPhones]
  );

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return classifiedRows;
    return classifiedRows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.area && r.area.toLowerCase().includes(q))
    );
  }, [classifiedRows, searchQuery]);

  const toggleRowIncluded = (rowKey) => {
    setExcludedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  const handleImport = async () => {
    const toInsert = actionableRows.filter((r) => r.status === 'new');
    const toUpdate = actionableRows.filter((r) => r.status === 'update-phone' && r.existingId);

    if (toInsert.length === 0 && toUpdate.length === 0) {
      notify.error('No new contacts selected for import.');
      return;
    }

    setImporting(true);
    try {
      let insertedCount = 0;
      let updatedCount = 0;

      if (toInsert.length > 0) {
        const created = await customerService.bulkCreateCustomers(toInsert);
        insertedCount = created.length;
      }

      if (toUpdate.length > 0) {
        for (const item of toUpdate) {
          await customerService.updateCustomer(item.existingId, { phone: item.phone });
          updatedCount += 1;
        }
      }

      const parts = [];
      if (insertedCount > 0) parts.push(`${insertedCount} new contacts imported`);
      if (updatedCount > 0) parts.push(`${updatedCount} phone numbers updated`);
      notify.success(parts.join(' and ') || 'Import complete!');

      if (onImported) await onImported();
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
        className="w-full max-w-3xl max-h-[90vh] bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] shadow-2xl flex flex-col overflow-hidden text-[#F8FAFC]"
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
                Upload a CSV exported from Google Contacts to add Name &amp; Phone Number directly to Customer Directory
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
        <div className="p-5 flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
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
              <p className="text-xs text-[#94A3B8] mt-1.5 max-w-md mx-auto leading-relaxed">
                Supports <span className="font-mono text-[#CBD5E1]">contacts.google.com → Export → Google CSV</span>{' '}
                or any CSV containing Name and Phone columns. Multi-number cells and Sri Lankan formats (+94 / 07x) are cleaned automatically.
              </p>
            </div>
          ) : (
            <>
              {/* File Summary Bar */}
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                    New: {summary.newCount}
                  </span>
                  {summary.updateCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                      Update Phone: {summary.updateCount}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-[#1A2234] text-[#94A3B8] border border-[#2A354D]">
                    Duplicates: {summary.duplicateCount}
                  </span>
                  {summary.invalidPhoneCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                      Invalid Format: {summary.invalidPhoneCount}
                    </span>
                  )}
                  {summary.skippedNoPhone > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      No Phone: {summary.skippedNoPhone}
                    </span>
                  )}
                </div>
              </div>

              {/* Filter & Duplicate Options */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter parsed contacts..."
                    className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none"
                  />
                </div>

                {summary.updateCount > 0 && (
                  <label className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={updateMissingPhones}
                      onChange={(e) => setUpdateMissingPhones(e.target.checked)}
                      className="rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer"
                    />
                    <span>Update missing phones on existing customers ({summary.updateCount})</span>
                  </label>
                )}
              </div>

              {/* Preview Table */}
              <div className="bg-[#0F1521] border border-[#1E293B] rounded-xl overflow-hidden flex-1 min-h-[220px] flex flex-col">
                <div className="overflow-y-auto custom-scrollbar flex-1 max-h-[340px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-[#141B2A] border-b border-[#1F2A3F] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center">Use</th>
                        <th className="py-2.5 px-3">Name</th>
                        <th className="py-2.5 px-3">Phone Number</th>
                        <th className="py-2.5 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1F2A3F]">
                      {visibleRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-[#64748B]">
                            <Users className="w-6 h-6 mx-auto mb-1.5 opacity-60" />
                            No matching contacts in CSV preview
                          </td>
                        </tr>
                      ) : (
                        visibleRows.map((row) => {
                          const canToggle =
                            row.status === 'new' ||
                            (row.status === 'update-phone' && updateMissingPhones);
                          const isChecked = canToggle && !excludedKeys.has(row.rowKey);

                          return (
                            <tr
                              key={row.rowKey}
                              className={`hover:bg-[#1A2234]/40 ${!canToggle ? 'opacity-55' : ''}`}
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
                              <td className="py-2 px-3 font-medium text-[#F8FAFC]">{row.name}</td>
                              <td className="py-2 px-3 font-mono text-[#CBD5E1]">{row.phone}</td>
                              <td className="py-2 px-3 text-right">
                                {row.status === 'new' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    New
                                  </span>
                                ) : row.status === 'update-phone' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                                    Update Phone
                                  </span>
                                ) : row.status === 'invalid-phone' ? (
                                  <span
                                    title={row.phoneError || 'Invalid Text.lk phone number format'}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/15 text-rose-300 border border-rose-500/30"
                                  >
                                    <AlertCircle className="w-2.5 h-2.5" />
                                    Invalid Format
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#1A2234] text-[#94A3B8] border border-[#2A354D]">
                                    <AlertCircle className="w-2.5 h-2.5" />
                                    Duplicate
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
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
              ? `${actionableRows.length} contact${actionableRows.length === 1 ? '' : 's'} ready to save`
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
              disabled={importing || actionableRows.length === 0}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {importing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>
                    Import {actionableRows.length > 0 ? actionableRows.length : ''} Contacts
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
