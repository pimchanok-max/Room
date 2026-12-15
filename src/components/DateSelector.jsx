import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import {
  THAI_WEEKDAYS_SHORT,
  formatMonthYearAD,
  formatShortADDate,
  formatThaiADDate,
  getCalendarMonthGrid,
  getInitialBookableDate,
  getMondayBasedWeekDates,
  parseDateString,
  shiftBookableDate,
} from '../utils/dateUtils.js';

export default function DateSelector({
  selectedDate,
  onSelectDate,
  sundayWarning,
  onDismissSundayWarning,
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const initialParsed = parseDateString(selectedDate);
  const [viewYear, setViewYear] = useState(initialParsed.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialParsed.getMonth());
  const popoverRef = useRef(null);

  useEffect(() => {
    const parsed = parseDateString(selectedDate);
    setViewYear(parsed.getFullYear());
    setViewMonth(parsed.getMonth());
  }, [selectedDate]);

  useEffect(() => {
    if (!calendarOpen) return undefined;

    function handleClickOutside(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setCalendarOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setCalendarOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [calendarOpen]);

  const weekDays = getMondayBasedWeekDates(selectedDate);
  const calendarCells = getCalendarMonthGrid(viewYear, viewMonth);
  const todayBookable = getInitialBookableDate();

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((prev) => prev - 1);
      setViewMonth(11);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((prev) => prev + 1);
      setViewMonth(0);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  }

  function handlePickDate(dateStr, dayIsSunday) {
    if (dayIsSunday) {
      return;
    }
    onSelectDate(dateStr);
    setCalendarOpen(false);
  }

  return (
    <section
      aria-label="เลือกวันที่ใช้งานห้อง"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            วันที่ที่แสดงตารางห้อง (คริสต์ศักราช / AD)
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-bold text-navy-900 sm:text-2xl tabular-nums">
              {formatThaiADDate(selectedDate)}
            </h2>
            <span className="text-sm font-medium text-slate-500 tabular-nums">
              {selectedDate}
            </span>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2" ref={popoverRef}>
          <button
            type="button"
            onClick={() => onSelectDate(shiftBookableDate(selectedDate, -1))}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="วันก่อนหน้า"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>ก่อนหน้า</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectDate(todayBookable)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            วันนี้
          </button>

          <button
            type="button"
            onClick={() => onSelectDate(shiftBookableDate(selectedDate, 1))}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="วันถัดไป"
          >
            <span>ถัดไป</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setCalendarOpen((prev) => !prev)}
            aria-expanded={calendarOpen}
            aria-haspopup="dialog"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-academic-blue px-4 py-2 text-sm font-semibold text-white hover:bg-academic-blue-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>เลือกวันที่</span>
          </button>

          {calendarOpen && (
            <div
              role="dialog"
              aria-label="ปฏิทินเลือกวันที่ (ค.ศ.)"
              className="absolute right-0 top-full z-30 mt-2 w-full min-w-[290px] max-w-[330px] rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:bg-slate-50 cursor-pointer"
                  aria-label="เดือนก่อนหน้า"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="text-sm font-semibold text-navy-900 tabular-nums">
                  {formatMonthYearAD(viewYear, viewMonth)}
                </div>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:bg-slate-50 cursor-pointer"
                  aria-label="เดือนถัดไป"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">
                {THAI_WEEKDAYS_SHORT.map((dayLabel, idx) => (
                  <div
                    key={dayLabel}
                    className={`py-1 ${idx === 6 ? 'text-rose-600' : ''}`}
                  >
                    {dayLabel}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {calendarCells.map((cell, index) => {
                  if (!cell) {
                    return <div key={`empty-${index}`} className="h-9" />;
                  }

                  const isSelected = cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === todayBookable;

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      disabled={cell.isSunday}
                      onClick={() => handlePickDate(cell.dateStr, cell.isSunday)}
                      title={
                        cell.isSunday
                          ? 'วันอาทิตย์ไม่สามารถจองห้องได้'
                          : formatShortADDate(cell.dateStr)
                      }
                      className={`flex h-9 items-center justify-center rounded-lg text-sm tabular-nums ${
                        cell.isSunday
                          ? 'cursor-not-allowed bg-slate-100 text-slate-400 line-through'
                          : isSelected
                            ? 'bg-academic-blue font-semibold text-white cursor-pointer'
                            : isToday
                              ? 'border border-academic-blue font-semibold text-academic-blue hover:bg-slate-50 cursor-pointer'
                              : 'text-navy-900 hover:bg-slate-100 cursor-pointer'
                      }`}
                    >
                      {cell.dayNumber}
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                จองล่วงหน้าได้ไม่จำกัดวัน · วันอาทิตย์ปิดให้จอง
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick 7-day Monday–Sunday bar */}
      <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2">
        {weekDays.map((day) => {
          const isSelected = day.dateStr === selectedDate;
          return (
            <button
              key={day.dateStr}
              type="button"
              disabled={day.isSunday}
              onClick={() => handlePickDate(day.dateStr, day.isSunday)}
              aria-pressed={isSelected}
              className={`flex min-h-[54px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center ${
                day.isSunday
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 text-slate-400'
                  : isSelected
                    ? 'border-academic-blue bg-academic-blue text-white cursor-pointer'
                    : 'border-slate-200 bg-slate-50/70 text-navy-900 hover:border-slate-300 hover:bg-slate-100 cursor-pointer'
              }`}
            >
              <span
                className={`text-xs font-medium ${
                  day.isSunday
                    ? 'text-slate-400'
                    : isSelected
                      ? 'text-blue-100'
                      : 'text-slate-500'
                }`}
              >
                {day.weekdayShort}
              </span>
              <span className="mt-0.5 text-sm font-semibold tabular-nums">
                {day.dayNumber} {day.monthShort}
              </span>
              {day.isSunday && (
                <span className="text-[10px] font-medium text-rose-600">
                  งดจอง
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3.5 flex items-start gap-2 text-xs text-slate-600 sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-academic-blue" aria-hidden="true" />
        <p>
          แสดงวันที่แบบคริสต์ศักราช (ค.ศ. / AD) · เปิดให้จองวันจันทร์–วันเสาร์
          และ<strong className="font-semibold text-navy-900">งดให้บริการจองวันอาทิตย์</strong>
        </p>
      </div>

      {sundayWarning && (
        <div
          role="alert"
          className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
        >
          <span>{sundayWarning}</span>
          <button
            type="button"
            onClick={onDismissSundayWarning}
            className="shrink-0 text-xs font-semibold underline hover:no-underline cursor-pointer"
          >
            ปิดแจ้งเตือน
          </button>
        </div>
      )}
    </section>
  );
}
