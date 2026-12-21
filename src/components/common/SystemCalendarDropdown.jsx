import { useState, useEffect, useRef } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isWithinInterval
} from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/**
 * Reusable in-app dark calendar grid for picking dates or date ranges.
 */
function CalendarGrid({
  viewMonth,
  setViewMonth,
  selectedStart,
  selectedEnd,
  onSelectDate,
  markedDateKeys,
  variant = 'rose'
}) {
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const today = new Date();
  const isObsidian = variant === 'obsidian';

  return (
    <div className="select-none">
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => setViewMonth((prev) => subMonths(prev, 1))}
          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
            isObsidian
              ? 'bg-[#1A2234] hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] border-[#2A354D]'
              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
          }`}
          title="Previous Month"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="text-xs font-bold text-[#F8FAFC] tracking-wide">
          {format(viewMonth, 'MMMM yyyy')}
        </span>
        <button
          type="button"
          onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
            isObsidian
              ? 'bg-[#1A2234] hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] border-[#2A354D]'
              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
          }`}
          title="Next Month"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="text-center text-[10px] font-bold text-slate-500 uppercase py-0.5">
            {wd}
          </div>
        ))}
      </div>

      {/* Day Cells */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const inCurrentMonth = isSameMonth(day, viewMonth);
          const isToday = isSameDay(day, today);
          const isStart = selectedStart && isSameDay(day, selectedStart);
          const isEnd = selectedEnd && isSameDay(day, selectedEnd);
          const isSelected = isStart || isEnd;
          const inRange =
            selectedStart &&
            selectedEnd &&
            isWithinInterval(day, {
              start: selectedStart <= selectedEnd ? selectedStart : selectedEnd,
              end: selectedStart <= selectedEnd ? selectedEnd : selectedStart
            });
          const key = format(day, 'yyyy-MM-dd');
          const hasMarker = markedDateKeys?.has(key);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(day)}
              className={`relative h-8 rounded-lg text-[11px] font-mono font-bold transition-all flex flex-col items-center justify-center cursor-pointer ${
                isSelected
                  ? isObsidian
                    ? 'bg-[#3B82F6] text-white font-semibold'
                    : 'bg-rose-500 text-white shadow-md shadow-rose-500/30 font-black'
                  : inRange
                    ? isObsidian
                      ? 'bg-[#3B82F6]/20 text-[#93C5FD] border border-[#3B82F6]/30'
                      : 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                    : isToday
                      ? isObsidian
                        ? 'bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40'
                        : 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                      : inCurrentMonth
                        ? isObsidian
                          ? 'text-[#E2E8F0] hover:bg-[#1A2234] hover:text-white'
                          : 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                        : 'text-slate-600 hover:bg-slate-900/60'
              }`}
            >
              <span className="leading-none">{format(day, 'd')}</span>
              {hasMarker && (
                <span
                  className={`w-1 h-1 rounded-full mt-0.5 ${
                    isSelected ? 'bg-white' : isObsidian ? 'bg-[#3B82F6]' : 'bg-rose-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Period Filter Dropdown with Quick Presets + Interactive System Calendar (Single Day / Date Range / Full Month)
 */
export function PeriodCalendarDropdown({
  monthFilterType,
  onSelectPreset,
  currentSelectedMonth,
  onSelectMonth,
  selectedDate,
  onSelectSingleDay,
  customRange,
  onSelectRange,
  onPrevMonth,
  onNextMonth,
  triggerLabel,
  markedDateKeys,
  variant = 'rose'
}) {
  const isObsidian = variant === 'obsidian';
  const [isOpen, setIsOpen] = useState(false);
  const [pickMode, setPickMode] = useState('day'); // 'day' | 'range'
  const [viewMonth, setViewMonth] = useState(() => currentSelectedMonth || new Date());
  const [pendingRangeStart, setPendingRangeStart] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleToggle = () => {
    if (!isOpen) {
      setViewMonth(currentSelectedMonth || selectedDate || new Date());
      setPendingRangeStart(null);
    }
    setIsOpen((prev) => !prev);
  };

  const handleDayClick = (day) => {
    if (pickMode === 'day') {
      onSelectSingleDay(day);
      setIsOpen(false);
    } else {
      if (!pendingRangeStart) {
        setPendingRangeStart(day);
      } else {
        const start = pendingRangeStart <= day ? pendingRangeStart : day;
        const end = pendingRangeStart <= day ? day : pendingRangeStart;
        onSelectRange(start, end);
        setPendingRangeStart(null);
        setIsOpen(false);
      }
    }
  };

  const presets = [
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
    { key: 'this-week', label: 'This Week' },
    { key: 'this-month', label: 'This Month' },
    { key: 'last-month', label: 'Last Month' },
    { key: 'this-year', label: `This Year (${new Date().getFullYear()})` },
    { key: 'all-time', label: 'All Time' }
  ];

  const activeStart =
    pickMode === 'range'
      ? (pendingRangeStart || (monthFilterType === 'custom-range' ? customRange?.start : null))
      : (monthFilterType === 'custom-day' ? selectedDate : null);

  const activeEnd =
    pickMode === 'range'
      ? (pendingRangeStart ? null : (monthFilterType === 'custom-range' ? customRange?.end : null))
      : null;

  return (
    <div ref={containerRef} className="relative">
      <div className={`flex items-center rounded-lg p-0.5 border ${
        isObsidian
          ? 'bg-[#1A2234] border-[#2A354D]'
          : 'bg-[#090d16] border-slate-800/90 rounded-xl shadow-inner'
      }`}>
        <button
          type="button"
          onClick={onPrevMonth}
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            isObsidian ? 'hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC]' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Previous Month"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={handleToggle}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            isObsidian ? 'hover:bg-[#232D44] text-[#F8FAFC]' : 'hover:bg-slate-800/70 font-bold text-slate-200'
          }`}
        >
          <Calendar className={`w-3.5 h-3.5 shrink-0 ${isObsidian ? 'text-[#3B82F6]' : 'text-rose-400'}`} />
          <span className="whitespace-nowrap">{triggerLabel}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${
            isOpen ? (isObsidian ? 'rotate-180 text-[#3B82F6]' : 'rotate-180 text-rose-400') : (isObsidian ? 'text-[#94A3B8]' : 'text-slate-400')
          }`} />
        </button>

        <button
          type="button"
          onClick={onNextMonth}
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            isObsidian ? 'hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC]' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Next Month"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {isOpen && (
        <div className={`absolute left-0 top-full mt-2 w-[310px] sm:w-[420px] rounded-xl shadow-2xl p-3 z-50 border ${
          isObsidian
            ? 'bg-[#141B2A] border-[#2A354D]'
            : 'bg-[#071326] border-slate-700/90 rounded-2xl'
        }`}>
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Quick Presets Column */}
            <div className={`sm:w-36 shrink-0 flex sm:flex-col gap-1 flex-wrap sm:border-r sm:pr-2.5 pb-2 sm:pb-0 border-b sm:border-b-0 ${
              isObsidian ? 'border-[#1F2A3F]' : 'border-slate-800/80'
            }`}>
              <span className="text-[9px] font-semibold uppercase tracking-wider text-[#64748B] px-2 pb-1 hidden sm:block">
                Quick Filter
              </span>
              {presets.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    onSelectPreset(p.key);
                    setIsOpen(false);
                  }}
                  className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    monthFilterType === p.key
                      ? (isObsidian ? 'bg-[#3B82F6] text-white font-semibold' : 'bg-rose-500 text-white shadow-sm font-bold')
                      : (isObsidian ? 'text-[#CBD5E1] hover:bg-[#1A2234] hover:text-[#F8FAFC]' : 'text-slate-300 hover:bg-slate-800/70 hover:text-white font-bold')
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Interactive System Calendar Column */}
            <div className="flex-1 min-w-0">
              {/* Day / Range Mode Switcher */}
              <div className={`flex items-center justify-between gap-2 mb-2.5 pb-2 border-b ${
                isObsidian ? 'border-[#1F2A3F]' : 'border-slate-800/80'
              }`}>
                <div className={`flex p-0.5 rounded-lg border ${
                  isObsidian ? 'bg-[#0B0F17] border-[#1F2A3F]' : 'bg-[#090d16] border-slate-800'
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      setPickMode('day');
                      setPendingRangeStart(null);
                    }}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer ${
                      pickMode === 'day'
                        ? (isObsidian ? 'bg-[#3B82F6] text-white' : 'bg-rose-500 text-white')
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Single Day
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPickMode('range');
                      setPendingRangeStart(null);
                    }}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer ${
                      pickMode === 'range'
                        ? (isObsidian ? 'bg-[#3B82F6] text-white' : 'bg-rose-500 text-white')
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Date Range
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectMonth(viewMonth);
                    setIsOpen(false);
                  }}
                  className={`text-[10px] font-semibold px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                    isObsidian
                      ? 'text-[#60A5FA] hover:text-[#93C5FD] bg-[#3B82F6]/10 hover:bg-[#3B82F6]/20 border-[#3B82F6]/30'
                      : 'text-sky-400 hover:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/25'
                  }`}
                >
                  Full Month
                </button>
              </div>

              {pickMode === 'range' && (
                <p className="text-[10px] font-mono text-amber-300 mb-2 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2 py-1">
                  {pendingRangeStart
                    ? `Start: ${format(pendingRangeStart, 'dd MMM')} → Click end date`
                    : 'Click start date, then end date'}
                </p>
              )}

              <CalendarGrid
                viewMonth={viewMonth}
                setViewMonth={setViewMonth}
                selectedStart={activeStart}
                selectedEnd={activeEnd}
                onSelectDate={handleDayClick}
                markedDateKeys={markedDateKeys}
                variant={variant}
              />

              {/* Footer Shortcut */}
              <div className={`mt-2.5 pt-2 border-t flex items-center justify-between text-[10px] text-[#94A3B8] ${
                isObsidian ? 'border-[#1F2A3F]' : 'border-slate-800/80'
              }`}>
                <span className="flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${isObsidian ? 'bg-[#3B82F6]' : 'bg-rose-400'}`}></span>
                  <span>Has expenses</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setViewMonth(now);
                    onSelectSingleDay(now);
                    setIsOpen(false);
                  }}
                  className={`font-semibold cursor-pointer ${isObsidian ? 'text-[#60A5FA] hover:text-[#93C5FD]' : 'text-rose-400 hover:text-rose-300'}`}
                >
                  Jump to Today
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Single-Date Dark Calendar Picker (replaces native browser date input)
 */
