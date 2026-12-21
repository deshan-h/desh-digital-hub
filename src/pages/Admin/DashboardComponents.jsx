import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Globe, Users, UserPlus, ArrowRight, Sparkles, Calendar } from 'lucide-react';

/**
 * Custom dark tooltip for multi-series category bar charts
 */
export const BarCustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#14192E] border border-[#283256] p-3 rounded-xl shadow-2xl">
        <p className="text-[#F8FAFC] font-semibold mb-2 border-b border-[#1E2642] pb-1.5 text-xs">{label}</p>
        <div className="space-y-1">
          {payload.map((entry, index) => {
            if (!entry.value) return null;
            return (
              <div key={index} className="flex justify-between items-center gap-6 text-xs">
                <span style={{ color: entry.color }} className="font-semibold">{entry.name}</span>
                <span className="text-[#F8FAFC] font-mono font-semibold">Rs {entry.value.toFixed(0)}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

/**
 * Custom dark tooltip for sales, bills and income charts
 */
export const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const isDate = payload[0].payload.fullDate;
    const dataObj = payload[0].payload;
    return (
      <div className="bg-[#14192E] border border-[#283256] p-3 rounded-xl shadow-2xl min-w-[155px]">
        <p className="text-[#F8FAFC] text-xs font-semibold mb-2 border-b border-[#1E2642] pb-1.5 flex items-center justify-between">
          <span>{isDate || label}</span>
          {dataObj.billCount !== undefined && (
            <span className="text-[10px] text-[#38BDF8] font-mono font-semibold">
              {dataObj.billCount} {dataObj.billCount === 1 ? 'Bill' : 'Bills'}
            </span>
          )}
        </p>
        <div className="space-y-1">
          {payload.map((entry, index) => {
            const isCount = entry.name?.includes('Order') || entry.name?.includes('Count') || entry.name?.includes('Bill');
            const numVal = Number(entry.value || 0);
            const displayColor = entry.name === 'Net Profit' && numVal < 0 ? '#fb7185' : entry.color;
            const formattedVal = isCount
              ? entry.value
              : `${numVal < 0 ? '-' : ''}Rs ${Math.abs(numVal).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
            return (
              <div key={index} className="flex justify-between items-center gap-4 text-xs font-mono">
                <span className="text-[#94A3B8] font-medium font-sans">{entry.name}:</span>
                <span className="font-semibold" style={{ color: displayColor }}>
                  {formattedVal}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

/**
 * Compact Dual-Wave Public Site Traffic Widget (Right-Top Hero Bento Slot)
 */
export function PublicVisitsBentoWidget({
  filteredVisitsData = [],
  periodLabel = 'This Month',
  todayVisits = 0,
  totalVisitsInPeriod = 0,
  peakVisitsDay = { displayDate: '-', visits: 0 }
}) {
  return (
    <div className="bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-[#F8FAFC] tracking-tight">
              Public Site Traffic &amp; Pulse
            </h3>
            <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30">
              Traffic
            </span>
          </div>
          <p className="text-[11px] text-[#94A3B8] mt-0.5 font-mono tabular-nums">
            {totalVisitsInPeriod.toLocaleString()} visits &bull; {periodLabel}
          </p>
        </div>

        <span className="text-[10px] font-mono font-medium px-2 py-1 rounded-lg bg-[#1A213C] text-[#38BDF8] border border-[#283256] flex items-center gap-1 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" />
          {periodLabel}
        </span>
      </div>

      {/* Dual-Wave Overlapping Area Chart */}
      <div className="relative flex-1 min-h-[175px] w-full my-1">
        {peakVisitsDay && peakVisitsDay.visits > 0 && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
            <div className="bg-gradient-to-r from-[#22D3EE] to-[#3B82F6] text-white px-2.5 py-1 rounded-md shadow-lg text-center">
              <p className="text-[9px] text-white/85 leading-none font-medium">{peakVisitsDay.displayDate}</p>
              <p className="text-xs font-bold font-mono tabular-nums leading-tight mt-0.5">
                {peakVisitsDay.visits} visits
              </p>
            </div>
          </div>
        )}

        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={filteredVisitsData} margin={{ top: 26, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="visitWaveCyan" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#22D3EE" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="visitWaveViolet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818CF8" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#818CF8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="displayDate" hide />
            <YAxis hide />
            <Tooltip
              cursor={{ stroke: '#38BDF8', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#14192E] border border-[#283256] p-2.5 rounded-xl shadow-2xl font-mono text-xs space-y-1">
                      <p className="text-[#F8FAFC] font-sans font-semibold border-b border-[#1E2642] pb-1">
                        {label} ({d.dayName})
                      </p>
                      <div className="flex justify-between gap-4">
                        <span className="text-[#22D3EE]">Total:</span>
                        <span className="text-[#F8FAFC] font-bold">{d.visits}</span>
                      </div>
                      <div className="flex justify-between gap-4 text-[11px] text-[#94A3B8]">
                        <span>Mobile:</span>
                        <span>{d.mobile}</span>
                      </div>
                      <div className="flex justify-between gap-4 text-[11px] text-[#94A3B8]">
                        <span>Desktop:</span>
                        <span>{d.desktop}</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="visits"
              name="Total Visits"
              stroke="#38BDF8"
              strokeWidth={2}
              fill="url(#visitWaveCyan)"
              activeDot={{ r: 4, fill: '#22D3EE', stroke: '#F8FAFC', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="mobile"
              name="Mobile Visits"
              stroke="#A855F7"
              strokeWidth={1.75}
              fill="url(#visitWaveViolet)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Summary Strip */}
      <div className="w-full mt-2 bg-[#1A213C] border border-[#283256] rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <Globe className="w-3.5 h-3.5 text-[#22D3EE]" />
          <span className="text-[#CBD5E1] font-sans font-medium">Today&apos;s Traffic</span>
          <span className="text-[#22D3EE] font-bold">{todayVisits}</span>
        </div>
        <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
          Period: <strong className="text-[#F8FAFC]">{totalVisitsInPeriod}</strong>
        </span>
      </div>
    </div>
  );
}

/**
 * Public Site Daily Visit Counts Line & Area Chart Widget
 */
export function PublicVisitsWidget({
  filteredVisitsData = [],
  visitsTimeFilter = '14',
  setVisitsTimeFilter,
  todayVisits = 0,
  totalVisitsInPeriod = 0,
  avgVisitsPerDay = 0,
  peakVisitsDay = { displayDate: '-', visits: 0 }
}) {
  return (
    <div className="bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3.5 border-b border-[#1F2A3F] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
              <span>Public Site Daily Visit Counts</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                Live Traffic
              </span>
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              Daily unique sessions, web portal footfall &amp; browsing trends
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex bg-[#0B0F17] p-0.5 rounded-lg border border-[#1F2A3F]">
            {[
              { key: 'month', label: 'This Month' },
              { key: '7', label: '7 Days' },
              { key: '14', label: '14 Days' },
              { key: '30', label: '30 Days' },
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setVisitsTimeFilter(tab.key)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                  visitsTimeFilter === tab.key
                    ? 'bg-[#3B82F6] text-white font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-[#1A2234] px-2.5 py-1 rounded-lg border border-[#2A354D] text-[11px] font-mono">
            <span className="text-[#94A3B8]">Today:</span>
            <span className="font-semibold text-[#60A5FA]">{todayVisits} Visits</span>
          </div>
        </div>
      </div>

      {/* Key Stat Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3 text-xs font-mono">
        <div className="bg-[#0F1521] p-3 rounded-lg border border-[#1E293B]">
          <span className="text-[10px] text-[#64748B] uppercase font-sans font-semibold block">Today&apos;s Traffic</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-base sm:text-lg font-bold text-[#4ADE80]">{todayVisits}</span>
            <span className="text-[10px] text-[#64748B]">sessions</span>
          </div>
        </div>

        <div className="bg-[#0F1521] p-3 rounded-lg border border-[#1E293B]">
          <span className="text-[10px] text-[#64748B] uppercase font-sans font-semibold block">Total in Period</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-base sm:text-lg font-bold text-[#60A5FA]">{totalVisitsInPeriod.toLocaleString()}</span>
            <span className="text-[10px] text-[#64748B]">visits</span>
          </div>
        </div>

        <div className="bg-[#0F1521] p-3 rounded-lg border border-[#1E293B]">
          <span className="text-[10px] text-[#64748B] uppercase font-sans font-semibold block">Daily Average</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-base sm:text-lg font-bold text-[#F8FAFC]">{avgVisitsPerDay}</span>
            <span className="text-[10px] text-[#64748B]">/ day</span>
          </div>
        </div>

        <div className="bg-[#0F1521] p-3 rounded-lg border border-[#1E293B]">
          <span className="text-[10px] text-[#64748B] uppercase font-sans font-semibold block">Peak Day</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-base sm:text-lg font-bold text-amber-300">{peakVisitsDay.visits}</span>
            <span className="text-[10px] text-[#94A3B8]">({peakVisitsDay.displayDate})</span>
          </div>
        </div>
      </div>

      {/* Smooth Area Chart */}
      <div className="h-[240px] sm:h-[260px] w-full mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={filteredVisitsData} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPublicVisits" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0}/>
              </linearGradient>
            </defs>
            <XAxis
              dataKey="displayDate"
              stroke="#64748B"
              fontSize={10}
              tickMargin={8}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              stroke="#64748B"
              fontSize={10}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => `${val}`}
            />
            <Tooltip
              cursor={{ stroke: '#3B82F6', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#141B2A] border border-[#2A354D] p-3 rounded-xl shadow-2xl font-mono text-xs space-y-1">
                      <div className="flex items-center justify-between gap-4 border-b border-[#1F2A3F] pb-1.5 text-[#F8FAFC] font-semibold font-sans">
                        <span>{label} ({d.dayName})</span>
                        {d.isToday && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                            Today
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-6 pt-1">
                        <span className="text-[#60A5FA] font-semibold">Total Visits:</span>
                        <span className="text-[#F8FAFC] font-bold">{d.visits} Visits</span>
                      </div>
                      <div className="flex items-center justify-between gap-6 text-[11px] text-[#94A3B8]">
                        <span>Mobile:</span>
                        <span>{d.mobile} (~68%)</span>
                      </div>
                      <div className="flex items-center justify-between gap-6 text-[11px] text-[#94A3B8]">
                        <span>Desktop:</span>
                        <span>{d.desktop} (~32%)</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="visits"
              name="Public Visits"
              stroke="#3B82F6"
              strokeWidth={2.5}
              fill="url(#colorPublicVisits)"
              dot={{ r: 3, fill: '#3B82F6', stroke: '#141B2A', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#60A5FA', stroke: '#F8FAFC', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Breakdown */}
      <div className="mt-3 pt-2.5 border-t border-[#1F2A3F] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[10px] text-[#94A3B8] font-mono">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5 text-[#CBD5E1]">
            <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
            Mobile: 68%
          </span>
          <span className="flex items-center gap-1.5 text-[#CBD5E1]">
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
            Desktop: 32%
          </span>
          <span className="text-[#64748B] hidden md:inline">
            Direct &amp; Search (86%) &bull; Social &amp; Referrals (14%)
          </span>
        </div>

        <span className="text-[#64748B]">
          Auto-tracked per unique browser session
        </span>
      </div>
    </div>
  );
}

/**
 * Daily New Customers Acquisition Widget (Interactive Bar Chart with Hover Customer Names)
 */
export function DailyNewCustomersWidget({
  dailyCustomersData = [],
  periodLabel = 'This Month',
  todayNewCount = 0,
  totalNewInPeriod = 0,
  avgNewPerDay = 0,
  peakNewDay = { displayDate: '-', count: 0 },
  recentNewCustomers = [],
  setActiveTab
}) {
  return (
    <div className="bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3 border-b border-[#1E2642] pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#38BDF8] shrink-0">
            <UserPlus className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate">
                Daily New Customers
              </h3>
              <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EC4899]/15 text-[#F472B6] border border-[#EC4899]/30">
                Customer CRM
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1A213C] text-[#94A3B8] border border-[#283256] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#38BDF8]" />
                {periodLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] truncate">
              Registrations in {periodLabel.toLowerCase()} (hover bar for names)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#0F1521] px-2.5 py-1 rounded-lg border border-[#1E2642] text-[11px] font-mono tabular-nums shrink-0">
          <span className="font-semibold text-[#22D3EE]">+{todayNewCount}</span>
          <span className="text-[#94A3B8]">Today</span>
        </div>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-4 gap-2 mb-3 text-[10px] font-mono tabular-nums">
        <div className="bg-[#0F1426] p-2 rounded-lg border border-[#1E2642]">
          <span className="text-[9px] text-[#64748B] uppercase font-sans font-semibold block">Today</span>
          <span className="text-sm font-bold text-[#22D3EE]">+{todayNewCount}</span>
        </div>

        <div className="bg-[#0F1426] p-2 rounded-lg border border-[#1E2642]">
          <span className="text-[9px] text-[#64748B] uppercase font-sans font-semibold block">Period</span>
          <span className="text-sm font-bold text-[#38BDF8]">{totalNewInPeriod.toLocaleString()}</span>
        </div>

        <div className="bg-[#0F1426] p-2 rounded-lg border border-[#1E2642]">
          <span className="text-[9px] text-[#64748B] uppercase font-sans font-semibold block">Avg/Day</span>
          <span className="text-sm font-bold text-[#F8FAFC]">{avgNewPerDay}</span>
        </div>

        <div className="bg-[#0F1426] p-2 rounded-lg border border-[#1E2642]">
          <span className="text-[9px] text-[#64748B] uppercase font-sans font-semibold block">Peak</span>
          <span className="text-sm font-bold text-[#C084FC]">{peakNewDay.count}</span>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="h-[155px] w-full flex-1 min-h-[150px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dailyCustomersData} margin={{ top: 8, right: 6, left: -26, bottom: 0 }}>
            <XAxis
              dataKey="displayDate"
              stroke="#64748B"
              fontSize={9}
              tickMargin={6}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              stroke="#64748B"
              fontSize={9}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              tickFormatter={(val) => `${val}`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(26, 33, 60, 0.6)' }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#14192E] border border-[#283256] p-3 rounded-xl shadow-2xl min-w-[220px] max-w-[300px] z-50">
                      <div className="flex items-center justify-between gap-3 border-b border-[#1E2642] pb-2 mb-2">
                        <div>
                          <span className="text-xs font-semibold text-[#F8FAFC] block">{d.fullDate || label}</span>
                          <span className="text-[10px] text-[#94A3B8] font-mono">({d.dayName})</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                          d.count > 0
                            ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30'
                            : 'bg-[#1A213C] text-[#94A3B8] border border-[#283256]'
                        }`}>
                          {d.count} {d.count === 1 ? 'Customer' : 'Customers'}
                        </span>
                      </div>

                      {d.customers && d.customers.length > 0 ? (
                        <div>
                          <p className="text-[10px] text-[#38BDF8] uppercase tracking-wider font-semibold mb-1.5 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            <span>Registered Customer Names:</span>
                          </p>
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                            {d.customers.map((cust, idx) => (
                              <div key={idx} className="flex items-center justify-between gap-2 bg-[#0F1426] p-1.5 rounded-lg border border-[#1E2642] text-xs">
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#F8FAFC] truncate text-[11px] flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                                    <span>{cust.name}</span>
                                  </p>
                                  {cust.area && (
                                    <p className="text-[10px] text-[#94A3B8] truncate mt-0.5 ml-3 font-mono">
                                      {cust.area}
                                    </p>
                                  )}
                                </div>
                                {cust.phone && (
                                  <span className="text-[10px] text-[#38BDF8] font-mono bg-[#38BDF8]/10 px-1.5 py-0.5 rounded border border-[#38BDF8]/25 shrink-0">
                                    {cust.phone}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#64748B] italic py-1">
                          No new customers added on this day
                        </p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar
              dataKey="count"
              name="New Customers"
              radius={[4, 4, 0, 0]}
              maxBarSize={22}
            >
              {dailyCustomersData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isToday ? '#22D3EE' : '#6366F1'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Strip */}
      <div className="mt-2.5 pt-2.5 border-t border-[#1E2642] flex items-center justify-between gap-2 text-[10px]">
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <Sparkles className="w-3 h-3 text-[#38BDF8] shrink-0" />
          {recentNewCustomers.length === 0 ? (
            <span className="text-[#64748B] truncate">No recent signups</span>
          ) : (
            <div className="flex items-center gap-1 truncate">
              {recentNewCustomers.slice(0, 2).map((c, i) => (
                <span key={i} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0F1426] border border-[#1E2642] text-[10px] text-[#CBD5E1] font-medium truncate max-w-[110px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] shrink-0" />
                  <span className="truncate">{c.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {setActiveTab && (
          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className="text-[11px] text-[#38BDF8] hover:text-[#7DD3FC] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <span>Directory</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Best Day of Week Vertical Gradient Bar Chart Widget (Right-Bottom Hero Bento Slot)
 */
export function BestDayOfWeekWidget({
  weekdayData = [],
  periodLabel = 'This Month',
  bestDay = null,
  quietestDay = null,
  totalWindowSales = 0,
  totalWindowBills = 0,
  bestDayMetric = 'sales',
  setBestDayMetric
}) {
  const metricKey = bestDayMetric === 'bills' ? 'bills' : bestDayMetric === 'avg' ? 'avgSales' : 'sales';
  const metricUnit = bestDayMetric === 'bills' ? 'Bills' : 'Rs';

  return (
    <div className="bg-[#14192E] border border-[#1E2642] rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-col gap-2.5 mb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-[#F8FAFC] tracking-tight truncate">
                Sales / Week Day
              </h3>
              <span className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
                Timing
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums mt-0.5 truncate">
              {totalWindowBills.toLocaleString()} bills &bull; Rs {totalWindowSales.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
          </div>

          {bestDay && bestDay.sales > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30 shrink-0">
              Best: {bestDay.day} ({bestDay.share}%)
            </span>
          )}
        </div>

        {/* Metric Toggle + Global Period Label */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex bg-[#0E1324] p-0.5 rounded-lg border border-[#1E2642]">
            {[
              { key: 'sales', label: 'Total' },
              { key: 'avg', label: 'Avg' },
              { key: 'bills', label: 'Bills' }
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setBestDayMetric && setBestDayMetric(m.key)}
                className={`px-2 py-0.5 text-[10px] font-medium rounded-md transition-colors cursor-pointer ${
                  bestDayMetric === m.key
                    ? 'bg-gradient-to-r from-[#22D3EE] to-[#3B82F6] text-white font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0E1324] text-[#94A3B8] border border-[#1E2642]">
            {periodLabel}
          </span>
        </div>
      </div>

      {/* Gradient Vertical Pill Bars on Clean Square Grid */}
      <div className="flex-1 min-h-[210px] w-full mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weekdayData} margin={{ top: 10, right: 4, left: 4, bottom: 2 }}>
            <defs>
              <linearGradient id="weekdayBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2CF6D6" />
                <stop offset="55%" stopColor="#14B8E4" />
                <stop offset="100%" stopColor="#6B5CF6" />
              </linearGradient>
              <linearGradient id="weekdayBarBest" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5FFBF1" />
                <stop offset="55%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1E2642" strokeDasharray="0" vertical={true} horizontal={true} />
            <XAxis
              dataKey="day"
              stroke="#64748B"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: '#1E2642' }}
              tickMargin={8}
            />
            <YAxis hide />
            <Tooltip
              cursor={{ fill: 'rgba(34, 211, 238, 0.06)' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#14192E] border border-[#283256] p-3 rounded-xl shadow-2xl min-w-[170px] font-mono text-xs">
                      <div className="flex items-center justify-between gap-3 border-b border-[#1E2642] pb-1.5 mb-1.5">
                        <span className="font-sans font-semibold text-[#F8FAFC]">{d.fullDay}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#22D3EE]/15 text-[#22D3EE]">
                          Rank #{d.rank}
                        </span>
                      </div>
                      <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between gap-4">
                          <span className="text-[#94A3B8]">Total Sales:</span>
                          <span className="text-[#22D3EE] font-semibold">Rs {d.sales.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#94A3B8]">Avg / Day:</span>
                          <span className="text-[#F8FAFC]">Rs {d.avgSales.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#94A3B8]">Bills:</span>
                          <span className="text-[#C084FC] font-semibold">{d.bills} ({d.share}%)</span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar
              dataKey={metricKey}
              name={metricUnit}
              radius={[4, 4, 2, 2]}
              maxBarSize={16}
            >
              {weekdayData.map((entry, idx) => (
                <Cell
                  key={`cell-weekday-${idx}`}
                  fill={entry.isBest ? 'url(#weekdayBarBest)' : 'url(#weekdayBarGrad)'}
                  fillOpacity={entry.isBest ? 1 : 0.85}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Peak & Low */}
      {quietestDay && bestDay && bestDay.sales > 0 && (
        <div className="mt-2 pt-2.5 border-t border-[#1E2642] flex items-center justify-between text-[10px] font-mono tabular-nums text-[#94A3B8]">
          <span>
            Peak: <strong className="text-[#22D3EE]">{bestDay.fullDay}</strong>
          </span>
          <span>
            Quiet: <strong className="text-[#CBD5E1]">{quietestDay.day}</strong> (Rs {quietestDay.sales.toLocaleString('en-US', { maximumFractionDigits: 0 })})
          </span>
        </div>
      )}
    </div>
  );
}
