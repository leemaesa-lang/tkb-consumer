import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { ADMINISTRATIVE_DONGS } from '../data/administrativeRegions';
import type { Region, RegionId, RegionSelection } from '../data/types';

interface Props {
  open: boolean;
  selection: RegionSelection;
  regions?: Region[];
  catalogState?: 'idle' | 'loading' | 'loaded' | 'error';
  single?: boolean;
  onClose: () => void;
  onApply: (selection: RegionSelection) => void;
  onPickRecent?: (regionId: RegionId) => void;
}

let recentRegionsMemory: RegionId[] = [];
const guKey = (sido: string, sigungu: string) => sigungu || (sido === '세종특별자치시' ? '세종특별자치시' : '');
const normalize = (value: string) => value.trim().toLocaleLowerCase('ko');
const emptyRegion: Region = { id: '', label: '', detail: '', code: '', sido: '', sigungu: '', dong: '' };
const localRegionOptions: Region[] = ADMINISTRATIVE_DONGS
  .filter((region) => /^\d{10}$/.test(region.id))
  .map((region) => ({ ...region, level: 3 }));

type BoundaryPoint = [number, number];
type BoundaryGeometry =
  | { type: 'Polygon'; coordinates: BoundaryPoint[][] }
  | { type: 'MultiPolygon'; coordinates: BoundaryPoint[][][] };
interface BoundaryFeature {
  code: string;
  geometry: BoundaryGeometry;
}

