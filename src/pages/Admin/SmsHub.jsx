import { useState, useEffect } from 'react';
import { Send, FileText, Clock, Settings as SettingsIcon, CheckCircle2, AlertCircle } from 'lucide-react';
import { settingsService } from '../../services/supabaseService';
import { getSmsConfig, saveSmsConfigLocal, syncSmsConfigFromDb, isSmsConfigured } from '../../services/smsService';
import { notify } from '../../utils/toast';
import SmsBulkTab from './SmsBulkTab';
import SmsTemplatesPanel from '../../components/sms/SmsTemplatesPanel';
import SmsLogsPanel from '../../components/sms/SmsLogsPanel';

export default function SmsHub({
  customersList = [],
  salesHistory = [],
  setActiveTab
}) {
  const [activeSubTab, setActiveSubTab] = useState(() => {
    try {
      const pending = sessionStorage.getItem('desh_pending_sms_tab');
      if (pending === 'bulk' || pending === 'templates' || pending === 'logs') {
        sessionStorage.removeItem('desh_pending_sms_tab');
        return pending;
      }
    } catch {
      // Ignore storage errors
    }
    return 'bulk';
  });

  const [smsConfig, setSmsConfig] = useState(() => getSmsConfig());
  const [savingSmsConfig, setSavingSmsConfig] = useState(false);

  useEffect(() => {
    let active = true;
    syncSmsConfigFromDb(settingsService).then((cfg) => {
      if (active && cfg) setSmsConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleNavigate = (e) => {
      const nextTab = e?.detail?.tab;
      if (nextTab === 'bulk' || nextTab === 'templates' || nextTab === 'logs') {
        try {
          sessionStorage.removeItem('desh_pending_sms_tab');
        } catch {
          // Ignore storage errors
        }
        setActiveSubTab(nextTab);
      }
    };
    window.addEventListener('sms-navigate', handleNavigate);
    return () => window.removeEventListener('sms-navigate', handleNavigate);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('sms-view-sync', { detail: { tab: activeSubTab } }));
  }, [activeSubTab]);

  const handleSaveSmsConfig = async () => {
    setSavingSmsConfig(true);
    try {
      const savedLocal = saveSmsConfigLocal(smsConfig);
      setSmsConfig(savedLocal);
      await settingsService.saveSetting('sms_config', savedLocal);
      notify.success('SMS templates saved & synced to cloud!');
    } catch (err) {
      console.error('Error saving SMS templates:', err);
      notify.error('Saved locally, but failed to sync to cloud.');
    } finally {
      setSavingSmsConfig(false);
    }
  };

  const configured = isSmsConfigured(smsConfig);

  const subTabs = [
    { id: 'bulk', label: 'Bulk SMS', icon: Send },
    { id: 'templates', label: 'SMS Templates', icon: FileText },
    { id: 'logs', label: 'Recent SMS Logs', icon: Clock }
  ];

  return (
    <div className="w-full h-full bg-[#0B0F17] text-[#F8FAFC] flex flex-col gap-4">
      {/* Header + Sub-Tab Navigation */}
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#F8FAFC] tracking-tight">
            SMS Hub &amp; Campaigns
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Send New Year wishes &amp; promo campaigns to saved customer groups, edit SMS templates, and inspect Text.lk logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sub-Tabs */}
          <div className="flex items-center gap-1 bg-[#0F1521] border border-[#1E293B] p-1 rounded-xl">
            {subTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Gateway Status Badge */}
          <button
            type="button"
            onClick={() => setActiveTab && setActiveTab('settings')}
            title="Configure Text.lk API Token & Sender ID in Settings"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer transition-colors ${
              configured
                ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#4ADE80] hover:bg-[#22C55E]/15'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/15'
            }`}
          >
            {configured ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{configured ? `Sender: ${smsConfig.senderId}` : 'Configure Gateway'}</span>
            <SettingsIcon className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>

      {/* Sub-Tab Views */}
      {activeSubTab === 'bulk' && (
        <SmsBulkTab customersList={customersList} salesHistory={salesHistory} />
      )}

      {activeSubTab === 'templates' && (
        <SmsTemplatesPanel
          smsConfig={smsConfig}
          onChangeSmsConfig={setSmsConfig}
          onSaveSmsConfig={handleSaveSmsConfig}
          savingSmsConfig={savingSmsConfig}
          canSave={Boolean(smsConfig?.senderId?.trim())}
        />
      )}

      {activeSubTab === 'logs' && <SmsLogsPanel autoLoad={true} limit={30} />}
    </div>
  );
}
