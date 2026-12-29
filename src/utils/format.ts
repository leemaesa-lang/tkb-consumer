export function formatWon(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`;
}

export function ddayLabel(dday: number): string {
  if (dday <= 0) return '오늘 마감';
  return `${dday}일 남음`;
}

export function isSanbonRegionLabel(label: string): boolean {
  return label.includes('산본');
}
