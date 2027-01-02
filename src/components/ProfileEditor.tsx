import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, Check, MapPin, X } from 'lucide-react';
import type { Region } from '../data/types';
import { ApiError, consumerAuth, profileService } from '../services/api';

interface Props {
  open: boolean;
  nickname: string;
  photoDataUrl: string | null;
  extraPhotos: Array<string | null>;
  favoriteRegions: string[];
  regionCatalog: Region[];
  regionCatalogState: 'idle' | 'loading' | 'loaded' | 'error';
  onClose: () => void;
  onSave: (profile: {
    nickname: string;
    photoDataUrl: string | null;
    photoAction: 'unchanged' | 'upload' | 'delete';
    photoFile: Blob | null;
    extraPhotos: Array<string | null>;
    favoriteRegions: string[];
  }) => Promise<void>;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const DEFAULT_ICON = '/consumer-app-icon-192.png';

function readImage(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('사진을 읽지 못했어요.'));
    reader.onerror = () => reject(new Error('사진을 읽지 못했어요.'));
    reader.readAsDataURL(file);
  });
}

export default function ProfileEditor({
  open,
  nickname: savedNickname,
  photoDataUrl: savedPhoto,
  extraPhotos: savedExtraPhotos,
  favoriteRegions: savedRegions,
  regionCatalog,
  regionCatalogState,
  onClose,
  onSave,
}: Props) {
  const [nickname, setNickname] = useState(savedNickname);
  const [photo, setPhoto] = useState(savedPhoto);
  const [basePhoto, setBasePhoto] = useState(savedPhoto);
  const [photoFile, setPhotoFile] = useState<Blob | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [serverPhotoId, setServerPhotoId] = useState<string | null>(null);
  const [extraPhotos, setExtraPhotos] = useState<Array<string | null>>([null, null, null, null]);
  const [regions, setRegions] = useState<string[]>(savedRegions);
  const [regionPickerOpen, setRegionPickerOpen] = useState(false);
  const [regionDraft, setRegionDraft] = useState<string[]>(savedRegions);
  const [regionSearch, setRegionSearch] = useState('');
  const [error, setError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const loadSequenceRef = useRef(0);
  const mainInputRef = useRef<HTMLInputElement | null>(null);
  const extraInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const sequence = ++loadSequenceRef.current;
    if (!open) return () => { loadSequenceRef.current += 1; };
    setNickname(savedNickname);
    setPhoto(savedPhoto);
    setBasePhoto(savedPhoto);
    setPhotoFile(null);
    setPhotoChanged(false);
    setServerPhotoId(null);
    setExtraPhotos(Array.from({ length: 4 }, (_, index) => savedExtraPhotos[index] ?? null));
    setRegions(savedRegions);
    setError('');
    setSaving(false);
    setRegionPickerOpen(false);
    if (!consumerAuth.isAuthenticated()) {
      setSyncMessage('로그인이 필요해 서버 프로필을 불러올 수 없어요. 현재 입력은 저장되지 않은 상태로 편집할 수 있어요.');
      return () => { loadSequenceRef.current += 1; };
    }

    setSyncMessage('서버 프로필을 불러오는 중…');
    void profileService.getProfile().then(async (profile) => {
      let remotePhoto = savedPhoto;
      let photoLoadFailed = false;
      if (profile.profilePhotoId) {
        remotePhoto = null;
        try {
          remotePhoto = await readImage(await profileService.getProfilePhoto());
        } catch {
          photoLoadFailed = true;
        }
      } else {
        remotePhoto = null;
      }
      if (sequence !== loadSequenceRef.current) return;
      setNickname(profile.nickname);
      setRegions(profile.favoriteRegions.slice(0, 5));
      setServerPhotoId(profile.profilePhotoId);
      setPhoto(remotePhoto);
      setBasePhoto(remotePhoto);
      setSyncMessage(photoLoadFailed
        ? '프로필은 불러왔지만 사진을 가져오지 못했어요. 변경사항은 저장하기 전까지 전송되지 않습니다.'
        : '프로필을 불러왔어요. 변경사항은 저장하기 전까지 전송되지 않습니다.');
    }).catch((loadError: unknown) => {
      if (sequence !== loadSequenceRef.current) return;
      setSyncMessage(loadError instanceof ApiError && loadError.status === 401
        ? '로그인 상태를 확인할 수 없어 서버 프로필을 불러오지 못했어요. 현재 입력은 저장되지 않았습니다.'
        : '서버 프로필을 불러오지 못했어요. 현재 값은 서버와 동기화되지 않은 상태로 편집할 수 있어요.');
    });
    return () => { loadSequenceRef.current += 1; };
  }, [open, savedNickname, savedPhoto, savedExtraPhotos, savedRegions]);

  const filteredRegions = useMemo(() => {
    const query = regionSearch.trim().toLowerCase();
    if (!query) return [];
    return regionCatalog.filter((region) => `${region.sido} ${region.sigungu} ${region.dong} ${region.label} ${region.detail}`.toLowerCase().includes(query)).slice(0, 40);
  }, [regionCatalog, regionSearch]);
  const regionsByCode = useMemo(() => new Map(regionCatalog.map((region) => [region.code, region])), [regionCatalog]);

  if (!open) return null;

  const loadImage = async (file: File | undefined, apply: (dataUrl: string) => void) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase())) {
      setError('JPEG, PNG, WebP 이미지 파일만 선택할 수 있어요.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('사진은 5메가바이트 이하만 선택할 수 있어요.');
      return;
    }
    try {
      const dataUrl = await readImage(file);
      apply(dataUrl);
      setError('');
    } catch {
      setError('사진을 불러오지 못했어요. 다시 선택해 주세요.');
    }
  };

  const toggleRegion = (regionCode: string) => {
    setRegionDraft((current) => {
      if (current.includes(regionCode)) return current.filter((item) => item !== regionCode);
      if (current.length >= 5) return current;
      return [...current, regionCode];
    });
  };

  const save = async () => {
    const cleanNickname = nickname.trim();
    const length = Array.from(cleanNickname).length;
    if (length < 2 || length > 20) {
      setError('닉네임은 공백을 제외하고 2~20자로 입력해 주세요.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        nickname: cleanNickname,
        photoDataUrl: photo,
        photoAction: photoChanged ? (photoFile ? 'upload' : serverPhotoId ? 'delete' : 'unchanged') : 'unchanged',
        photoFile,
        extraPhotos: Array.from({ length: 4 }, (_, index) => extraPhotos[index] ?? null),
        favoriteRegions: regions,
      });
    } catch (saveError) {
      setError(saveError instanceof ApiError && saveError.status === 401
        ? '로그인이 필요해 프로필을 저장하지 못했어요. 변경사항은 저장되지 않았습니다.'
        : '프로필을 서버에 저장하지 못했어요. 변경사항은 저장되지 않았습니다. 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="absolute inset-0 z-[100] flex flex-col bg-[#101318] text-white" aria-label="프로필 편집 화면">
      <header className="shrink-0 border-b border-white/10 px-4 pb-4 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} aria-label="이전 화면으로" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white active:bg-white/10">
            <ArrowLeft size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-extrabold tracking-wide text-[#FF9A57]">팅커벨</p>
            <h1 className="mt-0.5 text-[20px] font-extrabold leading-tight">내 프로필</h1>
            <p className="mt-1 text-[14px] font-semibold text-white/65">프로필 설정</p>
          </div>
        </div>
      </header>

      <div className="smooth-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-5">
        <section aria-labelledby="profile-photo-title">
          <h2 id="profile-photo-title" className="text-[16px] font-extrabold">프로필 사진</h2>
          <div className="mt-4 flex items-start gap-4">
            <div className="relative shrink-0">
                <button type="button" onClick={() => mainInputRef.current?.click()} aria-label="대표 사진 선택" className="flex h-[92px] w-[92px] items-center justify-center overflow-hidden rounded-full bg-[#242932] ring-2 ring-white/15">
                <img src={photo ?? DEFAULT_ICON} alt="대표 사진 미리보기" className="h-full w-full object-cover" />
                <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#FF6F0F] text-white"><Camera size={16} /></span>
              </button>
              {photoChanged ? (
                <button type="button" aria-label="대표 사진 변경 취소" onClick={() => { setPhoto(basePhoto); setPhotoFile(null); setPhotoChanged(false); }} className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#343A44] text-white ring-1 ring-white/20">
                  <X size={15} />
                </button>
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-extrabold">대표 사진</p>
              <p className="mt-1 text-[13px] font-semibold leading-relaxed text-white/65">저장 전에 미리 확인할 수 있어요. JPEG·PNG·WebP, 5메가바이트 이하</p>
              <input ref={mainInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="대표 사진 파일 선택" onChange={(event) => { const file = event.target.files?.[0]; void loadImage(file, (value) => { setPhoto(value); setPhotoFile(file ?? null); setPhotoChanged(true); }); event.currentTarget.value = ''; }} />
              {photo && !photoChanged ? <button type="button" onClick={() => { setPhoto(null); setPhotoFile(null); setPhotoChanged(true); }} className="mt-2 text-[13px] font-bold text-[#FFB28A]">대표 사진 삭제</button> : null}
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-[15px] font-extrabold">추가 사진 <span className="font-semibold text-white/55">최대 4장</span></h3>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {extraPhotos.map((image, index) => (
                <div key={index} className="relative aspect-square min-w-0">
                  <button type="button" onClick={() => extraInputRefs.current[index]?.click()} aria-label={`추가 사진 ${index + 1} ${image ? '바꾸기' : '넣기'}`} className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#20242B] ring-1 ring-white/10 active:bg-[#2B3039]">
                    {image ? <img src={image} alt={`추가 사진 ${index + 1}`} className="h-full w-full object-cover" /> : <Camera size={21} className="text-white/60" />}
                  </button>
                  {image ? (
                    <button type="button" aria-label={`추가 사진 ${index + 1} 삭제`} onClick={() => setExtraPhotos((current) => current.map((value, itemIndex) => itemIndex === index ? null : value))} className="absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#343A44] text-white ring-1 ring-white/20">
                      <X size={14} />
                    </button>
                  ) : null}
                  <input ref={(element) => { extraInputRefs.current[index] = element; }} type="file" accept="image/*" className="hidden" aria-label={`추가 사진 ${index + 1} 파일 선택`} onChange={(event) => { void loadImage(event.target.files?.[0], (value) => setExtraPhotos((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))); event.currentTarget.value = ''; }} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[13px] font-semibold text-white/55">추가 사진도 이미지 파일, 각 5메가바이트 이하</p>
            <p className="mt-1 text-[12px] font-semibold text-white/45">추가 사진은 현재 서버 저장 대상이 아니며 서버로 전송되지 않아요.</p>
          </div>
        </section>

        <section className="mt-7 border-t border-white/10 pt-5">
          <label htmlFor="profile-nickname" className="text-[16px] font-extrabold">닉네임</label>
          <input id="profile-nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength={40} placeholder="닉네임을 입력해 주세요" className="mt-3 h-12 w-full rounded-xl border border-white/10 bg-[#20242B] px-4 text-[16px] font-bold text-white outline-none placeholder:text-white/40 focus:border-[#FF8B43]" />
          <p className="mt-2 text-[13px] font-semibold text-white/55">저장할 때 앞뒤 공백을 정리해요. 2~20자</p>
        </section>

        <section className="mt-7 border-t border-white/10 pt-5">
          <div className="flex items-center justify-between gap-2">
            <div>
            <h2 className="text-[16px] font-extrabold">프로필 관심 지역</h2>
              <p className="mt-1 text-[13px] font-semibold text-white/55">쿠폰 탐색 지역과 별도로 관리해요.</p>
            </div>
            <span className="shrink-0 text-[14px] font-extrabold text-white/75">{regions.length}/5</span>
          </div>
          <button type="button" onClick={() => { setRegionDraft(regions); setRegionSearch(''); setRegionPickerOpen(true); }} className="mt-3 flex min-h-12 w-full items-center justify-between rounded-xl bg-[#20242B] px-4 text-left ring-1 ring-white/10">
            <span className="flex items-center gap-2 text-[15px] font-bold text-white"><MapPin size={17} className="text-[#FF9A57]" /> 지역 선택</span>
            <span className="text-[14px] font-bold text-white/65">{regions.length ? '선택 편집' : '선택 안 함'}</span>
          </button>
          {regions.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {regions.map((region) => (
                <span key={region} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-[#20242B] px-2.5 py-2 text-[13px] font-bold text-white/85">
                  <span className="max-w-[220px] truncate">{regionsByCode.get(region)?.label ?? region}</span>
                  <button type="button" aria-label={`${regionsByCode.get(region)?.label ?? region} 관심 지역 제거`} onClick={() => setRegions((current) => current.filter((item) => item !== region))} className="flex h-5 w-5 shrink-0 items-center justify-center text-white/60"><X size={13} /></button>
                </span>
              ))}
            </div>
          ) : null}
        </section>

        {syncMessage ? <p role="status" className="mt-5 rounded-xl bg-white/10 px-4 py-3 text-[14px] font-bold text-white/80">{syncMessage}</p> : null}
        {error ? <p role="alert" className="mt-3 rounded-xl bg-[#512B2B] px-4 py-3 text-[14px] font-bold text-[#FFD9D9]">{error}</p> : null}
      </div>

      <footer className="shrink-0 border-t border-white/10 bg-[#101318] px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
        <button type="button" disabled={saving} onClick={save} className="flex h-[54px] w-full items-center justify-center rounded-xl bg-[#FF6F0F] text-[17px] font-extrabold text-white disabled:opacity-60">
          {saving ? '저장 중…' : '저장하기'}
        </button>
      </footer>

      {regionPickerOpen ? (
        <div className="absolute inset-0 z-[110] flex flex-col bg-[#101318]" aria-label="관심 지역 선택">
          <header className="shrink-0 border-b border-white/10 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+10px)]">
            <div className="flex items-center gap-3">
              <button type="button" aria-label="지역 선택 닫기" onClick={() => setRegionPickerOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-white active:bg-white/10"><ArrowLeft size={22} /></button>
              <div className="flex-1">
                <h2 className="text-[19px] font-extrabold">관심 지역 선택</h2>
                <p className="mt-1 text-[13px] font-semibold text-white/55">{regionDraft.length}/5곳 선택</p>
              </div>
            </div>
          <input value={regionSearch} onChange={(event) => setRegionSearch(event.target.value)} placeholder="시·도, 구, 동 검색" className="mt-3 h-11 w-full rounded-xl border border-white/10 bg-[#20242B] px-4 text-[15px] font-bold text-white outline-none placeholder:text-white/40 focus:border-[#FF8B43]" />
          </header>
          <div className="smooth-scroll min-h-0 flex-1 overflow-y-auto px-4 py-2">
            {regionCatalogState === 'loaded' && regionSearch.trim() ? filteredRegions.map((region) => {
              const selected = regionDraft.includes(region.code);
              return (
                <button key={region.code} type="button" onClick={() => toggleRegion(region.code)} aria-pressed={selected} className="flex min-h-[58px] w-full items-center justify-between border-b border-white/10 text-left">
                  <span>
                    <span className="block text-[15px] font-extrabold text-white">{region.label}</span>
                    <span className="mt-1 block text-[12px] font-semibold text-white/50">{region.detail} · {region.code}</span>
                  </span>
                  {selected ? <Check size={19} className="text-[#FF9A57]" /> : null}
                </button>
              );
            }) : null}
          </div>
          <footer className="shrink-0 border-t border-white/10 px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
            <button type="button" onClick={() => { setRegions(regionDraft); setRegionPickerOpen(false); }} className="flex h-[52px] w-full items-center justify-center rounded-xl bg-[#FF6F0F] text-[17px] font-extrabold text-white">관심 지역 적용</button>
          </footer>
        </div>
      ) : null}
    </section>
  );
}
