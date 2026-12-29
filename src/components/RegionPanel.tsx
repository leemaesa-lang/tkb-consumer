import { useEffect, useMemo, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { REGIONS } from '../data/mockData';
import type { RegionId, RegionSelection } from '../data/types';

interface Props {
  open: boolean;
  selection: RegionSelection;
  /** 체험단은 한 곳 선택 전용 */
  single?: boolean;
  onClose: () => void;
  onApply: (selection: RegionSelection) => void;
  onNotice?: (message: string) => void;
  onPickRecent?: (regionId: RegionId) => void;
}

const RECENT_KEY = 'recent-regions';

function loadRecent(): RegionId[] {
  try {
    const raw = sessionStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as RegionId[]) : [];
    return parsed.filter((id) => REGIONS.some((r) => r.id === id)).slice(0, 6);
  } catch {
    return [];
  }
}

function saveRecent(ids: RegionId[]) {
  try {
    sessionStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, 6)));
  } catch {
    // 저장할 수 없으면 최근 검색 없이 진행한다.
  }
}

export default function RegionPanel({ open, selection, single = false, onClose, onApply, onNotice, onPickRecent }: Props) {
  const [draftIds, setDraftIds] = useState<RegionId[]>(selection.regionIds);
  const [wholeGu, setWholeGu] = useState(selection.wholeGu);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'전체' | '현재 시·도' | '현재 구'>('전체');
  const [recent, setRecent] = useState<RegionId[]>([]);
  const [limitNotice, setLimitNotice] = useState('');

  useEffect(() => {
    if (open) {
      setDraftIds(selection.regionIds);
      setWholeGu(selection.wholeGu);
      setQuery('');
      setScope('전체');
      setLimitNotice('');
      setRecent(loadRecent());
    }
  }, [open, selection.regionIds, selection.wholeGu]);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return REGIONS;
    return REGIONS.filter((item) => {
      if (scope === '현재 시·도' || scope === '현재 구') {
        // 산본 권역만 노출하는 고정 규칙상 현재 시·도·구 범위는 산본동 전체와 같다.
        if (!item.label.includes('산본')) return false;
      }
      return `${item.label} ${item.detail} 경기 군포시 산본로 수리산로 번영로`.includes(q);
    }).slice(0, 40);
  }, [query, scope]);

  const toggle = (id: RegionId) => {
    setLimitNotice('');
    if (single) {
      setDraftIds((prev) => (prev.includes(id) ? [] : [id]));
      setWholeGu(false);
      return;
    }
    if (wholeGu) {
      setWholeGu(false);
      setDraftIds([id]);
      return;
    }
    if (draftIds.includes(id)) {
      setDraftIds((prev) => prev.filter((v) => v !== id));
      return;
    }
    if (draftIds.length >= 3) {
      setLimitNotice('같은 구에서는 동네를 최대 3곳까지 선택할 수 있어요.');
      return;
    }
    setDraftIds((prev) => [...prev, id]);
  };

  const pickFromSearch = (id: RegionId) => {
    const next = [id, ...recent.filter((v) => v !== id)].slice(0, 6);
    setRecent(next);
    saveRecent(next);
    onPickRecent?.(id);
    setScope('전체');
    toggle(id);
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      sessionStorage.removeItem(RECENT_KEY);
    } catch {
      // 무시한다.
    }
  };

  const apply = () => {
    const finalSelection: RegionSelection = single
      ? { regionIds: draftIds.slice(0, 1), wholeGu: false }
      : { regionIds: wholeGu ? [] : draftIds, wholeGu };
    onApply(finalSelection);
    if (single) {
      onNotice?.(finalSelection.regionIds.length > 0 ? '체험단 타겟 지역을 적용했어요.' : '체험단 타겟 지역을 지웠어요.');
    } else if (wholeGu) {
      onNotice?.('구 전체를 탐색 지역으로 적용했어요.');
    } else if (finalSelection.regionIds.length > 0) {
      const labels = finalSelection.regionIds
        .map((id) => REGIONS.find((r) => r.id === id)?.label ?? id)
        .join(' · ');
      onNotice?.(`${labels} 모임·중고장터를 찾아볼게요.`);
    } else {
      onNotice?.('동네 선택 없이 둘러보기로 적용했어요.');
    }
    onClose();
  };

  const applyLabel = single
    ? draftIds.length > 0
      ? '설정 완료'
      : '동네 선택 없이 둘러보기'
    : wholeGu
      ? '설정 완료 (군포시 전체)'
      : draftIds.length > 0
        ? `설정 완료 (총 ${draftIds.length}곳)`
        : '동네 선택 없이 둘러보기';

  const summary = wholeGu
    ? '구 전체 선택'
    : draftIds.length > 0
      ? `${draftIds.length}/3곳 선택 · ${draftIds.map((id) => REGIONS.find((r) => r.id === id)?.label ?? id).join(' · ')}`
      : '동네 선택 없음';

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-center" role="dialog" aria-modal="true" aria-label="지역 선택">
      <button type="button" aria-label="지역 선택 닫기" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div className="relative flex h-full w-full max-w-[430px] flex-col bg-white">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h2 className="text-[19px] font-extrabold text-ink">동네를 바꿔볼까요?</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="지역 선택 닫기"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-soft text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <p className="mt-1 text-[15px] font-extrabold text-ink">시·도</p>
          <div className="mt-2 flex gap-1.5">
            <button type="button" aria-pressed className="flex h-10 flex-1 items-center justify-center rounded-full bg-ink px-2 text-[15px] font-extrabold text-white">
              경기
            </button>
          </div>

          <p className="mt-4 text-[15px] font-extrabold text-ink">시·군·구</p>
          <div className="mt-2 flex gap-1.5">
            <button type="button" aria-pressed className="flex h-10 flex-1 items-center justify-center rounded-full bg-ink px-2 text-[15px] font-extrabold text-white">
              군포시
            </button>
          </div>

          <div className="mt-4 flex h-12 items-center gap-2 rounded-2xl border border-gray-200 px-3">
            <Search size={18} className="shrink-0 text-sub" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="동네명 또는 도로명으로 검색 (예: 산본1동, 산본로)"
              aria-label="동네명 또는 도로명으로 검색"
              className="min-w-0 flex-1 text-[16px] font-semibold outline-none placeholder:font-semibold placeholder:text-sub"
            />
          </div>

          {query.trim() ? (
            <div className="mt-3 flex gap-1.5" aria-label="검색 범위">
              {(['전체', '현재 시·도', '현재 구'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setScope(item)}
                  aria-pressed={scope === item}
                  className={`flex h-9 items-center justify-center rounded-full px-3.5 text-[14px] leading-none ${scope === item ? 'bg-ink font-extrabold text-white' : 'bg-soft font-bold text-sub'}`}
                >
                  {item}
                </button>
              ))}
            </div>
          ) : null}

          {query.trim() && results.length === 0 ? (
            <p className="py-8 text-center text-[15px] font-extrabold leading-relaxed text-sub">
              일치하는 행정동이 없어요. 시·도, 구, 동 이름으로 다시 검색해 보세요.
            </p>
          ) : query.trim() ? (
            <ul className="mt-3 divide-y divide-line" aria-label="행정동 검색 결과">
              {results.map((item) => {
                const active = draftIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => pickFromSearch(item.id)}
                      aria-pressed={active}
                      className="flex w-full items-center gap-2 py-3 text-left"
                    >
                      <MapPin size={18} className="shrink-0 text-brand" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-extrabold text-ink">{item.label}</span>
                        <span className="block truncate text-[13px] font-semibold text-sub">경기 군포시 · {item.detail}</span>
                      </span>
                      {active ? <span className="shrink-0 text-[13px] font-extrabold text-brand">선택됨</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <>
              <ul className="mt-3 grid grid-cols-2 gap-[7px]" aria-label="동네 목록">
                {REGIONS.map((item) => {
                  const active = draftIds.includes(item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggle(item.id)}
                        aria-pressed={active}
                        className={`flex min-h-[60px] w-full items-center gap-2 rounded-2xl border px-3 py-2 text-left ${
                          active ? 'border-brand bg-brand-light' : 'border-line bg-white'
                        }`}
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                          <MapPin size={18} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16px] font-extrabold text-ink">{item.label}</span>
                          <span className="block truncate text-[13px] font-semibold text-sub">{item.detail}</span>
                        </span>
                        {active ? (
                          <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-extrabold text-brand">
                            <Check size={16} /> 선택됨
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {!single ? (
                <button
                  type="button"
                  onClick={() => {
                    setWholeGu((prev) => !prev);
                    setLimitNotice('');
                  }}
                  aria-pressed={wholeGu}
                  className={`mt-3 flex min-h-[52px] w-full items-center justify-between rounded-2xl border px-4 py-2 text-left ${
                    wholeGu ? 'border-brand bg-brand-light' : 'border-line bg-white'
                  }`}
                >
                  <span>
                    <span className="block text-[16px] font-extrabold text-ink">구 전체 선택</span>
                    <span className="block text-[13px] font-semibold text-sub">
                      {wholeGu ? '구 전체가 선택되어 있어요. 누르면 해제돼요.' : '군포시 산본 권역 전체를 대상으로 봐요.'}
                    </span>
                  </span>
                  {wholeGu ? <Check size={20} className="shrink-0 text-brand" /> : null}
                </button>
              ) : null}
            </>
          )}

          {limitNotice ? <p className="mt-3 text-[14px] font-bold text-brand">{limitNotice}</p> : null}

          <p className="mt-4 text-[15px] font-extrabold text-ink">{summary}</p>

          {recent.length > 0 ? (
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-extrabold text-ink">최근 검색</p>
                <button type="button" onClick={clearRecent} className="text-[14px] font-bold text-sub">
                  전체 삭제
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {recent.map((id) => {
                  const item = REGIONS.find((r) => r.id === id);
                  if (!item) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggle(id)}
                      aria-pressed={draftIds.includes(id)}
                      className={`flex h-9 items-center justify-center rounded-full px-3 text-[14px] leading-none ${draftIds.includes(id) ? 'bg-ink font-extrabold text-white' : 'bg-soft font-bold text-sub'}`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="shrink-0 px-4 pb-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <button
            type="button"
            onClick={apply}
            className="flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white"
          >
            {applyLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
