import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronLeft, Users } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import CouponCard from '../components/CouponCard';
import RegionPanel from '../components/RegionPanel';
import { ThumbImage } from '../components/CategoryIcon';
import { CATEGORIES, REGIONS } from '../data/mockData';
import type { Coupon, Experience } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { communityActions, couponActions, experienceActions, filterActions, regionActions } from '../services/actions';
import { regionalFeedMatchesRegion } from '../services/coupon-region';
import { ddayLabel } from '../utils/format';

interface Props {
  onOpenChat?: (roomId: string) => void;
  onOpenCoupon: (coupon: Coupon) => void;
  onOpenMedia?: (coupon: Coupon) => void;
  onClaim: (coupon: Coupon) => Promise<boolean>;
}

function nextDays(count: number) {
  const days: Array<{ key: string; label: string; sub: string }> = [];
  const weekday = ['일', '월', '화', '수', '목', '금', '토'];
  const now = new Date();
  for (let i = 1; i <= count; i += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    days.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      sub: weekday[d.getDay()],
    });
  }
  return days;
}

function timeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 9; h <= 21; h += 1) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    if (h < 21) slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  return slots;
}

export default function ExperienceScreen({ onOpenChat, onOpenCoupon, onOpenMedia, onClaim }: Props) {
  const state = useAppStore();
  const { regionSelection, region, categoryId, subCategory: sub, appliedIds, experiences: EXPERIENCES, jobs: JOBS, likedIds, wallet, jobAppliedIds, cancelledJobIds } = state;
  const [feedTab, setFeedTab] = useState<'experience' | 'jobs'>('experience');
  const [selected, setSelected] = useState<Experience | null>(null);
  const [step, setStep] = useState(0);
  const [channel, setChannel] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [done, setDone] = useState(false);
  const [targetRegionOpen, setTargetRegionOpen] = useState(false);
  const targetRegionLabel = regionSelection.wholeGu
    ? `${region.sigungu || region.sido} 전체`
    : regionSelection.regionIds.length
      ? regionSelection.regionIds.map((id) => REGIONS.find((r) => r.id === id)?.label ?? id).join(' · ')
      : '동네 선택';

  const days = useMemo(() => nextDays(14), []);
  const times = useMemo(() => timeSlots(), []);
  const activeCategory = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];

  const filtered = useMemo(() => {
    return EXPERIENCES.filter((exp) => {
      if (!regionalFeedMatchesRegion(exp.regionCodes, regionSelection.regionIds)) return false;
      if (categoryId !== 'all' && exp.categoryId !== categoryId) return false;
      if (sub && exp.subCategory !== sub) return false;
      return true;
    }).sort((a, b) => (a.dday ?? Number.POSITIVE_INFINITY) - (b.dday ?? Number.POSITIVE_INFINITY));
  }, [categoryId, sub, EXPERIENCES, regionSelection.regionIds]);

  const filteredJobs = useMemo(() => JOBS.filter((job) =>
    job.isJob && regionalFeedMatchesRegion(job.regionCodes, regionSelection.regionIds) &&
    (categoryId === 'all' || job.categoryId === categoryId) &&
    (!sub || job.subCategory === sub),
  ), [JOBS, regionSelection.regionIds, categoryId, sub]);

  const openDetail = (exp: Experience) => {
    setSelected(exp);
    setStep(0);
    setChannel('');
    setDate('');
    setTime('');
    setMessage('');
    setPhone('');
    setAgreed(false);
    setDone(false);
  };

  const close = () => {
    setSelected(null);
    setStep(0);
    setDone(false);
  };

  const submit = () => {
    if (!selected) return;
    experienceActions.apply(selected.id);
    setDone(true);
  };

  const stepValid =
    step === 0 ||
    (step === 1 && Boolean(channel)) ||
    (step === 2 && Boolean(date && time)) ||
    (step === 3 && Boolean(phone.trim().length >= 9 && agreed && message.trim().length > 0));

  return (
    <div className="pb-8">
      <section className="bg-white px-4 pb-3 pt-3">
        <button
          type="button"
          onClick={() => setTargetRegionOpen(true)}
          aria-label="체험단 타겟 검색 지역 선택"
          className="mb-2 flex items-center gap-1 py-1 text-left active:opacity-70"
        >
          <span className="text-[16px] font-extrabold leading-[1.2] text-ink">{targetRegionLabel}</span>
          <ChevronDown size={15} className="shrink-0 text-ink" />
        </button>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => filterActions.setCategory(cat.id)}
              aria-pressed={categoryId === cat.id}
              className={`flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[15px] font-bold leading-[1.2] ${
                categoryId === cat.id ? 'border-[#F97316] bg-[#FFF7ED] text-[#C2410C]' : 'border-line bg-[#F7F7F7] font-semibold text-[#4B5563]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        {categoryId !== 'all' ? (
        <div className="no-scrollbar mb-1 mt-1 flex gap-1.5 overflow-x-auto pb-2">
          {activeCategory.subs.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => filterActions.setSubCategory(sub === chip ? null : chip)}
              aria-pressed={sub === chip}
              className={`flex min-h-[29px] shrink-0 items-center justify-center rounded-full border px-2.5 py-1 text-[14px] font-bold leading-[1.2] ${
                sub === chip ? 'border-[#111827] bg-[#111827] text-white' : 'border-line bg-white font-semibold text-[#4B5563]'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
        ) : null}
      </section>

      <div className="sticky top-0 z-20 grid grid-cols-2 border-b border-line bg-white" role="tablist" aria-label="체험단 및 알바 공고">
        <button
          id="experience-tab"
          type="button"
          role="tab"
          aria-controls="experience-feed"
          aria-selected={feedTab === 'experience'}
          onClick={() => setFeedTab('experience')}
          className={`min-h-11 border-b-2 text-[14px] ${feedTab === 'experience' ? 'border-ink font-extrabold text-ink' : 'border-transparent font-semibold text-sub'}`}
        >
          체험단
        </button>
        <button
          id="jobs-tab"
          type="button"
          role="tab"
          aria-controls="experience-feed"
          aria-selected={feedTab === 'jobs'}
          onClick={() => setFeedTab('jobs')}
          className={`min-h-11 border-b-2 text-[14px] ${feedTab === 'jobs' ? 'border-ink font-extrabold text-ink' : 'border-transparent font-semibold text-sub'}`}
        >
          알바
        </button>
      </div>

      <section className="bg-white" role="tabpanel" id="experience-feed" aria-labelledby={feedTab === 'jobs' ? 'jobs-tab' : 'experience-tab'}>
        {feedTab === 'jobs' ? (
          filteredJobs.length > 0 ? (
            <ul className="bg-white">
              {filteredJobs.map((job) => (
                <li key={job.id}>
                  <CouponCard
                    coupon={job}
                    liked={likedIds.includes(job.id)}
                    owned={wallet.some((item) => item.id === job.id)}
                    jobApplied={jobAppliedIds.includes(job.id)}
                    jobCancelled={cancelledJobIds.includes(job.id)}
                    onToggleLike={couponActions.toggleLike}
                    onOpen={onOpenCoupon}
                    onOpenMedia={onOpenMedia}
                    onClaim={onClaim}
                    onApplyJob={(item) => couponActions.applyJob(item.id)}
                    onCancelJob={(item) => couponActions.cancelJob(item.id)}
                  />
                </li>
              ))}
            </ul>
          ) : null
        ) : (
          <>
        {filtered.length > 0 ? (
          <ul className="bg-white">
            {filtered.map((exp) => {
              const applied = appliedIds.includes(exp.id);
              return (
                <li key={exp.id}>
                  <button
                    type="button"
                    onClick={() => openDetail(exp)}
                    className="flex w-full gap-3 border-b border-line bg-white px-4 py-3 text-left"
                  >
                    <span className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]">
                      <ThumbImage categoryId={exp.categoryId} subCategory={exp.subCategory} bg={exp.thumbBg} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate text-[17px] font-extrabold text-ink">{exp.storeName}</span>
                        {exp.dday !== undefined ? <span className="shrink-0 rounded-lg bg-soft px-1.5 py-1 text-[13px] font-extrabold leading-none text-sub">{ddayLabel(exp.dday)}</span> : null}
                      </span>
                      <span className="mt-0.5 block truncate text-[16px] font-semibold text-gray-800">{exp.title}</span>
                      <span className="mt-0.5 block truncate text-[15px] font-semibold text-sub">{exp.benefit}</span>
                      <span className="mt-1.5 flex items-center gap-2 text-[14px] font-semibold text-sub">
                        <span>{exp.regionLabel}</span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} /> 모집 {exp.recruitCount}명 · 지원 {exp.applicantCount}명
                        </span>
                      </span>
                      <span className="mt-2 flex items-center justify-between gap-1.5">
                        <span className={`text-[14px] font-extrabold ${applied ? 'text-sub' : 'text-brand'}`}>
                          {applied ? '지원 완료' : '지원하기'}
                        </span>
                        <span className="inline-flex min-h-[30px] items-center rounded-md border border-line bg-white px-2.5 py-1 text-[14px] font-semibold text-ink">
                          상세 보기
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
          </>
        )}
      </section>

      <BottomSheet open={Boolean(selected)} onClose={close} widthClass="max-w-[350px]">
        {selected ? (
          done ? (
            <div className="flex flex-col items-center px-6 pb-8 pt-10 text-center">
              <CheckCircle2 size={64} className="text-brand" />
              <h3 className="mt-4 text-[22px] font-extrabold text-ink">신청이 완료됐어요!</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-sub">
                {selected.storeName} 체험단 ({channel}) · {date} {time}
                <br />
                선정 시 입력하신 전화번호로 안내드릴게요.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const roomId = communityActions.ensureExperienceChat(selected);
                    close();
                    onOpenChat?.(roomId);
                  }}
                  className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub"
                >
                  1:1 채팅 문의
                </button>
                <button type="button" onClick={close} className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white">
                  확인
                </button>
              </div>
            </div>
          ) : step === 0 ? (
            <div className="px-5 pb-6 pt-2">
              <div className="flex h-[176px] items-center justify-center rounded-2xl" style={{ backgroundColor: selected.thumbBg }}>
                <ThumbImage categoryId={selected.categoryId} subCategory={selected.subCategory} bg={selected.thumbBg} />
              </div>
              <h3 className="mt-4 text-[22px] font-extrabold text-ink">{selected.title}</h3>
              <p className="mt-1 text-[15px] font-semibold text-sub">
                {selected.regionLabel} · 평점 {selected.rating.toFixed(1)} ({selected.reviewCount}){selected.dday !== undefined ? ` · ${ddayLabel(selected.dday)}` : ''}
              </p>
              <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">{selected.description}</p>
              <div className="mt-3 flex items-center gap-2 text-[15px] font-semibold text-sub">
                <Users size={15} /> 모집 {selected.recruitCount}명 · 현재 지원 {selected.applicantCount}명
              </div>
              {appliedIds.includes(selected.id) ? (
                <div className="mt-5 space-y-2">
                  <p className="text-center text-[16px] font-extrabold text-brand">이미 지원했어요</p>
                  <button
                    type="button"
                    onClick={() => {
                      experienceActions.cancel(selected.id);
                      close();
                    }}
                    className="flex h-[52px] w-full items-center justify-center rounded-xl bg-soft text-[17px] font-extrabold text-sub"
                  >
                    지원 취소하기
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="mt-5 flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white"
                >
                  지원하기
                </button>
              )}
            </div>
          ) : (
            <div className="px-5 pb-6 pt-1">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(step === 1 ? 0 : step - 1)}
                  aria-label="뒤로"
                  className="flex h-11 w-11 items-center justify-center rounded-full active:bg-gray-100"
                >
                  <ChevronLeft size={22} />
                </button>
                <span className="text-[15px] font-extrabold text-sub">{step} / 3단계</span>
                <span className="h-11 w-11" />
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full bg-brand transition-all" style={{ width: `${(step / 3) * 100}%` }} />
              </div>

              {step === 1 ? (
                <div className="mt-5">
                  <h3 className="text-[20px] font-extrabold text-ink">운영 채널을 선택해 주세요</h3>
                  <p className="mt-1 text-[15px] font-semibold text-sub">{selected.title} · {selected.storeName}</p>
                  <div className="mt-4 space-y-2">
                    {selected.channels.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChannel(ch)}
                        className={`flex h-[52px] w-full items-center justify-between rounded-2xl border px-4 text-[17px] font-extrabold ${
                          channel === ch ? 'border-brand bg-brand-light text-brand' : 'border-gray-200 text-gray-700'
                        }`}
                      >
                        {ch}으로 리뷰하기
                        {channel === ch ? <CheckCircle2 size={20} /> : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="mt-5">
                  <h3 className="text-[20px] font-extrabold text-ink">방문 일정을 선택해 주세요</h3>
                  <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                    {days.map((day) => (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => setDate(day.key)}
                        className={`flex h-[58px] w-[58px] shrink-0 flex-col items-center justify-center rounded-2xl border text-[14px] ${
                          date === day.key ? 'border-brand bg-brand text-white' : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        <span className="opacity-80">{day.sub}</span>
                        <span className="font-extrabold">{day.label}</span>
                      </button>
                    ))}
                  </div>
                  <h4 className="mt-4 text-[17px] font-extrabold text-ink">시간 (30분 간격)</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {times.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTime(slot)}
                        className={`h-10 rounded-xl px-3.5 text-[16px] font-extrabold ${time === slot ? 'bg-brand text-white' : 'bg-gray-100 text-gray-700'}`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="mt-5">
                  <h3 className="text-[20px] font-extrabold text-ink">지원 각오를 적어 주세요</h3>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 80))}
                    placeholder="왜 이 체험단에 지원하고 싶은지 적어 주세요."
                    rows={3}
                    className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <p className="mt-1 text-right text-[14px] font-semibold text-sub">{message.length} / 80자</p>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="tel"
                    placeholder="전화번호 (010-0000-0000)"
                    className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-2.5 text-[15px] leading-relaxed font-extrabold text-gray-800">
                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF6F0F]" />
                    체험단 선정 안내를 위해 전화번호를 제공하는 데 동의합니다.
                  </label>
                </div>
              ) : null}

              <button
                type="button"
                disabled={!stepValid}
                onClick={() => {
                  if (step < 3) setStep(step + 1);
                  else submit();
                }}
                className={`mt-5 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${stepValid ? 'bg-brand' : 'bg-gray-300'}`}
              >
                {step === 3 ? '신청하기' : '다음'}
              </button>
              {step === 1 && !channel ? (
                <p className="mt-2 text-center text-[15px] font-extrabold text-sub">채널을 선택하면 다음 단계로 넘어갑니다.</p>
              ) : null}
            </div>
          )
        ) : null}
      </BottomSheet>

      <RegionPanel
        open={targetRegionOpen}
        single
        regions={state.regions}
        catalogState={state.regionCatalogState}
        selection={{ regionIds: regionSelection.regionIds.slice(0, 1), wholeGu: false }}
        onClose={() => setTargetRegionOpen(false)}
        onApply={(sel) => {
          regionActions.setExperienceRegion(sel.regionIds[0] ?? null);
          regionActions.setRegionSelection(sel);
        }}
      />
    </div>
  );
}
