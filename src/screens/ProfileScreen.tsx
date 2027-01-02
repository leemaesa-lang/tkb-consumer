import { useState } from 'react';
import { BellRing, ChevronRight, Crown, HandCoins, Headset, History, ScrollText, UserRound } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import Modal from '../components/Modal';
import ProfileEditor from '../components/ProfileEditor';
import { useAppStore } from '../hooks/useAppStore';
import { profileActions } from '../services/actions';
import { profileService } from '../services/api';

export default function ProfileScreen() {
  const state = useAppStore();
  const { nickname, favoriteRegions, alarmSettings, profilePhotoDataUrl, profileExtraPhotos } = state;
  const [editOpen, setEditOpen] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [membershipOpen, setMembershipOpen] = useState(false);
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [corporateOpen, setCorporateOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [alarmOpen, setAlarmOpen] = useState(false);
  const [inquiry, setInquiry] = useState('');
  const { membershipActive } = state;

  const openEdit = () => {
    setProfileSaved(false);
    setEditOpen(true);
  };

  return (
    <div className="pb-8">
      <section className="border-b border-line bg-white px-4 pb-6 pt-3">
        <button type="button" onClick={openEdit} className="flex w-full items-center gap-3 pb-4 pt-2 text-left" aria-label="프로필 편집">
          <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-light">
            <img src={profilePhotoDataUrl ?? '/consumer-app-icon-192.png'} alt="프로필 사진" className="h-full w-full object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[19px] font-extrabold text-ink">{nickname}님</span>
            <span className="block text-[15px] font-semibold text-sub">{membershipActive ? '팅커벨 회원' : '프로필을 작성해 주세요'}</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-sub" />
        </button>

        <button
          type="button"
          onClick={() => setMembershipOpen(true)}
          className="mt-2 flex min-h-14 w-full items-center gap-3 rounded-[15px] border border-[#F8D9B8] bg-[#FFF7ED] p-[15px] text-left"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-brand">
            <Crown size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-extrabold text-ink">{membershipActive ? '정회원 멤버십 이용 중' : '정회원 멤버십 가입'}</span>
            <span className="block truncate text-[15px] font-semibold text-sub">혜택액 1만 원 이상 쿠폰 발급 · 마감 특가 우선 알림</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-sub" />
        </button>
      </section>

      <section className="bg-white">
        <MenuRow icon={<HandCoins size={20} />} label="팅커벨 파트너 지원" onClick={() => setPartnerOpen(true)} />
        <MenuRow icon={<History size={20} />} label="내 활동 내역" onClick={() => setActivityOpen(true)} />
        <MenuRow icon={<BellRing size={20} />} label="알림 상세 설정" onClick={() => setAlarmOpen(true)} />
        <MenuRow icon={<Headset size={20} />} label="고객센터 · 1:1 문의" onClick={() => setSupportOpen(true)} />
        <MenuRow icon={<ScrollText size={20} />} label="약관 · 정책" onClick={() => setTermsOpen(true)} />
        <MenuRow icon={<UserRound size={20} />} label="법인사업자정보" onClick={() => setCorporateOpen(true)} />
      </section>

      <p className="px-5 pt-4 text-center text-[14px] leading-relaxed text-sub">
        소비자앱
        <br />
        쿠폰 생성 메뉴는 소비자앱에 포함되지 않습니다.
      </p>

      {profileSaved ? <p role="status" className="mx-4 mt-3 rounded-xl bg-brand-light px-4 py-3 text-[15px] font-extrabold text-ink">닉네임·관심 지역·대표 사진을 서버에 저장했습니다. 추가 사진은 서버에 저장되지 않아요.</p> : null}

      <ProfileEditor
        open={editOpen}
        nickname={nickname}
        photoDataUrl={profilePhotoDataUrl}
        extraPhotos={profileExtraPhotos}
        favoriteRegions={favoriteRegions}
        regionCatalog={state.regions}
        regionCatalogState={state.regionCatalogState}
        onClose={() => setEditOpen(false)}
        onSave={async (profile) => {
          await profileService.updateProfile({ nickname: profile.nickname, favoriteRegions: profile.favoriteRegions });
          if (profile.photoAction === 'upload') {
            if (!profile.photoFile) throw new Error('선택한 사진을 찾을 수 없습니다.');
            await profileService.uploadProfilePhoto(profile.photoFile);
          } else if (profile.photoAction === 'delete') {
            await profileService.deleteProfilePhoto();
          }
          profileActions.save(profile);
          setEditOpen(false);
          setProfileSaved(true);
        }}
      />

      <BottomSheet open={membershipOpen} onClose={() => setMembershipOpen(false)} title="정회원 멤버십 안내">
        <div className="px-5 pb-6">
          <div className="rounded-2xl bg-ink p-5 text-white">
            <p className="flex items-center gap-2 text-[20px] font-extrabold">
              <Crown size={22} className="text-brand" /> 정회원 멤버십
            </p>
            <p className="mt-2 text-[16px] leading-relaxed text-white/90">
              혜택액 1만 원 이상 쿠폰 발급, 마감 특가 우선 알림, 체험단 우선 검토 혜택을 제공합니다. 기본 기능은 일반회원도 이용할 수 있어요.
            </p>
            <p className="mt-3 text-[24px] font-extrabold">
              월 10,000원 <span className="text-[15px] font-semibold text-white/85">/ 멤버십 이용료</span>
            </p>
          </div>
          <ul className="mt-4 space-y-2.5 text-[16px] leading-relaxed font-extrabold text-gray-800">
            <li>• 혜택액 1만 원 이상 쿠폰을 받을 수 있습니다.</li>
            <li>• 오늘 마감 특가 알림을 가장 먼저 받습니다.</li>
            <li>• 체험단 지원 시 우선 검토 대상이 됩니다.</li>
          </ul>
          <p className="mt-3 text-[14px] leading-relaxed font-semibold text-sub">결제 연결 전에는 멤버십을 시작할 수 없어요.</p>
          <button
            type="button"
            disabled={!membershipActive}
            onClick={() => setMembershipOpen(false)}
            className="mt-5 flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white disabled:bg-gray-300"
          >
            {membershipActive ? '멤버십 이용 중' : '결제 연결 후 이용 가능'}
          </button>
          <button
            type="button"
            onClick={() => setMembershipOpen(false)}
            className="mt-1 flex h-11 w-full items-center justify-center text-[16px] font-extrabold text-sub"
          >
            나중에 하기
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={supportOpen} onClose={() => setSupportOpen(false)} title="고객센터 · 문의">
        <div className="px-5 pb-6">
          <div className="rounded-2xl bg-gray-50 p-4 text-[16px] leading-relaxed font-extrabold text-gray-800">
            <p className="font-extrabold text-ink">자주 묻는 질문</p>
            <p className="mt-2">• 쿠폰 비밀번호를 잊어버렸어요</p>
            <p>• 매장 주소를 변경하고 싶어요</p>
            <p>• 기타 문의는 아래에서 남겨주세요.</p>
          </div>
          <textarea
            value={inquiry}
            onChange={(e) => setInquiry(e.target.value)}
            rows={4}
            placeholder="문의 내용을 입력해 주세요. (기타 문의)"
            className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <button
            type="button"
            disabled
            className="mt-3 flex h-[52px] w-full items-center justify-center rounded-xl bg-gray-300 text-[17px] font-extrabold text-white"
          >
            문의 전송은 서버 연결 후 가능
          </button>
          <p className="mt-3 text-center text-[15px] font-semibold text-sub">고객센터 1544-0000 · 평일 10:00–17:00</p>
        </div>
      </BottomSheet>

      <BottomSheet open={partnerOpen} onClose={() => setPartnerOpen(false)} title="팅커벨 파트너 지원">
        <div className="px-5 pb-6">
          <div className="rounded-2xl bg-brand-light p-4 text-[16px] leading-relaxed font-extrabold text-gray-800">
            <p className="font-extrabold text-ink">파트너 지원 안내</p>
            <p className="mt-2">지역 매장 파트너 지원 안내입니다.</p>
            <p className="mt-2">• 매장 쿠폰·체험단 운영 지원</p>
            <p>• 파트너 정산 내역 확인</p>
          </div>
          <button
            type="button"
            disabled
            className="mt-4 flex h-[52px] w-full items-center justify-center rounded-xl bg-gray-300 text-[17px] font-extrabold text-white"
          >
            지원 신청 연결 후 이용 가능
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={activityOpen} onClose={() => setActivityOpen(false)} title="내 활동 내역">
        <div className="px-5 pb-6">
        </div>
      </BottomSheet>

      <Modal open={corporateOpen} onClose={() => setCorporateOpen(false)} title="법인사업자정보">
        <div className="text-[16px] leading-relaxed font-extrabold text-gray-800">
          <p className="font-extrabold text-ink">회사 정보</p>
          <p className="mt-2">상호: 소비자앱 운영사</p>
          <p>주소: 경기도 군포시 산본동</p>
          <p className="mt-4 font-extrabold text-ink">서비스 운영 안내</p>
          <p className="mt-2">쿠폰, 체험단, 동네 모임과 동네 장터 서비스를 운영합니다.</p>
          <p className="mt-4 font-extrabold text-ink">개인정보 보유 안내</p>
          <p className="mt-2">예약·체험단 지원을 위해 입력한 전화번호는 해당 매장 안내 목적으로만 사용되며, 비밀번호 입력값은 저장하지 않습니다.</p>
        </div>
      </Modal>

      <Modal open={termsOpen} onClose={() => setTermsOpen(false)} title="약관 · 정책">
        <div className="text-[16px] leading-relaxed font-extrabold text-gray-800">
          <p className="font-extrabold text-ink">이용약관</p>
          <p className="mt-2">
            쿠폰, 체험단, 동네 모임, 동네 장터 정보를 제공합니다. 쿠폰 사용 시 매장 안내와 유효기간을 확인해 주세요.
          </p>
          <p className="mt-4 font-extrabold text-ink">회원 구분</p>
          <p className="mt-2">
            일반회원은 활성 멤버십이 없는 무료 이용자이고, 정회원은 월 멤버십 이용 기간이 남아 있는 회원입니다. 미성년 여부는 구독 등급이 아니라 본인확인으로 확인된 나이 정보입니다. 정회원 시작에는 만 19세 이상 본인확인이 필요해요.
          </p>
          <p className="mt-2">
            혜택액 1만 원 이상 쿠폰은 활성 정회원에게 발급됩니다. 성인 전용 쿠폰은 정회원 여부와 관계없이 만 19세 이상 본인확인이 따로 필요하고, 확인된 미성년자는 받을 수 없어요.
          </p>
          <p className="mt-4 font-extrabold text-ink">개인정보처리방침</p>
          <p className="mt-2">
            예약·체험단 지원을 위해 입력한 전화번호는 해당 매장 안내 목적으로만 사용되며, 비밀번호 입력값은 저장하지 않습니다.
          </p>
          <p className="mt-4 font-extrabold text-ink">쿠폰 안내</p>
          <p className="mt-2">주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.</p>
        </div>
      </Modal>

      <Modal open={alarmOpen} onClose={() => setAlarmOpen(false)} title="알림 상세 설정">
        <div className="space-y-1">
          <AlarmRow
            label="쿠폰 알림"
            desc={`${state.region.label} 신규 쿠폰과 마감 특가`}
            checked={alarmSettings.coupon}
            onChange={(v) => profileActions.setAlarmSettings({ coupon: v })}
          />
          <AlarmRow
            label="체험단 알림"
            desc="모집 시작과 마감 임박 안내"
            checked={alarmSettings.experience}
            onChange={(v) => profileActions.setAlarmSettings({ experience: v })}
          />
          <AlarmRow
            label="커뮤니티 알림"
            desc="모임 공지와 채팅 메시지"
            checked={alarmSettings.community}
            onChange={(v) => profileActions.setAlarmSettings({ community: v })}
          />
          <AlarmRow
            label="마케팅 알림"
            desc="멤버십과 이벤트 안내"
            checked={alarmSettings.marketing}
            onChange={(v) => profileActions.setAlarmSettings({ marketing: v })}
          />
          <button
            type="button"
            onClick={() => setAlarmOpen(false)}
            className="mt-3 flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white"
          >
            저장하기
          </button>
        </div>
      </Modal>
    </div>
  );
}

function MenuRow({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-12 w-full items-center gap-[9px] border-t border-line px-4 py-2 text-left first:border-t-0">
      <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center text-sub">{icon}</span>
      <span className="flex-1 text-[17px] font-extrabold text-ink">{label}</span>
      <ChevronRight size={19} className="text-sub" />
    </button>
  );
}

function AlarmRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-extrabold text-ink">{label}</p>
        <p className="text-[15px] font-semibold text-sub">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-8 w-[52px] shrink-0 rounded-full transition ${checked ? 'bg-brand' : 'bg-gray-300'}`}
      >
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[24px]' : 'left-1'}`} />
      </button>
    </div>
  );
}
