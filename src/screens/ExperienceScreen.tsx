import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, Users } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { CategoryLineIcon, ThumbImage } from '../components/CategoryIcon';
import { CATEGORIES, EXPERIENCES } from '../data/mockData';
import type { Experience, Region } from '../data/types';
import { ddayLabel } from '../utils/format';

interface Props {
  region: Region;
  appliedIds: Set<string>;
  onApply: (id: string) => void;
  onToast: (message: string) => void;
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

export default function ExperienceScreen({ region, appliedIds, onApply, onToast }: Props) {
  const [categoryId, setCategoryId] = useState('all');
  const [sub, setSub] = useState<string | null>(null);
  const [selected, setSelected] = useState<Experience | null>(null);
  const [step, setStep] = useState(1);
  const [channel, setChannel] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [done, setDone] = useState(false);

  const days = useMemo(() => nextDays(14), []);
  const times = useMemo(() => timeSlots(), []);
  const activeCategory = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];

  const filtered = useMemo(() => {
    return EXPERIENCES.filter((exp) => {
      if (!exp.regionLabel.includes('산본')) return false;
      if (region.id !== 'sanbon' && exp.regionId !== region.id && exp.regionId !== 'sanbon') return false;
      if (categoryId !== 'all' && exp.categoryId !== categoryId) return false;
      if (sub && exp.subCategory !== sub) return false;
      return true;
    }).sort((a, b) => a.dday - b.dday);
  }, [categoryId, sub, region.id]);

  const openDetail = (exp: Experience) => {
    setSelected(exp);
    setStep(1);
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
    setStep(1);
    setDone(false);
  };

  const submit = () => {
    if (!selected) return;
    onApply(selected.id);
    setDone(true);
  };

  const stepValid =
    (step === 1 && Boolean(channel)) ||
    (step === 2 && Boolean(date && time)) ||
    (step === 3 && Boolean(phone.trim().length >= 9 && agreed && message.trim().length > 0));

