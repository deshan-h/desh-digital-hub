import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { visitTracker, getLocalDateString } from '../services/visitTracker';
import { repairService } from '../services/supabaseService';
import { parseTimestamp } from '../utils/helpers';
import { notify } from '../utils/toast';

const ALERTS_STORAGE_PREFIX = 'desh_smart_alerts_v1_';

const readDailyAlerts = (dateKey) => {
  try {
    const raw = localStorage.getItem(`${ALERTS_STORAGE_PREFIX}${dateKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeDailyAlerts = (dateKey, alerts) => {
  try {
    localStorage.setItem(`${ALERTS_STORAGE_PREFIX}${dateKey}`, JSON.stringify(alerts.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
};

/**
 * Automates daily morning digests (overdue dues + WhatsApp reminders, yesterday's site visits,
 * yesterday's new customers), live sales milestone (> Rs. 1,000), and nightly 10:00 PM summary alerts.
 */
export function useSmartNotifications({
  user,
  salesHistory = [],
  todaySalesSum = 0,
  todaySalesList = [],
  customersList = [],
  customerDuesList = [],
  setActiveTab
}) {
  const todayKey = getLocalDateString(new Date());
  const [mountNow] = useState(() => Date.now());
  const [smartAlerts, setSmartAlerts] = useState(() => readDailyAlerts(todayKey));
  const [duesReadToday, setDuesReadToday] = useState(() => {
    try {
      return localStorage.getItem(`desh_dues_read_${todayKey}`) === '1';
    } catch {
      return false;
    }
  });
  const closingSummaryLockRef = useRef(false);

  const pushAlert = useCallback(
    (alertItem, toastOptions = null) => {
      const key = getLocalDateString(new Date());
      setSmartAlerts((prev) => {
        if (prev.some((a) => a.id === alertItem.id)) return prev;
        const next = [
          {
            ...alertItem,
            read: false,
            createdAt: new Date().toISOString()
          },
          ...prev
        ];
        writeDailyAlerts(key, next);
        return next;
      });

      if (toastOptions) {
        notify.rich({ id: alertItem.id, ...toastOptions });
      }
    },
    []
  );

  const dismissAlert = useCallback((alertId) => {
    const key = getLocalDateString(new Date());
    setSmartAlerts((prev) => {
      const next = prev.filter((a) => a.id !== alertId);
      writeDailyAlerts(key, next);
      return next;
    });
  }, []);

  const markAllAlertsRead = useCallback(() => {
    const key = getLocalDateString(new Date());
    setSmartAlerts((prev) => {
      const next = prev.map((a) => ({ ...a, read: true }));
      writeDailyAlerts(key, next);
      return next;
    });
    setDuesReadToday(true);
    try {
      localStorage.setItem(`desh_dues_read_${key}`, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Compute live overdue customer balances with days overdue & phone lookup
  const overdueDebtors = useMemo(() => {
    const balances = {};
    const phoneLookup = {};

    (customersList || []).forEach((c) => {
      if (c?.name && c?.phone) {
        phoneLookup[String(c.name).trim().toLowerCase()] = c.phone;
      }
    });

    (customerDuesList || []).forEach((due) => {
      const rawName = (due?.name || 'Unknown').trim();
      const key = rawName.toLowerCase();
      if (!balances[key]) {
        balances[key] = {
          id: `due-${key}`,
          name: rawName,
          amount: 0,
          oldestPending: null,
          phone: due?.phone || phoneLookup[key] || ''
        };
      }
      if (!balances[key].phone && due?.phone) {
        balances[key].phone = due.phone;
      }
      const amt = Number(due?.amount || 0);
      if (due?.type === 'Payment') {
        balances[key].amount -= amt;
      } else if (due?.status === 'Pending') {
        balances[key].amount += amt;
        const dDate = parseTimestamp(due.timestamp || due.date);
        if (
          dDate &&
          !Number.isNaN(dDate.getTime()) &&
          (!balances[key].oldestPending || dDate < balances[key].oldestPending)
        ) {
          balances[key].oldestPending = dDate;
        }
      }
    });

    return Object.values(balances)
      .filter((c) => c.amount > 0.01)
      .map((c) => {
        const diffDays = c.oldestPending
          ? Math.max(0, Math.floor((mountNow - c.oldestPending.getTime()) / 86400000))
          : 0;
        return {
          ...c,
          amount: Math.round(c.amount * 100) / 100,
          daysOverdue: diffDays
        };
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue || b.amount - a.amount);
  }, [customerDuesList, customersList, mountNow]);

  const sendDueWhatsAppReminder = useCallback(
    (debtor) => {
      if (!debtor) return;
      const rawPhone = String(debtor.phone || '').replace(/\D/g, '');
      if (!rawPhone) {
        notify.error(`No phone number saved for ${debtor.name}. Opening Customers directory.`);
        if (setActiveTab) setActiveTab('customers');
        return;
      }
      const formattedNum = rawPhone.startsWith('0') ? `94${rawPhone.substring(1)}` : rawPhone;
      const dayLabel = debtor.daysOverdue === 1 ? 'day' : 'days';
      const msg = `Hello ${debtor.name}, this is a friendly reminder from DESH Digital Hub regarding your pending balance of Rs. ${Number(debtor.amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}${
        debtor.daysOverdue > 0 ? ` (${debtor.daysOverdue} ${dayLabel} overdue)` : ''
      }. Thank you!`;
      window.open(`https://wa.me/${formattedNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    },
    [setActiveTab]
  );

  // 1. Daily First Login Alert: Yesterday's Public Site Visits
  useEffect(() => {
    if (!user) return;
    const key = getLocalDateString(new Date());
    const flagKey = `desh_notif_morning_visits_${key}`;
    if (localStorage.getItem(flagKey)) return;

    let active = true;
    visitTracker
      .getDailyVisits(7)
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yKey = getLocalDateString(yesterday);
        const yEntry = list.find((d) => d.date === yKey);
        const yVisits = yEntry ? Number(yEntry.visits || 0) : 0;

        localStorage.setItem(flagKey, '1');
        pushAlert(
          {
            id: `morning-visits-${key}`,
            type: 'visits',
            title: "Yesterday's Public Site Visits",
            message: `${yVisits} ${yVisits === 1 ? 'visitor' : 'visitors'} browsed DESH Digital Hub yesterday (${yEntry?.displayDate || yKey}).`,
            tone: 'cyan',
            actionTab: 'dashboard'
          },
          {
            title: "Yesterday's Public Site Traffic",
            message: `${yVisits} ${yVisits === 1 ? 'visitor' : 'visitors'} visited your public site yesterday.`,
            tone: 'cyan',
            actionLabel: 'View Dashboard',
            onAction: () => setActiveTab && setActiveTab('dashboard')
          }
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user, pushAlert, setActiveTab]);

  // 2. Daily First Login Alert: Yesterday's New Customers Onboarded
  useEffect(() => {
    if (!user) return;
    const key = getLocalDateString(new Date());
    const flagKey = `desh_notif_morning_custs_${key}`;
    if (localStorage.getItem(flagKey)) return;
    if (customersList.length === 0 && salesHistory.length === 0) return;

    const timer = setTimeout(() => {
      if (localStorage.getItem(flagKey)) return;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yDateStr = yesterday.toDateString();

      const seenNames = new Set();
      const yesterdayNames = [];

      const isIgnoredName = (raw) => {
        const lower = String(raw || '').toLowerCase().trim();
        return !lower || lower.includes('no name') || lower === 'walk-in customer' || lower.startsWith('customer ');
      };

      (customersList || []).forEach((c) => {
        if (!c?.name || isIgnoredName(c.name)) return;
        const createdRaw = c.createdAt || c.timestamp || c.created_at;
        if (!createdRaw) return;
        const d = parseTimestamp(createdRaw);
        if (d && !Number.isNaN(d.getTime()) && d.toDateString() === yDateStr) {
          const norm = c.name.trim().toLowerCase();
          if (!seenNames.has(norm)) {
            seenNames.add(norm);
            yesterdayNames.push(c.name.trim());
          }
        }
      });

      // Fallback from sales first-seen timestamps yesterday if not already in customersList
      const earliestByName = {};
      (salesHistory || []).forEach((s) => {
        if (!s?.customerName || !s?.timestamp || isIgnoredName(s.customerName)) return;
        const d = parseTimestamp(s.timestamp);
        const norm = s.customerName.trim().toLowerCase();
        if (!earliestByName[norm] || d < earliestByName[norm].date) {
          earliestByName[norm] = { date: d, display: s.customerName.trim() };
        }
      });
      Object.entries(earliestByName).forEach(([norm, info]) => {
        if (!seenNames.has(norm) && info.date.toDateString() === yDateStr) {
          seenNames.add(norm);
          yesterdayNames.push(info.display);
        }
      });

      localStorage.setItem(flagKey, '1');
      const count = yesterdayNames.length;
      const previewList = yesterdayNames.slice(0, 3).join(', ');
      const suffix = count > 3 ? ` +${count - 3} more` : '';

      pushAlert(
        {
          id: `morning-customers-${key}`,
          type: 'customers',
          title: "Yesterday's New Customers",
          message:
            count > 0
              ? `${count} new ${count === 1 ? 'customer' : 'customers'} onboarded yesterday (${previewList}${suffix}).`
              : 'No new customers onboarded yesterday.',
          tone: 'pink',
          actionTab: 'customers'
        },
        {
          title: 'Daily Customer Onboarding',
          message:
            count > 0
              ? `${count} new ${count === 1 ? 'customer' : 'customers'} joined yesterday: ${previewList}${suffix}`
              : '0 new customer signups yesterday.',
          tone: 'pink',
          actionLabel: 'View Customers',
          onAction: () => setActiveTab && setActiveTab('customers')
        }
      );
    }, 1500);

    return () => clearTimeout(timer);
  }, [user, customersList, salesHistory, pushAlert, setActiveTab]);

  // 3. Daily First Login Alert: Overdue Customer Dues Summary + Quick Reminder Link
  useEffect(() => {
    if (!user) return;
    const key = getLocalDateString(new Date());
    const flagKey = `desh_notif_morning_dues_${key}`;
    if (localStorage.getItem(flagKey)) return;
    if (overdueDebtors.length === 0) return;

    const timer = setTimeout(() => {
      if (localStorage.getItem(flagKey)) return;
      localStorage.setItem(flagKey, '1');
      const top = overdueDebtors[0];
      const totalAmt = overdueDebtors.reduce((sum, d) => sum + d.amount, 0);

      pushAlert(
        {
          id: `morning-dues-${key}`,
          type: 'dues',
          title: `${overdueDebtors.length} Customer Dues Overdue`,
          message: `Top: ${top.name} owes Rs. ${top.amount.toLocaleString()} (${top.daysOverdue}d overdue). Total pending: Rs. ${totalAmt.toLocaleString()}.`,
          tone: 'amber',
          actionTab: 'customers'
        },
        {
          title: `Overdue Dues Alert (${overdueDebtors.length})`,
          message: `${top.name}: Rs. ${top.amount.toLocaleString()} (${top.daysOverdue}d overdue). Open bell icon to send WhatsApp reminders.`,
          tone: 'amber',
          duration: 9000,
          actionLabel: 'Send WhatsApp Reminder',
          onAction: () => sendDueWhatsAppReminder(top)
        }
      );
    }, 1800);

    return () => clearTimeout(timer);
  }, [user, overdueDebtors, pushAlert, sendDueWhatsAppReminder]);

  // 4. Live Alert: Today's Sales Exceeds Rs. 1,000
  useEffect(() => {
    if (!user || todaySalesSum <= 1000) return;
    const key = getLocalDateString(new Date());
    const flagKey = `desh_notif_sales_1k_${key}`;
    if (localStorage.getItem(flagKey)) return;

    const timer = setTimeout(() => {
      if (localStorage.getItem(flagKey)) return;
      localStorage.setItem(flagKey, '1');
      pushAlert(
        {
          id: `sales-1k-${key}`,
          type: 'milestone',
          title: 'Daily Sales Milestone Reached!',
          message: `Today's sales exceeded Rs. 1,000 — currently Rs. ${Number(todaySalesSum).toLocaleString('en-US', { maximumFractionDigits: 0 })} across ${todaySalesList.length} ${todaySalesList.length === 1 ? 'bill' : 'bills'}.`,
          tone: 'milestone',
          actionTab: 'history'
        },
        {
          title: 'Rs. 1,000+ Daily Sales Reached!',
          message: `Today's total reached Rs. ${Number(todaySalesSum).toLocaleString('en-US', { maximumFractionDigits: 0 })} (${todaySalesList.length} bills).`,
          tone: 'milestone',
          duration: 8000,
          actionLabel: 'View Sales',
          onAction: () => setActiveTab && setActiveTab('history')
        }
      );
    }, 50);

    return () => clearTimeout(timer);
  }, [user, todaySalesSum, todaySalesList.length, pushAlert, setActiveTab]);

  // 5. Nightly 10:00 PM Daily Summary (Today's Sales & PC Repairs)
  useEffect(() => {
    if (!user) return;

    const checkNightlySummary = async () => {
      const now = new Date();
      if (now.getHours() < 22) return;

      const key = getLocalDateString(now);
      const flagKey = `desh_notif_10pm_${key}`;
      if (localStorage.getItem(flagKey) || closingSummaryLockRef.current) return;

      closingSummaryLockRef.current = true;
      try {
        const repairs = await repairService.getRepairs().catch(() => []);
        const todayStr = now.toDateString();
        const todayRepairsCount = (repairs || []).filter((r) => {
          const d = r.createdAt || r.timestamp ? parseTimestamp(r.createdAt || r.timestamp) : null;
          return d && d.toDateString() === todayStr;
        }).length;
        const activeRepairsCount = (repairs || []).filter((r) => r.status !== 'Paid').length;

        localStorage.setItem(flagKey, '1');
        pushAlert(
          {
            id: `nightly-summary-${key}`,
            type: 'nightly',
            title: '10:00 PM Daily Closing Summary',
            message: `Today's Sales: Rs. ${Number(todaySalesSum).toLocaleString('en-US', { maximumFractionDigits: 0 })} (${todaySalesList.length} bills) • PC Repairs: ${todayRepairsCount} added today (${activeRepairsCount} active).`,
            tone: 'purple',
            actionTab: 'dashboard'
          },
          {
            title: '10:00 PM Daily Closing Report',
            message: `Sales: Rs. ${Number(todaySalesSum).toLocaleString('en-US', { maximumFractionDigits: 0 })} (${todaySalesList.length} bills) | Repairs: ${todayRepairsCount} today (${activeRepairsCount} open).`,
            tone: 'purple',
            duration: 10000,
            actionLabel: 'Open Dashboard',
            onAction: () => setActiveTab && setActiveTab('dashboard')
          }
        );
      } finally {
        closingSummaryLockRef.current = false;
      }
    };

    checkNightlySummary();
    const runIfVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        checkNightlySummary();
      }
    };
    const interval = setInterval(runIfVisible, 30000);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', runIfVisible);
    }
    return () => {
      clearInterval(interval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', runIfVisible);
      }
    };
  }, [user, todaySalesSum, todaySalesList.length, pushAlert, setActiveTab]);

  return {
    smartAlerts,
    overdueDebtors,
    duesUnreadCount: duesReadToday ? 0 : overdueDebtors.length,
    dismissAlert,
    markAllAlertsRead,
    sendDueWhatsAppReminder
  };
}
