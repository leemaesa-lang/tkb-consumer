import assert from 'node:assert/strict';
import test from 'node:test';
import { couponDday } from './format.ts';

const now = new Date('2026-07-01T12:00:00+09:00');

test('기간 안의 쿠폰은 사용 종료일까지의 D-day를 계산한다', () => {
  assert.equal(couponDday({ usageStartDate: '2026-06-30', usageEndDate: '2026-07-03' }, now), 2);
});

test('기간 시작 전과 종료 후에는 D-day를 표시하지 않는다', () => {
  assert.equal(couponDday({ usageStartDate: '2026-07-02', usageEndDate: '2026-07-03' }, now), null);
  assert.equal(couponDday({ usageStartDate: '2026-06-01', usageEndDate: '2026-06-30' }, now), null);
});

test('시작일이나 종료일이 누락되면 D-day를 만들지 않는다', () => {
  assert.equal(couponDday({ usageEndDate: '2026-07-03' }, now), null);
  assert.equal(couponDday({ usageStartDate: '2026-06-30' }, now), null);
});

test('형식 오류, 불가능한 날짜, 역전된 기간은 거부한다', () => {
  assert.equal(couponDday({ usageStartDate: '2026-2-01', usageEndDate: '2026-07-03' }, now), null);
  assert.equal(couponDday({ usageStartDate: '2026-02-30', usageEndDate: '2026-07-03' }, now), null);
  assert.equal(couponDday({ usageStartDate: '2026-07-04', usageEndDate: '2026-07-03' }, now), null);
});