  return (
    <div className="pb-8">
      <section className="bg-white px-4 pb-3 pt-3">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryId(cat.id);
                setSub(null);
              }}
              aria-pressed={categoryId === cat.id}
              className={`relative flex h-11 shrink-0 items-center gap-1.5 px-2.5 text-[15px] leading-none ${
                categoryId === cat.id ? 'font-extrabold text-[#111111]' : 'font-medium text-faint'
              }`}
            >
              <CategoryLineIcon categoryId={cat.id} size={17} /> {cat.label}
              {categoryId === cat.id ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
            </button>
          ))}
        </div>
        {categoryId !== 'all' ? (
        <div className="no-scrollbar mt-1 flex gap-1 overflow-x-auto">
          {activeCategory.subs.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setSub((prev) => (prev === chip ? null : chip))}
              aria-pressed={sub === chip}
              className={`relative flex h-10 shrink-0 items-center px-2.5 text-[14px] leading-none ${
                sub === chip ? 'font-extrabold text-[#111111]' : 'font-medium text-faint'
              }`}
            >
              {chip}
              {sub === chip ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
            </button>
          ))}
        </div>
        ) : null}
      </section>

      <section className="px-4 pt-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-extrabold text-ink">
            산본동 체험단 <span className="text-brand">{filtered.length}</span>
          </h2>
          
        </div>

        {filtered.length === 0 ? (
          <p className="py-16 text-center text-[14px] text-faint">해당 조건의 체험단이 없어요.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {filtered.map((exp) => {
              const applied = appliedIds.has(exp.id);
              return (
                <li key={exp.id}>
                  <button
                    type="button"
                    onClick={() => openDetail(exp)}
                    className="flex w-full gap-3 rounded-2xl border border-line bg-white p-3 text-left shadow-card"
                  >
                    <span className="h-[88px] w-[88px] shrink-0 overflow-hidden rounded-xl">
                      <ThumbImage categoryId={exp.categoryId} subCategory={exp.subCategory} bg={exp.thumbBg} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[15px] font-bold text-ink">{exp.storeName}</span>
                        <span className="shrink-0 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-500">{ddayLabel(exp.dday)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[14px] font-semibold text-gray-800">{exp.title}</span>
                      <span className="mt-0.5 block truncate text-[13px] text-sub">{exp.benefit}</span>
                      <span className="mt-1.5 flex items-center gap-2 text-[12px] text-faint">
                        <span>{exp.regionLabel}</span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} /> 모집 {exp.recruitCount}명 · 지원 {exp.applicantCount}명
                        </span>
                      </span>
                      <span
                        className={`mt-2 inline-flex h-8 items-center rounded-full px-3 text-[12px] font-bold ${
                          applied ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-light text-brand'
                        }`}
                      >
                        {applied ? '지원 완료' : '지원하기'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <BottomSheet open={Boolean(selected)} onClose={close}>
        {selected ? (
          done ? (
            <div className="flex flex-col items-center px-6 pb-8 pt-10 text-center">
              <CheckCircle2 size={64} className="text-brand" />
              <h3 className="mt-4 text-[20px] font-extrabold text-ink">신청이 완료됐어요!</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-sub">
                {selected.storeName} 체험단 ({channel}) · {date} {time}
                <br />
                선정 시 입력하신 전화번호로 안내드릴게요.
              </p>
              <button type="button" onClick={close} className="mt-6 flex h-[52px] w-full items-center justify-center rounded-full bg-brand text-[15px] font-bold text-white">
                확인
              </button>
            </div>
          ) : step === 1 && !channel ? (
            <div className="px-5 pb-6 pt-2">
              <div className="flex h-[176px] items-center justify-center rounded-2xl" style={{ backgroundColor: selected.thumbBg }}>
                <ThumbImage categoryId={selected.categoryId} subCategory={selected.subCategory} bg={selected.thumbBg} />
              </div>
              <h3 className="mt-4 text-[20px] font-extrabold text-ink">{selected.title}</h3>
              <p className="mt-1 text-[13px] text-sub">
                {selected.regionLabel} · ★ {selected.rating.toFixed(1)} ({selected.reviewCount}) · {ddayLabel(selected.dday)}
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-gray-600">{selected.description}</p>
              <div className="mt-3 flex items-center gap-2 text-[13px] text-sub">
                <Users size={15} /> 모집 {selected.recruitCount}명 · 현재 지원 {selected.applicantCount}명
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-5 flex h-[52px] w-full items-center justify-center rounded-full bg-brand text-[15px] font-bold text-white"
              >
                지원하기
              </button>
            </div>
          ) : (
            <div className="px-5 pb-6 pt-1">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => (step === 1 ? setChannel('') : setStep(step - 1))}
                  aria-label="뒤로"
                  className="flex h-11 w-11 items-center justify-center rounded-full active:bg-gray-100"
                >
                  <ChevronLeft size={22} />
                </button>
                <span className="text-[13px] font-bold text-faint">{step} / 3단계</span>
                <span className="h-11 w-11" />
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full bg-brand transition-all" style={{ width: `${(step / 3) * 100}%` }} />
              </div>

              {step === 1 ? (
                <div className="mt-5">
                  <h3 className="text-[18px] font-extrabold text-ink">운영 채널을 선택해 주세요</h3>
                  <p className="mt-1 text-[13px] text-sub">{selected.title} · {selected.storeName}</p>
                  <div className="mt-4 space-y-2">
                    {selected.channels.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChannel(ch)}
                        className={`flex h-[52px] w-full items-center justify-between rounded-2xl border px-4 text-[15px] font-bold ${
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
                  <h3 className="text-[18px] font-extrabold text-ink">방문 일정을 선택해 주세요</h3>
                  <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                    {days.map((day) => (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => setDate(day.key)}
                        className={`flex h-[58px] w-[58px] shrink-0 flex-col items-center justify-center rounded-2xl border text-[12px] ${
                          date === day.key ? 'border-brand bg-brand text-white' : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        <span className="opacity-80">{day.sub}</span>
                        <span className="font-bold">{day.label}</span>
                      </button>
                    ))}
                  </div>
                  <h4 className="mt-4 text-[15px] font-bold text-ink">시간 (30분 간격)</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {times.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTime(slot)}
                        className={`h-10 rounded-full px-3.5 text-[14px] font-semibold ${time === slot ? 'bg-brand text-white' : 'bg-gray-100 text-gray-700'}`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="mt-5">
                  <h3 className="text-[18px] font-extrabold text-ink">지원 각오를 적어 주세요</h3>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 80))}
                    placeholder="왜 이 체험단에 지원하고 싶은지 적어 주세요."
                    rows={3}
                    className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <p className="mt-1 text-right text-[12px] text-faint">{message.length} / 80자</p>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="tel"
                    placeholder="전화번호 (010-0000-0000)"
                    className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-gray-600">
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
                className={`mt-5 flex h-[52px] w-full items-center justify-center rounded-full text-[15px] font-bold text-white ${stepValid ? 'bg-brand' : 'bg-gray-300'}`}
              >
                {step === 3 ? '신청하기' : '다음'}
              </button>
              {step === 1 ? (
                <button type="button" onClick={() => onToast('채널을 선택하면 다음 단계로 넘어갑니다.')} className="mt-2 h-10 w-full text-[13px] font-medium text-faint">
                  채널을 먼저 선택해 주세요
                </button>
              ) : null}
            </div>
          )
        ) : null}
      </BottomSheet>
    </div>
  );
}