export default function RegionPanel({
  open,
  selection,
  regions = [],
  single = false,
  onClose,
  onApply,
  onPickRecent,
}: Props) {
  // The regionCode remains the id and coupon code. Only level-3 rows are selectable leaves.
  const selectableRegions = useMemo(() => {
    const source = regions.length > 0 ? regions : localRegionOptions;
    return source.filter((region) => region.level === 3);
  }, [regions]);
  const sidoOptions = useMemo(() => [...new Set(selectableRegions.map((region) => region.sido))].sort((a, b) => a.localeCompare(b, 'ko')), [selectableRegions]);
  const initialRegion = selectableRegions.find((region) => region.id === selection.regionIds[0]) ?? selectableRegions[0] ?? emptyRegion;
  const [draftIds, setDraftIds] = useState<RegionId[]>(selection.wholeGu ? [] : selection.regionIds);
  const [wholeGu, setWholeGu] = useState(selection.wholeGu);
  const [query, setQuery] = useState('');
  const [selectedSido, setSelectedSido] = useState(initialRegion.sido);
  const [selectedGu, setSelectedGu] = useState(guKey(initialRegion.sido, initialRegion.sigungu));
  const [pickerOpen, setPickerOpen] = useState<'SIDO' | 'GU' | null>(null);
  const [recent, setRecent] = useState<RegionId[]>([]);
  const [limitNotice, setLimitNotice] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [boundaryFeatures, setBoundaryFeatures] = useState<BoundaryFeature[]>([]);

  const regionsFor = (sido: string, gu: string) => selectableRegions.filter((region) => region.sido === sido && guKey(region.sido, region.sigungu) === gu);
  const regionById = (id: RegionId) => selectableRegions.find((region) => region.id === id);

  useEffect(() => {
    if (!open) return;
    const chosen = regionById(selection.regionIds[0]) ?? selectableRegions[0] ?? emptyRegion;
    setDraftIds(selection.wholeGu ? [] : selection.regionIds.filter((id) => selectableRegions.some((region) => region.id === id)));
    setWholeGu(selection.wholeGu);
    setQuery('');
    setPickerOpen(null);
    setMapOpen(false);
    setSelectedSido(chosen.sido);
    setSelectedGu(guKey(chosen.sido, chosen.sigungu));
    setLimitNotice('');
    setRecent(recentRegionsMemory.filter((id) => selectableRegions.some((region) => region.id === id)).slice(0, 6));
  // regionById is derived from the current selectable catalog.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selection.regionIds, selection.wholeGu, selectableRegions]);

  const sigunguOptions = useMemo(
    () => [...new Set(selectableRegions.filter((region) => region.sido === selectedSido).map((region) => guKey(region.sido, region.sigungu)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko')),
    [selectableRegions, selectedSido],
  );
  const dongOptions = useMemo(() => regionsFor(selectedSido, selectedGu), [selectableRegions, selectedSido, selectedGu]);
  const boundaryBucket = dongOptions[0]?.id.slice(0, 2) ?? '';
  useEffect(() => {
    if (!open || !mapOpen || !/^\d{2}$/.test(boundaryBucket)) return;
    const controller = new AbortController();
    const regionIds = new Set(dongOptions.map((region) => region.id));
    fetch(`/data/administrative-boundaries/2026-07-01/${boundaryBucket}.json`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ features?: BoundaryFeature[] }> : null)
      .then((data) => setBoundaryFeatures((data?.features ?? []).filter((feature) => regionIds.has(feature.code))))
      .catch(() => { if (!controller.signal.aborted) setBoundaryFeatures([]); });
    return () => controller.abort();
  }, [open, mapOpen, boundaryBucket, dongOptions]);
  const results = useMemo(() => {
    const q = normalize(query);
    if (!q) return dongOptions;
    return selectableRegions.filter((region) => normalize(`${region.sido} ${region.sigungu} ${region.dong} ${region.label}`).includes(q)).slice(0, 40);
  }, [query, dongOptions, selectableRegions]);
  const selectedRegions = useMemo(() => draftIds.map(regionById).filter((region): region is Region => region !== undefined), [draftIds, selectableRegions]);

  const toggle = (id: RegionId) => {
    const target = regionById(id);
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
    const current = draftIds.map(regionById).filter((region): region is Region => region !== undefined);
    if (current.length && current.some((region) => region.sido !== target.sido || guKey(region.sido, region.sigungu) !== guKey(target.sido, target.sigungu))) {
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
    const target = regionById(id);
    if (!target) return;
    const next = [id, ...recent.filter((value) => value !== id)].slice(0, 6);
    setRecent(next);
    recentRegionsMemory = next;
    onPickRecent?.(id);
    setSelectedSido(target.sido);
    setSelectedGu(guKey(target.sido, target.sigungu));
    setQuery('');
    setPickerOpen(null);
    setLimitNotice('');
    if (single) {
      setDraftIds([id]);
      setWholeGu(false);
      return;
    }
    const current = draftIds.map(regionById).filter((region): region is Region => region !== undefined);
    if (wholeGu || current.some((region) => region.sido !== target.sido || guKey(region.sido, region.sigungu) !== guKey(target.sido, target.sigungu))) {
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
    const firstGu = [...new Set(selectableRegions.filter((region) => region.sido === sido).map((region) => guKey(region.sido, region.sigungu)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko'))[0] ?? '';
    const firstDong = regionsFor(sido, firstGu)[0];
    setSelectedSido(sido);
    setSelectedGu(firstGu);
    setDraftIds(firstDong ? [firstDong.id] : []);
    setWholeGu(false);
    setQuery('');
    setPickerOpen(null);
    setLimitNotice('');
  };

  const selectGu = (gu: string) => {
    const firstDong = regionsFor(selectedSido, gu)[0];
    setSelectedGu(gu);
    setDraftIds(firstDong ? [firstDong.id] : []);
    setWholeGu(false);
    setQuery('');
    setPickerOpen(null);
    setLimitNotice('');
  };

  const apply = () => {
    const selected = regionsFor(selectedSido, selectedGu);
    const ids = wholeGu ? selected.map((region) => region.id) : draftIds.filter((id) => selectableRegions.some((region) => region.id === id));
    onApply({ regionIds: single ? ids.slice(0, 1) : ids, wholeGu });
    onClose();
  };

  const summary = wholeGu
    ? `${selectedSido} ${selectedGu} 전체`
    : draftIds.length
      ? draftIds.map((id) => regionById(id)?.label ?? id).join(' · ')
      : '';
  const showResults = results.length > 0;
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center" role="dialog" aria-modal="true" aria-label="지역 선택">
      <button type="button" aria-label="지역 선택 닫기" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <section className="animate-sheet relative flex max-h-[92dvh] min-h-[340px] w-full max-w-[430px] flex-col rounded-t-[22px] bg-white shadow-xl">
        <header className="flex shrink-0 items-center justify-between border-b border-line px-4 pb-3 pt-4">
          <h2 className="text-[18px] font-extrabold text-ink">지역 선택</h2>
          <button type="button" onClick={onClose} aria-label="지역 선택 닫기" className="flex h-10 w-10 items-center justify-center rounded-full bg-soft text-ink active:opacity-70"><X size={20} /></button>
        </header>
        <div className="smooth-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
          {selectableRegions.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <label className="mb-1.5 block text-[13px] font-bold text-sub" htmlFor="region-sido-button">시·도</label>
                  <button id="region-sido-button" type="button" aria-label="시·도 선택" aria-expanded={pickerOpen === 'SIDO'} onClick={() => setPickerOpen((current) => current === 'SIDO' ? null : 'SIDO')} className="flex min-h-[52px] w-full items-center gap-2 rounded-xl border border-line bg-white px-3 text-left active:bg-soft">
                    <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-ink">{selectedSido}</span><ChevronDown size={16} className="shrink-0 text-sub" />
                  </button>
                </div>
                <div className="min-w-0">
                  <label className="mb-1.5 block text-[13px] font-bold text-sub" htmlFor="region-gu-button">시·군·구</label>
                  <button id="region-gu-button" type="button" aria-label="시·군·구 선택" aria-expanded={pickerOpen === 'GU'} disabled={!sigunguOptions.length} onClick={() => setPickerOpen((current) => current === 'GU' ? null : 'GU')} className="flex min-h-[52px] w-full items-center gap-2 rounded-xl border border-line bg-white px-3 text-left active:bg-soft disabled:opacity-50">
                    <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-ink">{selectedGu || '시·군·구 선택'}</span><ChevronDown size={16} className="shrink-0 text-sub" />
                  </button>
                </div>
              </div>
              {pickerOpen === 'SIDO' ? <div className="no-scrollbar mt-2 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1.5" role="listbox" aria-label="시·도 목록">
                {sidoOptions.map((sido) => <button key={sido} type="button" role="option" aria-selected={selectedSido === sido} onClick={() => selectSido(sido)} className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-[14px] font-semibold text-sub hover:bg-soft"><span>{sido}</span>{selectedSido === sido ? <Check size={16} className="text-brand" /> : null}</button>)}
              </div> : null}
              {pickerOpen === 'GU' ? <div className="no-scrollbar mt-2 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1.5" role="listbox" aria-label="시·군·구 목록">
                {sigunguOptions.map((gu) => <button key={gu} type="button" role="option" aria-selected={selectedGu === gu} onClick={() => selectGu(gu)} className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-[14px] font-semibold text-sub hover:bg-soft"><span>{gu}</span>{selectedGu === gu ? <Check size={16} className="text-brand" /> : null}</button>)}
              </div> : null}
              <div className="mt-3 flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-3"><Search size={18} className="shrink-0 text-sub" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPickerOpen(null); setMapOpen(false); }} placeholder="시·도, 시·군·구, 읍·면·동 검색" aria-label="전국 행정구역 검색" className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold outline-none placeholder:font-semibold placeholder:text-sub" />{query ? <button type="button" onClick={() => setQuery('')} aria-label="검색어 지우기" className="flex h-8 w-8 items-center justify-center text-sub"><X size={16} /></button> : null}</div>
              <div className="mt-4 flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-ink">읍·면·동 선택</h3><button type="button" onClick={() => setMapOpen((value) => !value)} className="min-h-9 rounded-lg bg-soft px-3 text-[13px] font-bold text-sub">{mapOpen ? '목록에서 선택' : '지도에서 선택'}</button></div>
              {!single && selectedGu ? <button type="button" aria-pressed={wholeGu} onClick={() => { setWholeGu((value) => !value); setDraftIds([]); setLimitNotice(''); }} className="mt-2 flex min-h-11 w-full items-center gap-2 text-left"><span className={`flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-[4px] border ${wholeGu ? 'border-brand bg-brand text-white' : 'border-[#AEB4BA] bg-white'}`}>{wholeGu ? <Check size={14} strokeWidth={3} /> : null}</span><span className="text-[14px] font-semibold text-ink">{selectedGu} 전체</span></button> : null}
              {mapOpen ? <BoundaryMap features={boundaryFeatures} regions={dongOptions} selectedIds={wholeGu ? [] : draftIds} disabled={wholeGu} onSelect={toggle} /> : showResults ? <div className="mt-2 grid grid-cols-3 gap-2" aria-label="읍면동 목록">{results.map((region) => {
                const active = !wholeGu && draftIds.includes(region.id);
                return <button key={region.id} type="button" disabled={wholeGu} onClick={() => query ? pickFromSearch(region.id) : toggle(region.id)} aria-label={`${region.sido} ${region.sigungu} ${region.dong}`} aria-pressed={active} className={`flex min-h-[50px] min-w-0 flex-col items-center justify-center rounded-[10px] border px-1.5 py-1.5 text-center disabled:opacity-40 ${active ? 'border-brand bg-[#FFF4ED] text-brand' : 'border-line bg-[#F7F8F9] text-ink'}`}><span className="block w-full truncate text-[13px] font-bold leading-4">{region.label}</span>{query ? <span className="block w-full truncate text-[10px] font-medium leading-3 text-sub">{region.detail}</span> : null}{active ? <span className="mt-0.5 text-[10px] font-bold leading-3">선택됨</span> : null}</button>;
              })}</div> : null}
              {limitNotice ? <p role="status" className="mt-2 text-[13px] font-bold text-brand">{limitNotice}</p> : null}
              {selectedRegions.length || wholeGu ? <div className="mt-4 border-t border-line pt-3"><div className="flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-ink">선택한 지역</h3>{!wholeGu ? <span className="text-[12px] font-semibold text-sub">{selectedRegions.length}곳</span> : null}</div><div className="mt-2 flex flex-wrap gap-1.5">{wholeGu ? <span className="rounded-lg bg-[#FFF4ED] px-3 py-2 text-[13px] font-bold text-brand">{selectedGu} 전체</span> : selectedRegions.map((region) => <button key={region.id} type="button" onClick={() => { setDraftIds((previous) => previous.filter((id) => id !== region.id)); setLimitNotice(''); }} className="flex min-h-9 items-center gap-1 rounded-lg bg-[#FFF4ED] px-2.5 text-[13px] font-bold text-brand">{region.label}<X size={13} /></button>)}</div></div> : null}
              {recent.length ? <div className="mt-4 border-t border-line pt-3"><div className="flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-ink">최근 선택</h3><button type="button" onClick={() => { setRecent([]); recentRegionsMemory = []; }} className="min-h-9 text-[13px] font-bold text-sub">전체 삭제</button></div><div className="mt-1.5 flex flex-wrap gap-1.5">{recent.map((id) => { const region = regionById(id); return region ? <button key={id} type="button" onClick={() => pickFromSearch(id)} className="min-h-9 rounded-lg bg-soft px-2.5 text-[13px] font-semibold text-sub">{region.label}</button> : null; })}</div></div> : null}
            </>
          ) : null}
        </div>
        <footer className="shrink-0 border-t border-line bg-white px-4 pt-3" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}><div className="flex items-center justify-between gap-3">{summary ? <p className="min-w-0 truncate text-[13px] font-bold text-sub">{summary}</p> : <span className="min-w-0 flex-1" aria-hidden="true" />}<button type="button" onClick={apply} disabled={selectableRegions.length === 0} className="flex h-[50px] shrink-0 items-center justify-center rounded-xl bg-brand px-6 text-[16px] font-extrabold text-white active:opacity-90 disabled:opacity-50">설정 완료</button></div></footer>
      </section>
    </div>
  );
}

function boundaryRings(feature: BoundaryFeature): BoundaryPoint[][] {
  return feature.geometry.type === 'Polygon' ? feature.geometry.coordinates : feature.geometry.coordinates.flat();
}

function BoundaryMap({
  features,
  regions,
  selectedIds,
  disabled,
  onSelect,
}: {
  features: BoundaryFeature[];
  regions: Region[];
  selectedIds: RegionId[];
  disabled: boolean;
  onSelect: (id: RegionId) => void;
}) {
  const regionByCode = useMemo(() => new Map(regions.map((region) => [region.id, region])), [regions]);
  const projection = useMemo(() => {
    const points = features.flatMap((feature) => boundaryRings(feature).flat()).filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat));
    if (!points.length) return null;
    const meanLat = points.reduce((sum, [, lat]) => sum + lat, 0) / points.length;
    const longitudeScale = Math.cos((meanLat * Math.PI) / 180);
    const projected = points.map(([lng, lat]) => [lng * longitudeScale, lat] as const);
    const minX = Math.min(...projected.map(([x]) => x));
    const maxX = Math.max(...projected.map(([x]) => x));
    const minY = Math.min(...projected.map(([, y]) => y));
    const maxY = Math.max(...projected.map(([, y]) => y));
    const width = Math.max(maxX - minX, 0.00001);
    const height = Math.max(maxY - minY, 0.00001);
    const scale = Math.min(92 / width, 92 / height);
    const drawnWidth = width * scale;
    const drawnHeight = height * scale;
    return { minX, minY, scale, offsetX: (100 - drawnWidth) / 2, offsetY: (100 - drawnHeight) / 2, longitudeScale };
  }, [features]);
  const pathFor = (feature: BoundaryFeature) => {
    if (!projection) return '';
    return boundaryRings(feature).map((ring) => ring.map(([lng, lat], index) => {
      const x = projection.offsetX + (lng * projection.longitudeScale - projection.minX) * projection.scale;
      const y = 100 - (projection.offsetY + (lat - projection.minY) * projection.scale);
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`;
    }).join(' ') + ' Z').join(' ');
  };

  return (
    <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-[#F7F8F9] p-2">
      <svg viewBox="0 0 100 100" role="group" aria-label="행정동 경계 지도" className="h-[260px] w-full">
        {projection ? features.map((feature) => {
          const region = regionByCode.get(feature.code);
          if (!region) return null;
          const selected = selectedIds.includes(region.id);
          return (
            <path
              key={feature.code}
              d={pathFor(feature)}
              fill={selected ? '#FF6F0F' : '#FFFFFF'}
              fillOpacity={selected ? 0.72 : 0.96}
              stroke={selected ? '#E95F00' : '#94A3B8'}
              strokeWidth={selected ? 0.55 : 0.28}
              vectorEffect="non-scaling-stroke"
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-label={`${region.label}${selected ? ' 선택됨' : ''}`}
              aria-pressed={selected}
              aria-disabled={disabled}
              onClick={() => { if (!disabled) onSelect(region.id); }}
              onKeyDown={(event) => {
                if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault();
                  onSelect(region.id);
                }
              }}
              className={disabled ? 'cursor-default' : 'cursor-pointer focus:outline-none'}
            >
              <title>{region.label}</title>
            </path>
          );
        }) : null}
      </svg>
    </div>
  );
}