export function SingleDateCalendarPicker({
  value,
  onChange,
  variant = 'rose',
  popupPosition = 'bottom'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const parsedDate = value ? new Date(`${value}T00:00:00`) : new Date();
  const safeDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const [viewMonth, setViewMonth] = useState(safeDate);
  const containerRef = useRef(null);
  const isObsidian = variant === 'obsidian';

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const pickOffsetDays = (days) => {
    const target = new Date();
    target.setDate(target.getDate() + days);
    onChange(format(target, 'yyyy-MM-dd'));
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setViewMonth(safeDate);
          setIsOpen((prev) => !prev);
        }}
        className={`w-full text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150 focus:outline-none ${
          isObsidian
            ? 'bg-[#1A2234] border border-[#2A354D] hover:border-[#3B82F6]/60 focus:border-[#3B82F6] text-[#F8FAFC] px-3 py-1.5 rounded-lg'
            : 'bg-[#090d16] border border-slate-700 hover:border-rose-500/70 focus:border-rose-500 text-slate-200 px-3 py-2 rounded-xl font-mono'
        }`}
      >
        <span className="flex items-center gap-2">
          <Calendar className={`w-3.5 h-3.5 shrink-0 ${isObsidian ? 'text-[#60A5FA]' : 'text-rose-400'}`} />
          <span>{format(safeDate, 'dd MMM yyyy')}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${
            isOpen
              ? `rotate-180 ${isObsidian ? 'text-[#60A5FA]' : 'text-rose-400'}`
              : 'text-[#94A3B8]'
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute right-0 ${
            popupPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          } w-[272px] p-3 z-50 shadow-2xl animate-in fade-in duration-150 ${
            isObsidian
              ? 'bg-[#141B2A] border border-[#2A354D] rounded-[12px]'
              : 'bg-[#071326] border border-slate-700/90 rounded-2xl'
          }`}
        >
          <CalendarGrid
            viewMonth={viewMonth}
            setViewMonth={setViewMonth}
            selectedStart={safeDate}
            selectedEnd={null}
            variant={variant}
            onSelectDate={(day) => {
              onChange(format(day, 'yyyy-MM-dd'));
              setIsOpen(false);
            }}
          />
          <div className="mt-2.5 pt-2 border-t border-[#1E293B] flex items-center justify-between gap-1.5">
            {isObsidian ? (
              <>
                <button
                  type="button"
                  onClick={() => pickOffsetDays(0)}
                  className="px-2 py-1 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[10px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => pickOffsetDays(3)}
                  className="px-2 py-1 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[10px] font-medium text-[#60A5FA] cursor-pointer"
                >
                  +3 Days
                </button>
                <button
                  type="button"
                  onClick={() => pickOffsetDays(7)}
                  className="px-2 py-1 rounded bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[10px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  +1 Week
                </button>
              </>
            ) : (
              <div className="w-full flex justify-end">
                <button
                  type="button"
                  onClick={() => pickOffsetDays(0)}
                  className="text-[10px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Today ({format(new Date(), 'dd MMM')})
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
