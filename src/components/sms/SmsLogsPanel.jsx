import { useState, useEffect, useCallback } from 'react';
import { Clock, RefreshCw, Search } from 'lucide-react';
import { fetchAllSmsReports } from '../../services/smsService';
import { notify } from '../../utils/toast';

const CARD_CLASS = 'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5';

export default function SmsLogsPanel({ autoLoad = false, limit = 25 }) {
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(Boolean(autoLoad));
  const [logsError, setLogsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const handleLoadLogs = useCallback(async ({ silent = false } = {}) => {
    setLoadingLogs(true);
    setLogsError('');
    try {
      const res = await fetchAllSmsReports();
      const rawData = res?.data?.data || res?.data || [];
      const slice = Array.isArray(rawData) ? rawData.slice(0, limit) : [];
      setLogs(slice);
      if (!silent && (!Array.isArray(rawData) || rawData.length === 0)) {
        notify.success('Connected to Text.lk, no recent SMS logs returned.');
      }
    } catch (err) {
      setLogsError(err.message || 'Could not load SMS logs');
      if (!silent) {
        notify.error(err.message || 'Failed to fetch SMS logs');
      }
    } finally {
      setLoadingLogs(false);
    }
  }, [limit]);

  useEffect(() => {
    if (!autoLoad) return undefined;
    let active = true;
    fetchAllSmsReports()
      .then((res) => {
        if (!active) return;
        const rawData = res?.data?.data || res?.data || [];
        setLogs(Array.isArray(rawData) ? rawData.slice(0, limit) : []);
        setLogsError('');
      })
      .catch((err) => {
        if (!active) return;
        setLogsError(err.message || 'Could not load SMS logs');
      })
      .finally(() => {
        if (active) setLoadingLogs(false);
      });
    return () => {
      active = false;
    };
  }, [autoLoad, limit]);

  const filteredLogs = searchQuery.trim()
    ? logs.filter((row) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          String(row.uid || row.id || '').toLowerCase().includes(q) ||
          String(row.to || row.recipient || '').toLowerCase().includes(q) ||
          String(row.from || row.sender_id || '').toLowerCase().includes(q) ||
          String(row.message || '').toLowerCase().includes(q) ||
          String(row.status || '').toLowerCase().includes(q)
        );
      })
    : logs;

  return (
    <div className={CARD_CLASS}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E293B] pb-3.5 mb-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#60A5FA]" />
            Recent Text.lk SMS Logs
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Fetch and inspect outbound SMS delivery reports directly from Text.lk.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {logs.length > 0 && (
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search logs..."
                className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => handleLoadLogs({ silent: false })}
            disabled={loadingLogs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#60A5FA] ${loadingLogs ? 'animate-spin' : ''}`} />
            <span>{loadingLogs ? 'Loading...' : 'Fetch SMS Logs'}</span>
          </button>
        </div>
      </div>

      {logsError && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {logsError}
        </div>
      )}

      {!logsError && filteredLogs.length === 0 ? (
        <div className="text-xs text-[#64748B] py-8 text-center">
          {loadingLogs
            ? 'Fetching recent SMS reports from Text.lk...'
            : logs.length > 0
              ? 'No SMS logs match your search filter.'
              : 'Click "Fetch SMS Logs" to inspect outbound message statuses from Text.lk.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1F2A3F] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-2 pr-3">UID</th>
                <th className="py-2 px-3">Recipient</th>
                <th className="py-2 px-3">Sender</th>
                <th className="py-2 px-3">Message</th>
                <th className="py-2 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A3F]">
              {filteredLogs.map((row, idx) => (
                <tr key={row.uid || row.id || idx} className="hover:bg-[#1A2234]/40">
                  <td className="py-2.5 pr-3 font-mono text-[#60A5FA] whitespace-nowrap">{row.uid || row.id || '-'}</td>
                  <td className="py-2.5 px-3 font-mono text-[#F8FAFC] whitespace-nowrap">{row.to || row.recipient || '-'}</td>
                  <td className="py-2.5 px-3 font-mono text-[#94A3B8] whitespace-nowrap">{row.from || row.sender_id || '-'}</td>
                  <td className="py-2.5 px-3 text-[#CBD5E1] max-w-md truncate" title={row.message || ''}>
                    {row.message || '-'}
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                      {row.status || 'Sent'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
