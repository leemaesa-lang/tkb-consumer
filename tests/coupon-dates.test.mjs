import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transformWithEsbuild } from 'vite';

async function loadTypeScriptModule(path, replacements = []) {
  const source = await readFile(path, 'utf8');
  const transformed = await transformWithEsbuild(source, path, { loader: 'ts', format: 'esm' });
  let code = transformed.code;
  for (const [from, to] of replacements) code = code.replace(from, to);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}

const format = await loadTypeScriptModule('src/utils/format.ts');
const formatUrl = `data:text/javascript;base64,${Buffer.from(
  (await transformWithEsbuild(await readFile('src/utils/format.ts', 'utf8'), 'format.ts', { loader: 'ts', format: 'esm' })).code,
).toString('base64')}`;
const mockData = await loadTypeScriptModule('src/data/mockData.ts', [
  ['"../utils/format"', JSON.stringify(formatUrl)],
]);

function dateAtLocalNoon(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

test('쿠폰 D-day는 현지 달력 날짜 기준으로 다음 날 감소한다', () => {
  const today = new Date(2026, 11, 30, 23, 59, 59);
  assert.equal(format.localDateKey(today), '2026-12-30');
  assert.equal(format.addLocalDays('2026-12-30', 7), '2027-01-06');
  assert.equal(format.addLocalDays('2026-12-30', 8), '2027-01-07');
  assert.equal(format.couponDdayLabel('2027-01-06', today), 'D-7');
  assert.equal(format.couponDdayLabel('2027-01-06', new Date(2026, 11, 31, 0, 0, 1)), 'D-6');
  assert.equal(format.couponDdayLabel('2026-12-29', today), '마감');
});

test('초기 쿠폰의 사용 기간과 7·8일 종료일이 날짜 계산 결과와 일치한다', () => {
  const issueDate = mockData.COUPONS[0].usageStartDate;
  const issuedToday = dateAtLocalNoon(issueDate);
  for (const coupon of mockData.COUPONS) {
    assert.equal(coupon.usageStartDate, issueDate);
    assert.ok(coupon.usageEndDate);
    assert.equal('dday' in coupon, false);
  }
  const sevenDay = mockData.COUPONS.find((coupon) => coupon.id === 'c8');
  const eightDay = mockData.COUPONS.find((coupon) => coupon.id === 'c16');
  assert.equal(format.daysUntilLocalDate(sevenDay.usageEndDate, issuedToday), 7);
  assert.equal(format.daysUntilLocalDate(eightDay.usageEndDate, issuedToday), 8);
  assert.equal(sevenDay.usageEndDate, format.addLocalDays(issueDate, 7));
  assert.equal(eightDay.usageEndDate, format.addLocalDays(issueDate, 8));
});

test('초기 보유 쿠폰도 원본 쿠폰과 같은 종료일을 사용한다', () => {
  const initialCoupon = mockData.COUPONS.find((coupon) => coupon.id === 'c1');
  const walletCoupon = mockData.INITIAL_WALLET.find((coupon) => coupon.id === 'c1');
  assert.equal(walletCoupon.usageStartDate, initialCoupon.usageStartDate);
  assert.equal(walletCoupon.usageEndDate, initialCoupon.usageEndDate);
});
