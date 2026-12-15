const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_DAYS_FULL = [
  'อาทิตย์',
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
  'เสาร์',
];

export const THAI_WEEKDAYS_SHORT = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];

export function parseDateString(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSunday(dateStr) {
  if (!dateStr) return false;
  return parseDateString(dateStr).getDay() === 0;
}

export function getTodayDateString() {
  return toDateString(new Date());
}

export function getInitialBookableDate() {
  const today = getTodayDateString();
  if (!isSunday(today)) {
    return today;
  }
  return shiftDate(today, 1);
}

export function shiftDate(dateStr, deltaDays) {
  const date = parseDateString(dateStr);
  date.setDate(date.getDate() + deltaDays);
  return toDateString(date);
}

export function shiftBookableDate(dateStr, direction) {
  const step = direction >= 0 ? 1 : -1;
  let next = shiftDate(dateStr, step);
  if (isSunday(next)) {
    next = shiftDate(next, step);
  }
  return next;
}

export function formatThaiADDate(dateStr) {
  if (!dateStr) return '';
  const date = parseDateString(dateStr);
  const dayName = THAI_DAYS_FULL[date.getDay()];
  const dayNumber = date.getDate();
  const monthName = THAI_MONTHS_FULL[date.getMonth()];
  const yearAD = date.getFullYear();
  return `วัน${dayName}ที่ ${dayNumber} ${monthName} ${yearAD}`;
}

export function formatShortADDate(dateStr) {
  if (!dateStr) return '';
  const date = parseDateString(dateStr);
  const dayNumber = date.getDate();
  const monthShort = THAI_MONTHS_SHORT[date.getMonth()];
  const yearAD = date.getFullYear();
  return `${dayNumber} ${monthShort} ${yearAD}`;
}

export function formatMonthYearAD(year, monthIndex) {
  return `${THAI_MONTHS_FULL[monthIndex]} ${year}`;
}

export function getMondayBasedWeekDates(dateStr) {
  const date = parseDateString(dateStr);
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);
    const iso = toDateString(current);
    return {
      dateStr: iso,
      dayNumber: current.getDate(),
      monthShort: THAI_MONTHS_SHORT[current.getMonth()],
      weekdayShort: THAI_WEEKDAYS_SHORT[index],
      isSunday: current.getDay() === 0,
    };
  });
}

export function getCalendarMonthGrid(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  const cells = [];
  for (let i = 0; i < mondayOffset; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const current = new Date(year, monthIndex, day);
    cells.push({
      dateStr: toDateString(current),
      dayNumber: day,
      isSunday: current.getDay() === 0,
    });
  }

  return cells;
}
