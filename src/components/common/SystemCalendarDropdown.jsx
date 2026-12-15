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
  markedDateKeys
}) {
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const today = new Date();

  return (
    <div className="select-none">
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => setViewMonth((prev) => subMonths(prev, 1))}
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors cursor-pointer"
          title="Previous Month"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="text-xs font-black text-slate-100 tracking-wide">
          {format(viewMonth, 'MMMM yyyy')}
        </span>
        <button
          type="button"
          onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors cursor-pointer"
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
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30 font-black'
                  : inRange
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                    : isToday
                      ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                      : inCurrentMonth
                        ? 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                        : 'text-slate-600 hover:bg-slate-900/60'
              }`}
            >
              <span className="leading-none">{format(day, 'd')}</span>
              {hasMarker && (
                <span
                  className={`w-1 h-1 rounded-full mt-0.5 ${
                    isSelected ? 'bg-white' : 'bg-rose-400'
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
  markedDateKeys
}) {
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
      <div className="flex items-center bg-[#090d16] border border-slate-800/90 rounded-xl p-0.5 shadow-inner">
        <button
          type="button"
          onClick={onPrevMonth}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          title="Previous Month"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={handleToggle}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-slate-800/70 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="whitespace-nowrap">{triggerLabel}</span>
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-rose-400' : ''}`} />
        </button>

        <button
          type="button"
          onClick={onNextMonth}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          title="Next Month"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-[310px] sm:w-[420px] bg-[#071326] border border-slate-700/90 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Quick Presets Column */}
            <div className="sm:w-36 shrink-0 flex sm:flex-col gap-1 flex-wrap sm:border-r border-slate-800/80 sm:pr-2.5 pb-2 sm:pb-0 border-b sm:border-b-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 px-2 pb-1 hidden sm:block">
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
                  className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    monthFilterType === p.key
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Interactive System Calendar Column */}
            <div className="flex-1 min-w-0">
              {/* Day / Range Mode Switcher */}
              <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-800/80">
                <div className="flex bg-[#090d16] p-0.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPickMode('day');
                      setPendingRangeStart(null);
                    }}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-colors cursor-pointer ${
                      pickMode === 'day' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-white'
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
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-colors cursor-pointer ${
                      pickMode === 'range' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-white'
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
                  className="text-[10px] font-bold text-sky-400 hover:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 px-2 py-1 rounded-lg border border-sky-500/25 transition-colors cursor-pointer"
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
              />

              {/* Footer Shortcut */}
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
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
                  className="font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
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
export function SingleDateCalendarPicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const parsedDate = value ? new Date(`${value}T00:00:00`) : new Date();
  const safeDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const [viewMonth, setViewMonth] = useState(safeDate);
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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setViewMonth(safeDate);
          setIsOpen((prev) => !prev);
        }}
        className="w-full bg-[#090d16] border border-slate-700 hover:border-rose-500/70 focus:border-rose-500 text-slate-200 text-xs px-3 py-2 rounded-xl focus:outline-none font-mono flex items-center justify-between gap-2 cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>{format(safeDate, 'dd MMM yyyy')}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-rose-400' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-[268px] bg-[#071326] border border-slate-700/90 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in duration-150">
          <CalendarGrid
            viewMonth={viewMonth}
            setViewMonth={setViewMonth}
            selectedStart={safeDate}
            selectedEnd={null}
            onSelectDate={(day) => {
              onChange(format(day, 'yyyy-MM-dd'));
              setIsOpen(false);
            }}
          />
          <div className="mt-2 pt-2 border-t border-slate-800/80 flex justify-end">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                onChange(format(now, 'yyyy-MM-dd'));
                setIsOpen(false);
              }}
              className="text-[10px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              Today ({format(new Date(), 'dd MMM')})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
