export function formatWon(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`;
}

export function ddayLabel(dday: number): string {
  if (dday <= 0) return '오늘 마감';
  return `${dday}일 남음`;
}

function koreaDateTimestamp(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return Number.NaN;
  const [, year, month, day] = match;
  const utc = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (utc.getUTCFullYear() !== Number(year) || utc.getUTCMonth() !== Number(month) - 1 || utc.getUTCDate() !== Number(day)) return Number.NaN;
  return Date.parse(`${value}T00:00:00+09:00`);
}

export function couponDday(coupon: { usageStartDate?: string; usageEndDate?: string }, now = new Date()): number | null {
  const { usageStartDate, usageEndDate } = coupon;
  if (!usageStartDate || !usageEndDate) return null;
  const start = koreaDateTimestamp(usageStartDate);
  const end = koreaDateTimestamp(usageEndDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  const today = koreaDateTimestamp(now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }));
  if (today < start || today > end) return null;
  return Math.floor((end - today) / 86_400_000);
}
