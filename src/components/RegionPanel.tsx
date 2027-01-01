import { useEffect, useMemo, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { DEFAULT_REGION, REGIONS } from '../data/mockData';
import type { RegionId, RegionSelection } from '../data/types';

interface Props {
  open: boolean;
  selection: RegionSelection;
  single?: boolean;
  onClose: () => void;
  onApply: (selection: RegionSelection) => void;
  onNotice?: (message: string) => void;
  onPickRecent?: (regionId: RegionId) => void;
}

let recentRegionsMemory: RegionId[] = [];
const SIDO_OPTIONS = [...new Set(REGIONS.map((region) => region.sido))].sort((a, b) => a.localeCompare(b, 'ko'));
const guKey = (sido: string, sigungu: string) => sigungu || (sido === '세종특별자치시' ? '세종특별자치시' : '');
const normalize = (value: string) => value.trim().toLocaleLowerCase('ko');
const regionsFor = (sido: string, gu: string) => REGIONS.filter((region) => region.sido === sido && guKey(region.sido, region.sigungu) === gu);

export default function RegionPanel({ open, selection, single = false, onClose, onApply, onNotice, onPickRecent }: Props) {
  const initialRegion = REGIONS.find((region) => region.id === selection.regionIds[0]) ?? DEFAULT_REGION;
  const [draftIds, setDraftIds] = useState<RegionId[]>(selection.regionIds);
  const [wholeGu, setWholeGu] = useState(selection.wholeGu);
  const [query, setQuery] = useState('');
  const [selectedSido, setSelectedSido] = useState(initialRegion.sido);
  const [selectedGu, setSelectedGu] = useState(guKey(initialRegion.sido, initialRegion.sigungu));
  const [recent, setRecent] = useState<RegionId[]>([]);
  const [limitNotice, setLimitNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    const chosen = REGIONS.find((region) => region.id === selection.regionIds[0]) ?? DEFAULT_REGION;
    setDraftIds(selection.regionIds);
    setWholeGu(selection.wholeGu);
    setQuery('');
    setSelectedSido(chosen.sido);
    setSelectedGu(guKey(chosen.sido, chosen.sigungu));
    setLimitNotice('');
    setRecent(recentRegionsMemory.filter((id) => REGIONS.some((region) => region.id === id)).slice(0, 6));
  }, [open, selection.regionIds, selection.wholeGu]);

  const sigunguOptions = useMemo(() => [...new Set(REGIONS.filter((region) => region.sido === selectedSido).map((region) => guKey(region.sido, region.sigungu)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko')), [selectedSido]);
  const dongOptions = useMemo(() => regionsFor(selectedSido, selectedGu), [selectedSido, selectedGu]);
  const results = useMemo(() => {
    const q = normalize(query);
    if (!q) return dongOptions;
    return REGIONS.filter((region) => normalize(`${region.sido} ${region.sigungu} ${region.dong} ${region.label}`).includes(q)).slice(0, 40);
  }, [query, dongOptions]);

  const toggle = (id: RegionId) => {
    const target = REGIONS.find((region) => region.id === id);
    if (!target) return;
    setLimitNotice('');
    if (single) {
      setDraftIds((previous) => previous.includes(id) ? [] : [id]);
      setWholeGu(false);
      return;
    }
    if (wholeGu) setWholeGu(false);
    if (draftIds.includes(id)) {
      setDraftIds((previous) => previous.filter((value) => value !== id));
      return;
    }
    const current = draftIds.map((value) => REGIONS.find((region) => region.id === value)).filter(Boolean);
    if (current.length && current.some((region) => region!.sido !== target.sido || guKey(region!.sido, region!.sigungu) !== guKey(target.sido, target.sigungu))) {
      setDraftIds([id]);
      return;
    }
    if (draftIds.length >= 3) {
      setLimitNotice('같은 시·군·구에서는 읍·면·동을 최대 3곳까지 선택할 수 있어요.');
      return;
    }
    setDraftIds((previous) => [...previous, id]);
  };

  const pickFromSearch = (id: RegionId) => {
    const target = REGIONS.find((region) => region.id === id);
    if (!target) return;
    const next = [id, ...recent.filter((value) => value !== id)].slice(0, 6);
    setRecent(next);
    recentRegionsMemory = next;
    onPickRecent?.(id);
    setSelectedSido(target.sido);
    setSelectedGu(guKey(target.sido, target.sigungu));
    setQuery('');
    setLimitNotice('');
    if (single) {
      setDraftIds([id]);
      setWholeGu(false);
      return;
    }
    const current = draftIds.map((value) => REGIONS.find((region) => region.id === value)).filter(Boolean);
    if (wholeGu || current.some((region) => region!.sido !== target.sido || guKey(region!.sido, region!.sigungu) !== guKey(target.sido, target.sigungu))) {
      setDraftIds([id]);
      setWholeGu(false);
    } else if (draftIds.includes(id)) {
      setDraftIds((previous) => previous.filter((value) => value !== id));
    } else if (draftIds.length < 3) {
      setDraftIds((previous) => [...previous, id]);
    } else {
      setLimitNotice('같은 시·군·구에서는 읍·면·동을 최대 3곳까지 선택할 수 있어요.');
    }
  };

  const selectSido = (sido: string) => {
    const firstGu = [...new Set(REGIONS.filter((region) => region.sido === sido).map((region) => guKey(region.sido, region.sigungu)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko'))[0] ?? '';
    const firstDong = regionsFor(sido, firstGu)[0];
    setSelectedSido(sido);
    setSelectedGu(firstGu);
    setDraftIds(firstDong ? [firstDong.id] : []);
    setWholeGu(false);
    setQuery('');
    setLimitNotice('');
  };

  const selectGu = (gu: string) => {
    const firstDong = regionsFor(selectedSido, gu)[0];
    setSelectedGu(gu);
    setDraftIds(firstDong ? [firstDong.id] : []);
    setWholeGu(false);
    setQuery('');
    setLimitNotice('');
  };

  const apply = () => {
    const selected = regionsFor(selectedSido, selectedGu);
    const ids = wholeGu ? selected.map((region) => region.id) : draftIds;
    onApply({ regionIds: single ? ids.slice(0, 1) : ids, wholeGu });
    if (single) onNotice?.(ids.length ? '체험단 타겟 지역을 적용했어요.' : '체험단 타겟 지역을 지웠어요.');
    else if (wholeGu) onNotice?.(`${selectedGu} 전체를 탐색 지역으로 적용했어요.`);
    else onNotice?.(ids.length ? `${ids.map((id) => REGIONS.find((region) => region.id === id)?.label ?? id).join(' · ')} 지역을 적용했어요.` : '동네 선택 없이 둘러보기로 적용했어요.');
    onClose();
  };

  const summary = wholeGu ? `${selectedSido} ${selectedGu} 전체` : draftIds.length ? draftIds.map((id) => REGIONS.find((region) => region.id === id)?.label ?? id).join(' · ') : '동네 선택 없음';
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-center" role="dialog" aria-modal="true" aria-label="지역 선택">
      <button type="button" aria-label="지역 선택 닫기" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <div className="relative flex h-full w-full max-w-[430px] flex-col bg-white">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h2 className="text-[19px] font-extrabold text-ink">지역 선택</h2>
          <button type="button" onClick={onClose} aria-label="지역 선택 닫기" className="flex h-10 w-10 items-center justify-center rounded-full bg-soft text-ink"><X size={20} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <label className="mt-2 block text-[15px] font-extrabold text-ink" htmlFor="region-sido">시·도</label>
          <select id="region-sido" value={selectedSido} onChange={(event) => selectSido(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-[16px] font-bold text-ink">
            {SIDO_OPTIONS.map((sido) => <option key={sido} value={sido}>{sido}</option>)}
          </select>
          <label className="mt-4 block text-[15px] font-extrabold text-ink" htmlFor="region-sigungu">시·군·구</label>
          <select id="region-sigungu" value={selectedGu} onChange={(event) => selectGu(event.target.value)} disabled={!sigunguOptions.length} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-[16px] font-bold text-ink disabled:opacity-50">
            {sigunguOptions.map((gu) => <option key={gu} value={gu}>{gu}</option>)}
          </select>
          <div className="mt-4 flex h-12 items-center gap-2 rounded-2xl border border-gray-200 px-3">
            <Search size={18} className="shrink-0 text-sub" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="시·도, 시·군·구, 읍·면·동 검색" aria-label="전국 행정구역 검색" className="min-w-0 flex-1 text-[16px] font-semibold outline-none placeholder:font-semibold placeholder:text-sub" />
          </div>
          <p className="mt-4 text-[15px] font-extrabold text-ink">읍·면·동</p>
          {results.length ? <ul className="mt-2 divide-y divide-line" aria-label="읍면동 목록">{results.map((region) => {
            const active = draftIds.includes(region.id);
            return <li key={region.id}><button type="button" onClick={() => pickFromSearch(region.id)} aria-pressed={active} className="flex min-h-14 w-full items-center gap-2 text-left"><MapPin size={18} className="shrink-0 text-brand" /><span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-extrabold text-ink">{region.label}</span><span className="block truncate text-[13px] font-semibold text-sub">{region.detail}</span></span>{active ? <Check size={17} className="text-brand" /> : null}</button></li>;
          })}</ul> : <p className="py-8 text-center text-[15px] font-bold text-sub">검색 결과가 없어요.</p>}
          {!single && selectedGu ? <button type="button" aria-pressed={wholeGu} onClick={() => { setWholeGu((value) => !value); setDraftIds([]); }} className="mt-3 min-h-12 w-full rounded-xl border border-line px-4 text-left text-[15px] font-bold text-ink">{wholeGu ? `${selectedGu} 전체 선택됨` : `${selectedGu} 전체 선택`}</button> : null}
          {limitNotice ? <p className="mt-3 text-[14px] font-bold text-brand">{limitNotice}</p> : null}
          <p className="mt-4 text-[14px] font-bold text-sub">{summary}</p>
          {recent.length ? <div className="mt-4"><div className="flex items-center justify-between"><p className="text-[15px] font-extrabold text-ink">최근 검색</p><button type="button" onClick={() => { setRecent([]); recentRegionsMemory = []; }} className="text-[14px] font-bold text-sub">전체 삭제</button></div><div className="mt-2 flex flex-wrap gap-1.5">{recent.map((id) => { const region = REGIONS.find((region) => region.id === id); return region ? <button key={id} type="button" onClick={() => pickFromSearch(id)} className="rounded-full bg-soft px-3 py-2 text-[14px] font-bold text-sub">{region.label}</button> : null; })}</div></div> : null}
        </div>
        <div className="shrink-0 px-4 pb-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}><button type="button" onClick={apply} className="flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white">설정 완료</button></div>
      </div>
    </div>
  );
}
