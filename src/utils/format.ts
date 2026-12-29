export function formatWon(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`;
}

export function ddayLabel(dday: number): string {
  if (dday <= 0) return '오늘 마감';
  return `${dday}일 남음`;
}

function parseLocalDateKey(value: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const checked = new Date(year, month - 1, day);
  if (checked.getFullYear() !== year || checked.getMonth() !== month - 1 || checked.getDate() !== day) return null;
  return [year, month, day];
}

/** 현재 시스템의 달력 날짜를 현지 시간대 기준 YYYY-MM-DD로 반환한다. */
export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** 현지 달력 날짜에 일수를 더해 YYYY-MM-DD로 반환한다. */
export function addLocalDays(dateKey: string, days: number): string {
  const parts = parseLocalDateKey(dateKey);
  if (!parts) return '';
  const [year, month, day] = parts;
  return localDateKey(new Date(year, month - 1, day + days));
}

/** 마감일과 오늘을 현지 자정의 달력 날짜로 비교해 남은 일수를 계산한다. */
export function daysUntilLocalDate(endDate: string, today = new Date()): number | null {
  const end = parseLocalDateKey(endDate);
  if (!end) return null;
  const todayParts = parseLocalDateKey(localDateKey(today));
  if (!todayParts) return null;
  const [endYear, endMonth, endDay] = end;
  const [todayYear, todayMonth, todayDay] = todayParts;
  return (Date.UTC(endYear, endMonth - 1, endDay) - Date.UTC(todayYear, todayMonth - 1, todayDay)) / 86_400_000;
}

/** 쿠폰의 동일한 사용 종료일을 기준으로 카드·상세에 표시할 마감 문구를 만든다. */
export function couponDdayLabel(usageEndDate: string, today = new Date()): string {
  const daysRemaining = daysUntilLocalDate(usageEndDate, today);
  if (daysRemaining === null || daysRemaining < 0) return '마감';
  return `D-${daysRemaining}`;
}

export function formatLocalDate(dateKey: string): string {
  const parts = parseLocalDateKey(dateKey);
  if (!parts) return '';
  const [year, month, day] = parts;
  return `${year}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
}

export function isSanbonRegionLabel(label: string): boolean {
  return label.includes('산본');
}
