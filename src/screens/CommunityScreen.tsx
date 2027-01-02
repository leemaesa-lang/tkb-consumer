import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  Baby,
  Bike,
  BookOpen,
  CalendarCheck,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  MessageCircle,
  MoreHorizontal,
  Plug,
  Plus,
  Send,
  ShieldBan,
  Star,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import RegionPanel from '../components/RegionPanel';
import { MARKET_CATEGORIES, MEETING_FEED_FILTERS, MEETING_TOPICS, REGIONS } from '../data/mockData';
import { useAppStore } from '../hooks/useAppStore';
import { communityActions, regionActions } from '../services/actions';
import { regionalFeedMatchesRegion } from '../services/coupon-region';
import { ApiError } from '../services/api';
import type { MarketItem, Meeting, RegionSelection } from '../data/types';
import { formatWon } from '../utils/format';

function MeetingIcon({ topic }: { topic: string }) {
  if (topic.includes('취미') || topic.includes('공부')) return <BookOpen size={24} className="text-brand" />;
  if (topic.includes('맛집')) return <MessageCircle size={24} className="text-brand" />;
  return <Users size={24} className="text-brand" />;
}

function MarketIcon({ category, size = 36 }: { category: string; size?: number }) {
  if (category.includes('가구')) return <Armchair size={size} className="text-ink/70" />;
  if (category.includes('스포츠')) return <Bike size={size} className="text-ink/70" />;
  if (category.includes('가전')) return <Plug size={size} className="text-ink/70" />;
  if (category.includes('육아')) return <Baby size={size} className="text-ink/70" />;
  return <Camera size={size} className="text-ink/70" />;
}

function ChatIcon({ type }: { type: string }) {
  if (type === '완료') return <Check size={22} className="text-emerald-600" />;
  if (type === '중고거래') return <Camera size={22} className="text-brand" />;
  return <Users size={22} className="text-brand" />;
}

interface Props {
  onReturnToWallet?: (tab: string) => void;
  onRequireLogin?: () => void;
}

type TopTab = '모임' | '장터';
type MeetingTab = '홈' | '참여' | '채팅';
type MeetingSort = '최신순' | '인기순' | '거리순';
type ChatTab = '모임' | '중고거래' | '완료';

const isRenderableImageSource = (source: string) =>
  source.startsWith('data:image/') || source.startsWith('blob:') || (source.startsWith('/') && !source.startsWith('//'));

export default function CommunityScreen({ onReturnToWallet, onRequireLogin }: Props) {
  const state = useAppStore();
  const {
    meetings: MEETINGS,
    marketItems: MARKET_ITEMS,
    chats: CHATS,
    joinedMeetingIds: joinedIds,
    likedMeetingIds: likedMeetingIds,
    chatMessages,
    activeChatId,
    chatReturn,
    meetingEvents,
    likedItemIds,
  } = state;

  const [topTab, setTopTab] = useState<TopTab>('모임');
  const [communityRegionOpen, setCommunityRegionOpen] = useState(false);
  const communitySelection: RegionSelection = state.communityRegionSelection;
  const communityRegionLabel = communitySelection.wholeGu ? '군포시 전체' : communitySelection.regionIds.length > 0 ? communitySelection.regionIds.map((id) => REGIONS.find((r) => r.id === id)?.label ?? id).join(' · ') : '현재 동네';
  const [meetingTab, setMeetingTab] = useState<MeetingTab>('홈');
  const [feedFilter, setFeedFilter] = useState('동네모임');
  const [meetingSort, setMeetingSort] = useState<MeetingSort>('최신순');
  const [marketCategory, setMarketCategory] = useState('전체');
  const [selectedItem, setSelectedItem] = useState<MarketItem | null>(null);
  const selectedItemLive = selectedItem ? (state.marketItems.find((m) => m.id === selectedItem.id) ?? null) : null;
  const [photoIndex, setPhotoIndex] = useState(0);
  const [sellOpen, setSellOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MarketItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [chatTab, setChatTab] = useState<ChatTab>('모임');
  const [chatInput, setChatInput] = useState('');
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [meetingEditOpen, setMeetingEditOpen] = useState(false);
  const [dissolveOpen, setDissolveOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [chatPlusOpen, setChatPlusOpen] = useState(false);
  const chatPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const handleChatPhoto = (file: File | undefined) => {
    if (!file || !activeChat) return;
    if (!file.type.startsWith('image/')) {
      return;
    }
    const label = file.name.replace(/\.[^.]+$/, '') || '첨부 사진';
    try {
      communityActions.sendPhoto(activeChat.id, URL.createObjectURL(file), label);
    } catch {
      return;
    }
    setChatPlusOpen(false);
  };
  const [chatScheduleOpen, setChatScheduleOpen] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [deleteItemOpen, setDeleteItemOpen] = useState(false);
  const [deleteChatOpen, setDeleteChatOpen] = useState(false);

  const selectedMeeting = state.meetings.find((m) => m.id === selectedMeetingId) ?? null;
  const activeChat = CHATS.find((c) => c.id === activeChatId) ?? null;
  const activeMessages = activeChat ? chatMessages.filter((m) => m.roomId === activeChat.id) : [];

  const meetings = useMemo(() => {
    let list = MEETINGS.filter((meeting) => regionalFeedMatchesRegion(meeting.regionCodes, communitySelection.regionIds));
    if (meetingTab === '홈') {
      if (feedFilter === '밥·술 번개') list = list.filter((m) => m.topic.includes('맛집'));
      else if (feedFilter === '운동·취미') list = list.filter((m) => ['운동·산책', '운동·러닝', '취미', '취미·생활', '공부', '독서·스터디'].includes(m.topic));
      else if (feedFilter === '육아·가족') list = list.filter((m) => m.topic.includes('육아') || m.topic.includes('가족') || `${m.title} ${m.description ?? ''}`.includes('육아') || `${m.title} ${m.description ?? ''}`.includes('가족'));
      else if (feedFilter === '동네생활') list = list.filter((m) => !m.partnerPlace);
    }
    if (meetingTab === '참여') list = list.filter((m) => meetingEvents.some((e) => e.meetingId === m.id));
    if (meetingSort === '최신순') list = [...list].sort((a, b) => b.createdOrder - a.createdOrder);
    if (meetingSort === '거리순') list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    if (meetingSort === '인기순') list = [...list].sort((a, b) => b.memberCount - a.memberCount);
    return list;
  }, [MEETINGS, feedFilter, meetingTab, joinedIds, meetingSort, meetingEvents, communitySelection]);

  const participationEvents = useMemo(() => {
    if (meetingTab !== '참여') return [];
    return meetingEvents
      .map((event) => ({ event, meeting: MEETINGS.find((m) => m.id === event.meetingId) ?? null }))
      .filter((x) => x.meeting);
  }, [meetingTab, meetingEvents, MEETINGS, communitySelection]);

  const chatUnreadTotal = CHATS.reduce((sum, c) => sum + (c.unread ?? 0), 0);

  const marketItems = useMemo(() => {
    return MARKET_ITEMS.filter((item) => {
      if (!regionalFeedMatchesRegion(item.regionCodes, communitySelection.regionIds)) return false;
      if (marketCategory !== '전체' && item.category !== marketCategory) return false;
      return true;
    });
  }, [MARKET_ITEMS, marketCategory, communitySelection]);

  const chats = useMemo(() => CHATS.filter((c) => c.type === chatTab), [CHATS, chatTab]);

  const toggleJoin = (meeting: Meeting) => {
    const joined = joinedIds.includes(meeting.id);
    if (!joined && meeting.memberCount >= meeting.maxMembers) return;
    communityActions.toggleJoin(meeting.id);
  };

  const openMeetingChat = (meeting: Meeting) => {
    const roomId = communityActions.ensureMeetingChat(meeting);
    communityActions.openChat(roomId, { kind: '모임상세', meetingId: meeting.id });
  };

  const openMarketChat = (item: MarketItem) => {
    if (item.mine || item.status === '판매완료') return;
    const roomId = communityActions.ensureMarketChat(item);
    communityActions.openChat(roomId, { kind: '목록' });
    setSelectedItem(null);
    setTopTab('모임');
    setMeetingTab('채팅');
    setChatTab('중고거래');
  };

  const closeActiveChat = () => {
    communityActions.closeChat();
    setChatPlusOpen(false);
    setChatMenuOpen(false);
    if (chatReturn.kind === '모임상세') {
      setSelectedMeetingId(chatReturn.meetingId);
    } else if (chatReturn.kind === '쿠폰함') {
      onReturnToWallet?.(chatReturn.tab);
    }
  };

  const sendChat = () => {
    if (!activeChat) return;
    const text = chatInput.trim();
    if (!text) return;
    if (activeChat.blocked) {
      return;
    }
    communityActions.sendChat(activeChat.id, text);
    setChatInput('');
  };

  const photosOf = (item: MarketItem) => (item.photos ?? []).filter(isRenderableImageSource);

  const similarItems = selectedItem
    ? state.marketItems.filter((m) => m.id !== selectedItemLive!.id).slice(0, 4)
    : [];

  return (
    <div className="relative pb-24">
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-20 mx-auto flex w-full max-w-[390px] justify-end px-4 max-[430px]:max-w-none sm:bottom-[calc((100dvh-min(844px,90dvh))/2+98px)] sm:px-[26px]">
        <button
          type="button"
          onClick={() => {
            if (topTab === '모임') {
              setCreateOpen(true);
            } else {
              setEditingItem(null);
              setSellOpen(true);
            }
          }}
          aria-label={topTab === '모임' ? '모임 만들기' : '판매하기'}
          className="pointer-events-auto flex h-[52px] w-[52px] items-center justify-center rounded-full border border-white/80 bg-white/70 text-brand shadow-fab backdrop-blur-md"
        >
          <Plus size={26} />
        </button>
      </div>
      <div className="sticky top-0 z-20 border-b border-line bg-white px-4 pb-[11px] pt-[9px]">
        <button
          type="button"
          onClick={() => setCommunityRegionOpen(true)}
          aria-label="동네 선택 변경"
          className="mb-1 flex items-center gap-1 py-1 text-left active:opacity-70"
        >
          <span className="text-[16px] font-extrabold leading-[1.2] text-ink">{communityRegionLabel}</span>
          <ChevronDown size={15} className="shrink-0 text-ink" />
        </button>
        <div className="flex gap-1.5 p-1">
          {(['모임', '장터'] as TopTab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTopTab(item)}
              aria-pressed={topTab === item}
              className={`flex min-h-[42px] flex-1 items-center justify-center rounded-[9px] px-2.5 py-2 text-[16px] leading-[1.2] ${
                topTab === item ? 'bg-[#242622] font-extrabold text-white' : 'bg-[#F0F1EB] font-bold text-[#70786F]'
              }`}
            >
              {item === '모임' ? '동네 모임' : '동네 장터'}
            </button>
          ))}
        </div>
      </div>

      {topTab === '모임' ? (
        <>
          <div className="border-b border-line bg-white px-4">
            <div className="my-2 flex gap-0.5 rounded-xl bg-soft p-1" role="tablist" aria-label="모임 보기">
              {(['홈', '참여', '채팅'] as MeetingTab[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={meetingTab === item}
                  onClick={() => {
                    setMeetingTab(item);
                    if (item === '채팅') setChatTab('중고거래');
                  }}
                  className={`relative flex min-h-[40px] flex-1 items-center justify-center rounded-lg px-1 py-1.5 text-[14px] leading-[1.35] ${
                    meetingTab === item ? 'bg-[#1F2937] font-extrabold text-white' : 'font-semibold text-sub'
                  }`}
                >
                  {item}
                  {item === '채팅' && chatUnreadTotal > 0 ? (
                    <span className="absolute -right-0.5 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[11px] font-extrabold leading-none text-white">
                      {chatUnreadTotal > 99 ? '99+' : chatUnreadTotal}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
            {meetingTab !== '채팅' ? (
              <>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2 pt-1" aria-label="모임 분류">
                  {MEETING_FEED_FILTERS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setFeedFilter(item)}
                      aria-pressed={feedFilter === item}
                      className={`flex min-h-9 shrink-0 items-center justify-center border-b-2 px-2 py-1.5 text-[14px] leading-[1.2] ${
                        feedFilter === item ? 'border-brand font-extrabold text-ink' : 'border-transparent font-semibold text-sub'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5 pb-2 pt-1" aria-label="모임 정렬">
                  {(['최신순', '인기순', '거리순'] as MeetingSort[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setMeetingSort(item)}
                      aria-pressed={meetingSort === item}
                      className={`flex h-9 min-h-9 flex-1 items-center justify-center rounded-lg px-2 text-[14px] leading-[1.2] ${
                        meetingSort === item ? 'bg-[#1F2937] font-bold text-white' : 'bg-transparent font-semibold text-sub'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {meetingTab === '채팅' ? (
            <section className="border-b border-line bg-white px-4">
              <div className="flex gap-1.5 py-2">
                {(['모임', '중고거래', '완료'] as ChatTab[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setChatTab(item)}
                    aria-pressed={chatTab === item}
                    className={`flex min-h-[42px] flex-1 items-center justify-center rounded-lg border px-2.5 text-[15px] leading-[1.2] ${
                      chatTab === item ? 'border-[#242622] bg-[#242622] font-bold text-white' : 'border-[#E5E7EB] bg-white font-semibold text-[#4B5563]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              {chats.length > 0 ? (
                <ul className="bg-white">
                  {chats.map((chat) => (
                    <li key={chat.id} className="flex items-center gap-1 border-b border-line last:border-0">
                      <button
                        type="button"
                        onClick={() => communityActions.openChat(chat.id, { kind: '목록' })}
                        className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left"
                      >
                        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-soft"><ChatIcon type={chat.type} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[17px] font-extrabold text-ink">{chat.title}</span>
                            <span className="shrink-0 text-[13px] font-semibold text-sub">{chat.time}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[15px] font-semibold text-sub">{chat.lastMessage}</span>
                        </span>
                        {chat.unread > 0 ? (
                          <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-brand px-1 text-[13px] font-extrabold text-white">{chat.unread}</span>
                        ) : null}
                      </button>
                      {chat.type === '완료' ? (
                        <button
                          type="button"
                          aria-label="완료 대화 삭제"
                          onClick={() => {
                            communityActions.openChat(chat.id, { kind: '목록' });
                            setDeleteChatOpen(true);
                          }}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sub"
                        >
                          <Trash2 size={18} />
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : meetings.length > 0 ? (
            <section className="bg-white">
              {meetingTab === '참여' ? (
                <div className="border-b border-line bg-white px-4 py-3">
                  <h3 className="text-[17px] font-extrabold text-ink">모임 일정</h3>
                  {participationEvents.length > 0 ? (
                    <ul className="mt-2 space-y-2">
                      {participationEvents.map(({ event, meeting }) => {
                        const joined = joinedIds.includes(meeting!.id);
                        return (
                          <li key={event.id} className="rounded-2xl bg-soft px-4 py-3">
                            <button type="button" onClick={() => setSelectedMeetingId(meeting!.id)} className="flex w-full items-center gap-3 text-left">
                              <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-white"><MeetingIcon topic={meeting!.topic} /></span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[16px] font-extrabold text-ink">{meeting!.title}</span>
                                <span className="block truncate text-[15px] font-extrabold text-gray-800">{event.title}</span>
                                <span className="block truncate text-[14px] font-semibold text-sub">{event.date} {event.time} · {event.place} · {event.attendeeCount}/{event.capacity}명</span>
                                {meeting!.partnerPlace ? (
                                  <span className="block truncate text-[14px] font-extrabold text-brand">제휴 장소 · {meeting!.partnerStore ?? meeting!.place}</span>
                                ) : null}
                              </span>
                            </button>
                            {joined ? (
                              <button
                                type="button"
                                onClick={() => communityActions.toggleEventAttending(event.id)}
                                className={`mt-2 flex h-10 w-full items-center justify-center rounded-xl text-[15px] font-extrabold ${event.attending ? 'bg-white text-sub' : 'bg-brand text-white'}`}
                              >
                                {event.attending ? '참석 취소' : '참석하기'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => communityActions.joinAndAttendMeetingEvent(meeting!.id, event.id)}
                                className="mt-2 flex h-10 w-full items-center justify-center rounded-xl bg-brand text-[15px] font-extrabold text-white"
                              >
                                가입 및 참석하기
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              <ul className="bg-white">
                {meetings.map((meeting) => {
                  const joined = joinedIds.includes(meeting.id);
                  return (
                    <li key={meeting.id} className="border-b border-line bg-white px-4 py-3">
                      <button type="button" onClick={() => setSelectedMeetingId(meeting.id)} className="flex w-full gap-3 text-left">
                        <span className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-[10px] bg-soft"><MeetingIcon topic={meeting.topic} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-[14px] font-semibold leading-normal text-sub">
                            <span>{meeting.topic}</span>
                            {meeting.genderLimit && meeting.genderLimit !== '전체' ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{meeting.genderLimit} 대상</span>
                              </>
                            ) : null}
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Users size={12} /> {meeting.memberCount}명{meeting.maxMembers >= 999 ? ' · 정원 제한 없음' : `/${meeting.maxMembers}명`}
                            </span>
                          </span>
                          <span className="mt-1 block truncate text-[17px] font-extrabold leading-normal text-ink">{meeting.title}</span>
                          <span className="mt-1 block truncate text-[14px] leading-normal text-sub">
                            {meeting.nextDate.startsWith('일정') ? meeting.nextDate : `예정 일정 · ${meeting.nextDate}`} · {meeting.place} · {meeting.regionLabel}
                          </span>
                        </span>
                      </button>
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => communityActions.toggleLikeMeeting(meeting.id)}
                          aria-pressed={likedMeetingIds.includes(meeting.id)}
                          aria-label={likedMeetingIds.includes(meeting.id) ? '찜 해제' : '찜하기'}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-sub"
                        >
                          <Star size={18} className={likedMeetingIds.includes(meeting.id) ? 'fill-amber-400 text-amber-400' : ''} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMeetingId(meeting.id)}
                          className="inline-flex h-9 items-center justify-center rounded-lg bg-soft px-3 text-[14px] font-extrabold text-sub"
                        >
                          모임 보기
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleJoin(meeting)}
                          aria-pressed={joined}
                          className={`inline-flex h-9 items-center justify-center rounded-lg px-3 text-[14px] font-extrabold ${
                            joined ? 'bg-soft text-sub' : 'bg-brand text-white'
                          }`}
                        >
                          {meetingTab === '참여' ? (joined ? '참여 취소' : '참여하기') : (joined ? '참여 중 · 탈퇴하기' : '참여하기')}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

        </>
      ) : (
        <>
          <div className="border-b border-line bg-white px-4">
            <div className="no-scrollbar flex gap-[7px] overflow-x-auto pb-[7px] pt-3">
              {MARKET_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMarketCategory(cat)}
                  aria-pressed={marketCategory === cat}
                  className={`flex min-h-9 shrink-0 items-center justify-center rounded-full border px-3 py-2 text-[14px] leading-[1.2] ${
                    marketCategory === cat ? 'border-[#242622] bg-[#242622] font-bold text-white' : 'border-[#E1E2DB] bg-white font-semibold text-[#242622]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <section className="bg-white">
            {marketItems.length > 0 ? (
              <ul className="bg-white">
                {marketItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setPhotoIndex(0);
                      }}
                      className="flex w-full items-center gap-3 border-b border-line bg-white px-4 py-3 text-left"
                    >
                      <span className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-xl" style={{ backgroundColor: item.bg }}>
                        {photosOf(item)[0] ? <img src={photosOf(item)[0]} alt={`${item.title} 사진`} className="h-full w-full object-cover" /> : <MarketIcon category={item.category} size={34} />}
                        <span className="absolute left-1.5 top-1.5 rounded-lg bg-soft px-1.5 py-0.5 text-[13px] font-extrabold leading-none text-sub">
                          {item.status}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] font-extrabold text-ink">{item.title}</span>
                        <span className="mt-0.5 block truncate text-[14px] font-semibold text-sub">
                          {item.regionLabel} · {item.timeAgo}
                        </span>
                        <span className="mt-1 flex items-center gap-3 text-[14px] font-semibold text-sub">
                          <span className="text-[17px] font-extrabold text-ink">{item.free ? '나눔' : formatWon(item.price)}</span>
                          <span className="inline-flex items-center gap-1"><Star size={13} className={likedItemIds.includes(item.id) ? 'fill-amber-400 text-amber-400' : ''} /> {item.likeCount ?? 0}</span>
                          <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> {item.chatCount ?? 0}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </>
      )}

      {/* 모임 상세 */}
      <BottomSheet open={Boolean(selectedMeeting)} onClose={() => setSelectedMeetingId(null)}>
        {selectedMeeting ? (
          <div className="pb-6">
            <div className="flex items-center gap-2 px-4 pt-3">
              <button
                type="button"
                onClick={() => setSelectedMeetingId(null)}
                aria-label="뒤로"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-sub"
              >
                <ChevronLeft size={20} />
              </button>
              <h3 className="min-w-0 flex-1 truncate text-[19px] font-extrabold text-ink">{selectedMeeting.title}</h3>
            </div>
            <div className="flex h-[160px] items-center justify-center bg-soft">
              <MeetingIcon topic={selectedMeeting.topic} />
            </div>
            <div className="px-5 pt-4">
              <p className="text-[14px] font-extrabold text-brand">
                {selectedMeeting.topic} · {selectedMeeting.regionLabel}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold text-sub">
                <Users size={15} /> {selectedMeeting.memberCount}명 참여 중{selectedMeeting.maxMembers >= 999 ? ' · 정원 제한 없음' : ` · 정원 ${selectedMeeting.maxMembers}명`}
              </p>
              <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">
                {selectedMeeting.description ?? '모임 일정과 장소를 확인하고 참여해 주세요.'}
              </p>
              <p className="mt-2 text-[15px] font-semibold text-sub">
                다음 일정 · {selectedMeeting.nextDate} · {selectedMeeting.place}
              </p>

              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-[17px] font-extrabold text-ink">모임 일정</h4>
                  <button
                    type="button"
                    onClick={() => setEventOpen(true)}
                    className="flex h-10 items-center gap-1 rounded-xl bg-soft px-3 text-[14px] font-extrabold text-sub"
                  >
                    <CalendarCheck size={15} /> 일정 만들기
                  </button>
                </div>
                {meetingEvents.filter((e) => e.meetingId === selectedMeeting.id).length > 0 ? (
                  <ul className="mt-2">
                    {meetingEvents
                      .filter((e) => e.meetingId === selectedMeeting.id)
                      .map((event) => (
                        <li key={event.id} className="border-b border-line py-3 last:border-0">
                          <p className="text-[16px] font-extrabold text-ink">{event.title}</p>
                          <p className="mt-0.5 text-[14px] font-semibold text-sub">
                            {event.date} {event.time} · {event.place} · {event.attendeeCount}/{event.capacity}명
                          </p>
                          <button
                            type="button"
                            disabled={!joinedIds.includes(selectedMeeting.id)}
                            onClick={() => communityActions.toggleEventAttending(event.id)}
                            className={`mt-2 flex h-10 w-full items-center justify-center rounded-xl text-[15px] font-extrabold ${
                              !joinedIds.includes(selectedMeeting.id)
                                ? 'bg-soft text-sub'
                                : event.attending
                                  ? 'bg-soft text-sub'
                                  : 'bg-brand text-white'
                            }`}
                          >
                            {joinedIds.includes(selectedMeeting.id)
                              ? event.attending
                                ? '참석 취소'
                                : '참석하기'
                              : '가입 후 참석 가능'}
                          </button>
                        </li>
                      ))}
                  </ul>
                ) : null}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2">
                {joinedIds.includes(selectedMeeting.id) ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openMeetingChat(selectedMeeting)}
                      className="flex h-[52px] items-center justify-center gap-1.5 rounded-xl bg-brand text-[16px] font-extrabold text-white"
                    >
                      <MessageCircle size={17} /> 채팅방 입장하기
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleJoin(selectedMeeting)}
                      className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub"
                    >
                      탈퇴하기
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleJoin(selectedMeeting)}
                    className="col-span-2 flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
                  >
                    모임 가입하기
                  </button>
                )}
              </div>

              {selectedMeeting.host ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMeetingEditOpen(true)}
                    className="flex h-11 items-center justify-center rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                  >
                    모임 수정하기
                  </button>
                  <button
                    type="button"
                    onClick={() => setDissolveOpen(true)}
                    className="flex h-11 items-center justify-center rounded-xl bg-soft text-[15px] font-extrabold text-brand"
                  >
                    모임 해제하기
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </BottomSheet>

      {/* 모임 수정 / 해제 / 일정 만들기 */}
      <BottomSheet open={meetingEditOpen} onClose={() => setMeetingEditOpen(false)} title="모임 수정하기">
        {selectedMeeting ? (
          <MeetingForm
            initial={selectedMeeting}
            submitLabel="수정 완료"
            onDone={(meeting) => {
              communityActions.updateMeeting(meeting);
              setMeetingEditOpen(false);
              setMeetingTab('홈');
            }}
          />
        ) : null}
      </BottomSheet>

      <BottomSheet open={dissolveOpen} onClose={() => setDissolveOpen(false)} title="모임 해제하기">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">
            모임을 해제하면 참여와 일정, 관련 대화가 함께 정리돼요.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDissolveOpen(false)} className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub">
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedMeeting) communityActions.dissolveMeeting(selectedMeeting.id);
                setDissolveOpen(false);
                setSelectedMeetingId(null);
                setMeetingTab('홈');
              }}
              className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              해제하기
            </button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet open={eventOpen} onClose={() => setEventOpen(false)} title="일정 만들기">
        {selectedMeeting ? (
          <EventForm
            meetingId={selectedMeeting.id}
            onDone={() => {
              setEventOpen(false);
            }}
          />
        ) : null}
      </BottomSheet>

      {/* 장터 상세 */}
      <BottomSheet open={Boolean(selectedItemLive)} onClose={() => setSelectedItem(null)}>
        {selectedItemLive ? (
          <div className="pb-6">
            <div className="relative flex h-[220px] items-center justify-center overflow-hidden" style={{ backgroundColor: selectedItemLive.bg }}>
              {photosOf(selectedItemLive)[photoIndex] ? <img src={photosOf(selectedItemLive)[photoIndex]} alt={`${selectedItemLive.title} 사진 ${photoIndex + 1}`} className="h-full w-full object-cover" /> : <MarketIcon category={selectedItemLive.category} size={72} />}
              {photosOf(selectedItemLive).length > 0 ? <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[13px] font-extrabold text-white">{photoIndex + 1}/{photosOf(selectedItemLive).length}</span> : null}
              {photosOf(selectedItemLive).length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="이전 사진"
                    onClick={() => setPhotoIndex((v) => (v - 1 + photosOf(selectedItemLive).length) % photosOf(selectedItemLive).length)}
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="다음 사진"
                    onClick={() => setPhotoIndex((v) => (v + 1) % photosOf(selectedItemLive).length)}
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              ) : null}
            </div>
            <div className="px-5 pt-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[14px] font-extrabold text-brand">
                  {selectedItemLive.category} · {selectedItemLive.regionLabel} · {selectedItemLive.timeAgo}
                </p>
                <button
                  type="button"
                  onClick={() => communityActions.toggleLikeItem(selectedItemLive.id)}
                  aria-label="상품 찜하기"
                  aria-pressed={likedItemIds.includes(selectedItemLive.id)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft"
                >
                  <Star size={18} className={likedItemIds.includes(selectedItemLive.id) ? 'fill-amber-400 text-amber-400' : 'text-sub'} />
                </button>
              </div>
              <h3 className="mt-1 text-[22px] font-extrabold text-ink">{selectedItemLive.title}</h3>
              <p className="mt-1 text-[22px] font-extrabold text-ink">{selectedItemLive.free ? '나눔' : formatWon(selectedItemLive.price)}</p>
              <p className="mt-1 flex items-center gap-3 text-[14px] font-semibold text-sub">
                <span className="inline-flex items-center gap-1"><Star size={13} /> 관심 {selectedItemLive.likeCount ?? 0}</span>
                <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> 채팅 {selectedItemLive.chatCount ?? 0}</span>
                <span>{selectedItemLive.status}</span>
              </p>
              <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">{selectedItemLive.description}</p>
              <p className="mt-2 text-[15px] font-semibold text-sub">판매자 · {selectedItemLive.seller}</p>

              {selectedItemLive.mine ? (
                <div className="mt-5">
                  <p className="text-[14px] font-extrabold text-sub">판매 상태</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['판매중', '예약중', '판매완료'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={selectedItemLive.status === status}
                        onClick={() => {
                          communityActions.setMarketItemStatus(selectedItemLive.id, status);
                          
                        }}
                        className={`flex h-11 items-center justify-center rounded-xl text-[15px] font-extrabold ${
                          selectedItemLive.status === status ? 'bg-brand text-white' : 'bg-soft text-sub'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(selectedItem);
                        setSellOpen(true);
                      }}
                      className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub"
                    >
                      수정하기
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteItemOpen(true)}
                      className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-brand"
                    >
                      삭제하기
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={selectedItemLive.status === '판매완료'}
                  onClick={() => openMarketChat(selectedItemLive)}
                  className={`mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[17px] font-extrabold text-white ${
                    selectedItemLive.status === '판매완료' ? 'bg-gray-300' : 'bg-brand'
                  }`}
                >
                  <MessageCircle size={18} /> 채팅하기
                </button>
              )}

              {similarItems.length > 0 ? (
                <div className="mt-6">
                  <h4 className="text-[17px] font-extrabold text-ink">비슷한 상품</h4>
                  <div className="no-scrollbar mt-2 flex gap-3 overflow-x-auto pb-1">
                    {similarItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedItem(item);
                          setPhotoIndex(0);
                        }}
                        className="w-[120px] shrink-0 text-left"
                      >
                        <span className="flex h-[84px] w-[120px] items-center justify-center rounded-xl" style={{ backgroundColor: item.bg }}>
                          <MarketIcon category={item.category} size={30} />
                        </span>
                        <span className="mt-1.5 block truncate text-[14px] font-extrabold text-ink">{item.title}</span>
                        <span className="block text-[14px] font-extrabold text-sub">{item.free ? '나눔' : formatWon(item.price)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </BottomSheet>

      <BottomSheet open={deleteItemOpen} onClose={() => setDeleteItemOpen(false)} title="상품 삭제하기">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">
            상품을 삭제하면 연결된 거래 채팅도 함께 삭제될 수 있어요.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDeleteItemOpen(false)} className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub">
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedItemLive) communityActions.deleteMarketItem(selectedItemLive.id);
                setDeleteItemOpen(false);
                setSelectedItem(null);
              }}
              className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              삭제하기
            </button>
          </div>
        </div>
      </BottomSheet>

      {sellOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <button
            type="button"
            aria-label="판매창 닫기"
            onClick={() => setSellOpen(false)}
            className="absolute inset-0 bg-black/45"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={editingItem ? '상품 수정하기' : '판매하기'}
            className="relative z-10 flex h-[100dvh] w-full max-w-[390px] flex-col overflow-hidden bg-white shadow-sheet max-[430px]:max-w-none sm:h-[844px] sm:max-h-[90dvh] sm:rounded-[40px] sm:border-[10px] sm:border-[#111827]"
          >
            <header
              className="flex shrink-0 items-center justify-between border-b border-line px-5"
              style={{ height: 'calc(58px + env(safe-area-inset-top))', paddingTop: 'env(safe-area-inset-top)' }}
            >
              <h2 className="text-[19px] font-extrabold text-ink">{editingItem ? '상품 수정하기' : '판매하기'}</h2>
              <button
                type="button"
                onClick={() => setSellOpen(false)}
                aria-label="판매창 닫기"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-sub active:bg-gray-100"
              >
                <X size={22} />
              </button>
            </header>
            <div className="smooth-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(env(safe-area-inset-bottom)+16px)]">
              <SellForm
                key={editingItem?.id ?? 'new'}
                initial={editingItem}
                defaultRegionLabel={communityRegionLabel}
                onDone={async (item) => {
                  if (editingItem) {
                    communityActions.updateMarketItem(item);
                    setSelectedItem(item);
                  } else {
                    try {
                      await communityActions.createMarketItem(item);
                    } catch (error) {
                      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) onRequireLogin?.();
                      throw error;
                    }
                    setMarketCategory('전체');
                  }
                  setSellOpen(false);
                  setEditingItem(null);
                }}
              />
            </div>
          </section>
        </div>
      ) : null}

      {createOpen ? (
        <div className="fixed inset-0 z-[40] flex items-center justify-center">
          <button
            type="button"
            aria-label="모임 만들기 창 닫기"
            onClick={() => setCreateOpen(false)}
            className="absolute inset-0 bg-black/45"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="모임 만들기"
            className="relative z-10 flex h-[100dvh] w-full max-w-[390px] flex-col overflow-hidden bg-white shadow-sheet max-[430px]:max-w-none sm:h-[844px] sm:max-h-[90dvh] sm:rounded-[40px] sm:border-[10px] sm:border-[#111827]"
          >
            <header
              className="flex shrink-0 items-center justify-between border-b border-line px-5"
              style={{ height: 'calc(58px + env(safe-area-inset-top))', paddingTop: 'env(safe-area-inset-top)' }}
            >
              <h2 className="text-[19px] font-extrabold text-ink">모임 만들기</h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="모임 만들기 닫기" className="flex h-11 w-11 items-center justify-center rounded-xl text-sub active:bg-gray-100">
                <X size={22} />
              </button>
            </header>
            <MeetingForm
              submitLabel="만들기"
              defaultRegionLabel={
                communitySelection.wholeGu
                  ? (state.region.label || '내 지역')
                  : communitySelection.regionIds.length > 0
                    ? (REGIONS.find((r) => r.id === communitySelection.regionIds[0])?.label ?? '내 지역')
                    : (state.region.label || '내 지역')
              }
              defaultRegionSelection={
                communitySelection.regionIds.length > 0 || communitySelection.wholeGu
                  ? communitySelection
                  : state.region.id
                    ? { regionIds: [state.region.id], wholeGu: false }
                    : communitySelection
              }
              onDone={async (meeting) => {
                try {
                  await communityActions.createMeeting(meeting);
                } catch (error) {
                  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) onRequireLogin?.();
                  throw error;
                }
                setCreateOpen(false);
                setMeetingTab('홈');
                setFeedFilter('동네모임');
              }}
            />
          </section>
        </div>
      ) : null}

      {/* 채팅방 */}
      <BottomSheet open={Boolean(activeChat)} onClose={closeActiveChat} title={activeChat?.title ?? '채팅'}>
        {activeChat ? (
          <div className="flex min-h-[360px] flex-col px-4 pb-4">
            <div className="flex items-center justify-between border-b border-line py-2">
              <button
                type="button"
                onClick={closeActiveChat}
                className="flex h-10 items-center gap-1 text-[15px] font-extrabold text-sub"
              >
                <ChevronLeft size={18} /> 뒤로
              </button>
              <p className="text-[13px] font-semibold text-sub">
                {chatReturn.kind === '모임상세' ? '모임 상세에서 들어왔어요.' : chatReturn.kind === '쿠폰함' ? '쿠폰함에서 들어왔어요.' : '채팅 목록에서 들어왔어요.'}
              </p>
              <button
                type="button"
                onClick={() => setChatMenuOpen((v) => !v)}
                aria-label="대화 더보기"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-sub"
              >
                <MoreHorizontal size={18} />
              </button>
            </div>

            {chatMenuOpen ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChatMenuOpen(false);
                    setReportReason('');
                    setReportOpen(true);
                  }}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                >
                  <Flag size={15} /> 신고하기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    communityActions.setBlocked(activeChat.id, !activeChat.blocked);
                  }}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                >
                  <ShieldBan size={15} /> {activeChat.blocked ? '차단 해제' : '차단하기'}
                </button>
                {activeChat.type === '완료' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setChatMenuOpen(false);
                      setDeleteChatOpen(true);
                    }}
                    className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-brand"
                  >
                    <Trash2 size={15} /> 대화 삭제
                  </button>
                ) : null}
                {activeChat.itemId ? (
                  <div className="col-span-2">
                    <p className="mb-1 text-[13px] font-extrabold text-sub">상품 상태 변경</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['판매중', '예약중', '판매완료'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => {
                            communityActions.setMarketItemStatus(activeChat.itemId as string, status);
                          }}
                          className="flex h-10 items-center justify-center rounded-xl bg-soft text-[14px] font-extrabold text-sub"
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="smooth-scroll flex-1 space-y-2 overflow-y-auto py-3">
              {activeMessages.length > 0 ? (
                activeMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                    {msg.kind === '사진' ? (
                      <span className="block max-w-[75%] overflow-hidden rounded-2xl rounded-bl-md bg-gray-100">
                        {msg.photoUrl ? <img src={msg.photoUrl} alt={msg.photoLabel ?? '채팅 사진'} className="max-h-64 w-56 object-cover" /> : <span className="block px-3.5 py-2.5 text-[15px] font-extrabold text-gray-800">사진 · {msg.photoLabel ?? msg.text}</span>}
                      </span>
                    ) : msg.kind === '일정' ? (
                      <span className="block max-w-[80%] rounded-2xl rounded-bl-md bg-brand-light px-3.5 py-2.5 text-[15px] font-extrabold text-ink">
                        일정 제안 · {msg.scheduleTitle}
                        <span className="block text-[13px] font-semibold text-sub">
                          {msg.scheduleWhen} · {msg.schedulePlace} · 정원 {msg.scheduleCapacity}명
                        </span>
                        {msg.scheduleEventId
                          ? (() => {
                              const linkedEvent = meetingEvents.find((e) => e.id === msg.scheduleEventId);
                              return linkedEvent ? (
                                <button
                                  type="button"
                                  onClick={() => communityActions.toggleEventAttending(linkedEvent.id)}
                                  className={`mt-2 flex h-10 w-full items-center justify-center rounded-xl text-[14px] font-extrabold ${
                                    linkedEvent.attending ? 'bg-white text-sub' : 'bg-brand text-white'
                                  }`}
                                >
                                  {linkedEvent.attending ? '참석 취소' : '참석하기'}
                                </button>
                              ) : null;
                            })()
                          : null}
                      </span>
                    ) : (
                      <span className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-[16px] leading-relaxed ${msg.from === 'me' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-gray-100 text-gray-800'}`}>
                        {msg.text}
                      </span>
                    )}
                  </div>
                ))
              ) : null}
            </div>

            <input
              ref={chatPhotoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="채팅 사진 파일 선택"
              onChange={(e) => {
                handleChatPhoto(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />
            {chatPlusOpen ? (
              <div className="mb-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => chatPhotoInputRef.current?.click()}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                >
                  <Camera size={16} /> 사진 올리기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChatPlusOpen(false);
                    setChatScheduleOpen(true);
                  }}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                >
                  <CalendarCheck size={16} /> 일정 잡기
                </button>
              </div>
            ) : null}

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendChat();
              }}
            >
              <button
                type="button"
                aria-label="추가 기능"
                onClick={() => setChatPlusOpen((v) => !v)}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-soft text-sub"
              >
                <Plus size={19} />
              </button>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={activeChat.blocked ? '차단되어 메시지를 보낼 수 없어요.' : '메시지를 입력하세요'}
                disabled={activeChat.blocked}
                className="h-12 min-w-0 flex-1 rounded-xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-soft"
              />
              <button type="submit" aria-label="전송" disabled={activeChat.blocked} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:bg-gray-300">
                <Send size={19} />
              </button>
            </form>
          </div>
        ) : null}
      </BottomSheet>

      <BottomSheet open={chatScheduleOpen} onClose={() => setChatScheduleOpen(false)} title="일정 잡기">
        {activeChat ? (
          <ChatScheduleForm
            onDone={(title, when, place, capacity) => {
              communityActions.sendSchedule(activeChat.id, title, when, place, capacity);
              setChatScheduleOpen(false);
            }}
          />
        ) : null}
      </BottomSheet>

      <BottomSheet open={reportOpen} onClose={() => setReportOpen(false)} title="신고하기">
        <div className="px-5 pb-6">
          <p className="text-[16px] font-extrabold text-gray-800">신고 사유를 입력해 주세요.</p>
          <textarea
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            rows={3}
            placeholder="신고 사유를 적어 주세요."
            className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <button
            type="button"
            disabled
            className="mt-3 flex h-[52px] w-full items-center justify-center rounded-xl bg-gray-300 text-[17px] font-extrabold text-white"
          >
            신고 전송은 서버 연결 후 가능
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={deleteChatOpen} onClose={() => setDeleteChatOpen(false)} title="완료 대화 삭제">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">
            완료 목록에서 이 대화를 삭제합니다. 거래나 모임 상태 자체는 바뀌지 않습니다.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDeleteChatOpen(false)} className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub">
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeChat) communityActions.deleteCompletedChat(activeChat.id);
                setDeleteChatOpen(false);
              }}
              className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              삭제하기
            </button>
          </div>
        </div>
      </BottomSheet>

      <RegionPanel
        open={communityRegionOpen}
        selection={communitySelection}
        regions={state.regions}
        catalogState={state.regionCatalogState}
        onClose={() => setCommunityRegionOpen(false)}
        onApply={regionActions.setCommunityRegionSelection}
      />
    </div>
  );
}

function SellForm({
  onDone,
  initial,
  defaultRegionLabel,
}: {
  onDone: (item: MarketItem) => void | Promise<void>;
  initial?: MarketItem | null;
  defaultRegionLabel: string;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [category, setCategory] = useState(initial?.category ?? '기타');
  const [free, setFree] = useState(initial?.free ?? false);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [photos, setPhotos] = useState<string[]>(initial?.photos?.filter(isRenderableImageSource) ?? []);
  const [photoNotice, setPhotoNotice] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const valid = Boolean(title.trim() && (free || price.trim()) && photos.length > 0);

  return (
    <div className="px-5 pb-6">
      <p className="text-[15px] font-extrabold text-ink">상품 사진 (최대 6장 · {photos.length}/6)</p>
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="상품 사진 선택"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = '';
          const imageFiles = picked.filter((file) => file.type.startsWith('image/'));
          const remaining = Math.max(0, 6 - photos.length);
          if (remaining === 0) {
            setPhotoNotice('사진은 최대 6장까지 등록할 수 있습니다.');
            return;
          }
          const accepted = imageFiles.slice(0, remaining);
          if (accepted.length === 0) {
            setPhotoNotice('이미지 파일을 선택해 주세요.');
            return;
          }
          setPhotoNotice(accepted.length < picked.length ? '사진은 최대 6장까지 등록할 수 있습니다.' : '');
          setPhotos((prev) => [...prev, ...accepted.map((file) => URL.createObjectURL(file))].slice(0, 6));
        }}
      />
      <div className="mt-3 grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (photos[i]) {
                setPhotos((prev) => prev.filter((_, idx) => idx !== i));
                return;
              }
              photoInputRef.current?.click();
            }}
            className="flex h-[88px] min-w-0 items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-[13px] font-extrabold text-sub"
            aria-label={photos[i] ? `사진 ${i + 1} 삭제` : `사진 ${i + 1} 추가`}
          >
            {photos[i] ? <img src={photos[i]} alt={`상품 사진 ${i + 1}`} className="h-full w-full rounded-2xl object-cover" /> : <Camera size={20} className="text-sub" />}
          </button>
        ))}
      </div>
      {photoNotice ? <p role="alert" className="mt-1 text-[13px] font-semibold text-red-600">{photoNotice}</p> : null}
      <p className="mt-1 text-[13px] font-semibold text-sub">판매 등록에는 사진이 1장 이상 필요합니다. 사진을 누르면 삭제되고 첫 사진이 대표 사진입니다.</p>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="상품명을 입력하세요 (동네 직거래)"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px] font-extrabold text-gray-800">
        <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} className="h-5 w-5 accent-[#FF6F0F]" />
        나눔으로 올리기
      </label>
      {!free ? (
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))}
          inputMode="numeric"
          placeholder="가격 (원)"
          className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      ) : null}
      <p className="mt-3 text-[15px] font-extrabold text-ink">상품 설명</p>
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
        placeholder="상품 설명을 입력하세요."
        className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto">
        {MARKET_CATEGORIES.slice(1).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
            className={`flex h-10 shrink-0 items-center justify-center rounded-full px-4 px-2.5 text-[15px] leading-none ${category === cat ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
          >
            {cat}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={async () => {
          if (submitting) return;
          setSubmitting(true);
          setSubmitError('');
          try {
            await onDone({
            id: initial?.id ?? `mk-new-${Date.now()}`,
            title: title.trim(),
            category,
            price: free ? 0 : Number(price) || 0,
            free,
            photos,
            regionCodes: initial?.regionCodes ?? [],
            regionLabel: initial?.regionLabel ?? defaultRegionLabel,
            timeAgo: initial?.timeAgo ?? '방금 전',
            bg: initial?.bg ?? '#FFF1E8',
            status: initial?.status ?? '판매중',
            description: description.trim(),
            seller: initial?.seller ?? '회원',
            mine: true,
            likeCount: initial?.likeCount ?? 0,
            chatCount: initial?.chatCount ?? 0,
            });
          } catch {
            setSubmitError('상품을 등록하지 못했어요. 입력 내용을 유지했으니 연결을 확인하고 다시 시도해 주세요.');
          } finally { setSubmitting(false); }
        }}
        disabled={!valid || submitting}
        className={`mt-5 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid && !submitting ? 'bg-brand' : 'bg-gray-300'}`}
      >
        {submitting ? '등록 중' : initial ? '수정 완료' : '상품 올리기'}
      </button>
      {submitError ? <p role="alert" className="mt-2 text-center text-[14px] font-bold text-brand">{submitError}</p> : null}
    </div>
  );
}

function MeetingForm({
  onDone,
  initial,
  submitLabel,
  defaultRegionLabel,
  defaultRegionSelection,
}: {
  onDone: (meeting: Meeting) => void | Promise<void>;
  initial?: Meeting | null;
  submitLabel: string;
  defaultRegionLabel?: string;
  defaultRegionSelection?: RegionSelection;
}) {
  const isEdit = Boolean(initial);
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [topic, setTopic] = useState(initial?.topic ?? '운동·러닝');
  const [customTopic, setCustomTopic] = useState('');
  const initialRegionSelection: RegionSelection = initial?.regionCodes?.length
    ? { regionIds: initial.regionCodes, wholeGu: false }
    : defaultRegionSelection ?? { regionIds: [], wholeGu: false };
  const [activityRegion, setActivityRegion] = useState<RegionSelection>(initialRegionSelection);
  const [regionPickerOpen, setRegionPickerOpen] = useState(false);
  const regionLabel = useMemo(() => {
    const selected = activityRegion.regionIds
      .map((id) => REGIONS.find((region) => region.id === id))
      .filter((region): region is (typeof REGIONS)[number] => Boolean(region));
    if (activityRegion.wholeGu) {
      const region = selected[0];
      return region ? `${region.sigungu || region.sido} 전체` : defaultRegionLabel ?? '지역 선택';
    }
    return selected.length > 0 ? selected.map((region) => region.label).join(' · ') : defaultRegionLabel ?? '지역 선택';
  }, [activityRegion, defaultRegionLabel]);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [photos, setPhotos] = useState<string[]>([]);
  const [representativeIndex, setRepresentativeIndex] = useState(0);
  const [photoNotice, setPhotoNotice] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [autoIntro, setAutoIntro] = useState(false);
  const [autoIntroText, setAutoIntroText] = useState('');
  const [genderLimit, setGenderLimit] = useState<Meeting['genderLimit']>(initial?.genderLimit ?? '전체');
  const [unlimitedMembers, setUnlimitedMembers] = useState(!initial);
  const [maxMembersText, setMaxMembersText] = useState(initial ? String(initial.maxMembers) : '');
  const [partnerPlace, setPartnerPlace] = useState(Boolean(initial?.partnerPlace));
  const [partnerStore, setPartnerStore] = useState(initial?.partnerStore ?? '');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, []);

  const finalTopic = topic === '기타' ? customTopic.trim() || '기타' : topic;
  const introLength = description.replace(/\s/g, '').length;
  const maxMembers = Number(maxMembersText.replace(/[^0-9]/g, '')) || 0;
  const step1Valid = Boolean(
    title.trim().length >= 2 &&
      title.trim().length <= 50 &&
      (topic !== '기타' || customTopic.trim().length > 0) &&
      finalTopic.trim() &&
      activityRegion.regionIds.length > 0,
  );
  const step2Valid = Boolean(introLength >= 10 && description.trim().length <= 200);
  const step3Valid = Boolean(unlimitedMembers || maxMembers >= 1);

  const finish = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
    await onDone({
      id: initial?.id ?? `m-new-${Date.now()}`,
      title: title.trim(),
      topic: finalTopic,
      regionLabel,
      regionCodes: activityRegion.regionIds,
      memberCount: initial?.memberCount ?? 1,
      maxMembers: unlimitedMembers ? 999 : maxMembers,
      nextDate: initial?.nextDate ?? '일정 협의 중',
      place: partnerPlace && partnerStore.trim() ? partnerStore.trim() : initial?.place ?? regionLabel,
      distanceKm: initial?.distanceKm ?? 0.5,
      createdOrder: initial?.createdOrder ?? 999,
      joined: true,
      host: initial?.host ?? true,
      description: description.trim(),
      genderLimit,
      partnerPlace,
      partnerStore: partnerPlace ? partnerStore.trim() || undefined : undefined,
      photos: photos.length > 0 ? photos.slice(0, 6) : undefined,
    });
    } catch {
      setSubmitError('모임을 등록하지 못했어요. 입력 내용을 유지했으니 로그인 상태와 연결을 확인하고 다시 시도해 주세요.');
    } finally { setSubmitting(false); }
  };

  const navButton = (label: string, disabled: boolean, onClick: () => void) => (
    <button
      type="button"
      disabled={disabled || submitting}
      onClick={onClick}
      className={`mt-4 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${disabled || submitting ? 'bg-gray-300' : 'bg-brand'}`}
    >
      {submitting ? '등록 중' : label}
    </button>
  );

  if (isEdit) {
    return (
      <div className="px-5 pb-6">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="모임 이름을 입력하세요 (예: 주말 산책 모임)"
          className="h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="모임 소개를 입력하세요."
          className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto">
          {MEETING_TOPICS.slice(1).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTopic(item)}
              aria-pressed={topic === item}
              className={`flex h-10 shrink-0 items-center justify-center rounded-full px-4 px-2.5 text-[15px] leading-none ${topic === item ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setTopic('기타')}
            aria-pressed={topic === '기타'}
            className={`flex h-10 shrink-0 items-center justify-center rounded-full px-4 px-2.5 text-[15px] leading-none ${topic === '기타' ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
          >
            기타
          </button>
        </div>
        {topic === '기타' ? (
          <input
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="주제를 직접 입력하세요."
            className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        ) : null}
        {navButton(submitLabel, !title.trim(), finish)}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="smooth-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-3">
      <p className="text-[15px] font-extrabold text-sub">단계 {step} / 3</p>

      {step === 1 ? (
        <>
          <p className="mt-3 text-[15px] font-extrabold text-ink">주제</p>
          <div className="no-scrollbar mt-2 flex gap-1 overflow-x-auto">
            {MEETING_TOPICS.slice(1).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTopic(item)}
                aria-pressed={topic === item}
                className={`flex h-10 shrink-0 items-center justify-center rounded-full px-4 px-2.5 text-[15px] leading-none ${topic === item ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTopic('기타')}
              aria-pressed={topic === '기타'}
              className={`flex h-10 shrink-0 items-center justify-center rounded-full px-4 px-2.5 text-[15px] leading-none ${topic === '기타' ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
            >
              기타
            </button>
          </div>
          {topic === '기타' ? (
            <input
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="주제를 직접 입력하세요."
              className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          ) : null}
          <p className="mt-4 text-[15px] font-extrabold text-ink">모임 이름</p>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value.slice(0, 50))}
            placeholder="모임 이름을 입력하세요 (예: 주말 산책 모임)"
            className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <p className="mt-1 text-[13px] font-semibold text-sub">이름은 2자 이상 50자까지 입력할 수 있어요. 지금 {title.trim().length}자예요.</p>
          <p className="mt-4 text-[15px] font-extrabold text-ink">활동 지역</p>
          <button
            type="button"
            onClick={() => setRegionPickerOpen(true)}
            className="mt-2 flex min-h-12 w-full items-center justify-between rounded-2xl border border-gray-200 px-4 text-left text-[15px] font-semibold text-ink active:bg-gray-50"
          >
            <span>{regionLabel}</span>
            <ChevronDown size={18} className="shrink-0 text-sub" />
          </button>
          <div className="h-20" />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px] font-extrabold text-gray-800">
            <input
              type="checkbox"
              checked={autoIntro}
              onChange={(e) => {
                setAutoIntro(e.target.checked);
                if (e.target.checked) {
                  const generated = `${regionLabel}에서 ${finalTopic} 모임 함께해요. ${title.trim() || '새 모임'}입니다.`;
                  setAutoIntroText(generated);
                  if (!description.trim()) setDescription(generated);
                } else if (autoIntroText && description.trim() === autoIntroText) {
                  setDescription('');
                  setAutoIntroText('');
                }
              }}
              className="h-5 w-5 accent-[#FF6F0F]"
            />
            소개 자동작성
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 200))}
            rows={4}
            placeholder="모임 소개를 입력하세요."
            className="mt-2 w-full resize-none rounded-2xl border border-gray-200 p-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <p className="mt-1 text-[13px] font-semibold text-sub">활동 중심으로 10자 이상 소개해 주세요. 공백 제외 지금 {introLength}자예요.</p>
          <p className="mt-4 text-[15px] font-extrabold text-ink">사진 (최대 6장)</p>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif"
            multiple
            className="hidden"
            aria-label="사진 선택"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
              e.target.value = '';
              if (picked.length === 0) return;
              const room = 6 - photos.length;
              if (room <= 0) {
                setPhotoNotice('사진은 최대 6장까지 올릴 수 있어요.');
                return;
              }
              if (picked.length > room) setPhotoNotice('사진은 최대 6장까지 올릴 수 있어 남은 사진만 추가했어요.');
              else setPhotoNotice('');
              const urls = picked.slice(0, room).map((f) => URL.createObjectURL(f));
              setPhotos((prev) => [...prev, ...urls].slice(0, 6));
            }}
          />
          <div className="mt-2 grid grid-cols-4 gap-[10px]">
            {photos.map((photo, i) => (
              <div key={`${photo}-${i}`} className="relative aspect-square">
                <img src={photo} alt={`모임 사진 ${i + 1}`} className="h-full w-full rounded-xl object-cover" />
                <button
                  type="button"
                  onClick={() => setRepresentativeIndex(i)}
                  aria-pressed={representativeIndex === i}
                  aria-label={`${i + 1}번째 사진을 대표 사진으로 지정`}
                  className={`absolute bottom-1 left-1 flex h-6 items-center justify-center rounded-md px-1.5 text-[12px] font-extrabold leading-none ${representativeIndex === i ? 'bg-brand text-white' : 'bg-[#1F2A44]/85 text-white'}`}
                >
                  대표
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhotos((prev) => prev.filter((_, idx) => idx !== i));
                    setRepresentativeIndex((prev) => (prev === i ? 0 : prev > i ? prev - 1 : prev));
                  }}
                  aria-label={`${i + 1}번째 사진 삭제`}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-[14px] font-extrabold leading-none text-white"
                >
                  ×
                </button>
              </div>
            ))}
            {photos.length < 6 ? (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                aria-label="사진 추가"
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#d1d5db] bg-[#f9fafb] text-sub"
              >
                <Camera size={22} />
                <span className="text-[12px] font-extrabold leading-none">{photos.length}/6</span>
              </button>
            ) : null}
          </div>
          {photoNotice ? <p className="mt-2 text-[13px] font-bold text-brand">{photoNotice}</p> : null}
          <p className="mt-2 text-[13px] font-semibold text-sub">사진은 최대 6장까지 올릴 수 있어요. 대표 사진을 누르면 표지 사진이 바뀌어요.</p>
          <div className="h-28" />
        </>
      ) : null}

      {step === 3 ? (
        <>
          <p className="mt-3 text-[15px] font-extrabold text-ink">참여 대상</p>
          <div className="mt-2 flex gap-1.5">
            {(['전체', '남성', '여성'] as const).map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setGenderLimit(label)}
                aria-pressed={genderLimit === label}
                className={`flex h-10 flex-1 items-center justify-center rounded-full px-2 text-[15px] leading-none ${genderLimit === label ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px] font-extrabold text-gray-800">
            <input
              type="checkbox"
              checked={unlimitedMembers}
              onChange={(e) => setUnlimitedMembers(e.target.checked)}
              className="h-5 w-5 accent-[#FF6F0F]"
            />
            정원 제한 없음
          </label>
          {!unlimitedMembers ? (
            <>
              <input
                value={maxMembersText}
                onChange={(e) => setMaxMembersText(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                inputMode="numeric"
                placeholder="모집 정원"
                aria-label="모집 정원"
                className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
              <p className="mt-1 text-[13px] font-semibold text-sub">정원을 입력해 주세요.</p>
            </>
          ) : null}
          <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px] font-extrabold text-gray-800">
            <input
              type="checkbox"
              checked={partnerPlace}
              onChange={(e) => setPartnerPlace(e.target.checked)}
              className="h-5 w-5 accent-[#FF6F0F]"
            />
            제휴 매장 장소
          </label>
          {partnerPlace ? (
            <input
              value={partnerStore}
              onChange={(e) => setPartnerStore(e.target.value)}
              placeholder="제휴 매장명을 입력하세요."
              className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          ) : null}
          <p className="mt-2 text-[14px] leading-relaxed font-semibold text-sub">고정 일정은 여기서 정하지 않고 모임 방에서 정해요.</p>
          <div className="h-28" />
        </>
      ) : null}
      </div>
      <div className="shrink-0 border-t border-line bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
        {step === 1 ? navButton('다음', !step1Valid, () => setStep(2)) : null}
        {step === 2 ? (
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className="flex h-[52px] flex-1 items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub">
              이전
            </button>
            <div className="flex-[2]">{navButton('다음', !step2Valid, () => setStep(3))}</div>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(2)} className="flex h-[52px] flex-1 items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub">
              이전
            </button>
            <div className="flex-[2]">{navButton(submitLabel, !step3Valid, finish)}</div>
          </div>
        ) : null}
        {submitError ? <p role="alert" className="mt-2 text-center text-[14px] font-bold text-brand">{submitError}</p> : null}
      </div>
      <RegionPanel
        open={regionPickerOpen}
        selection={activityRegion}
        onClose={() => setRegionPickerOpen(false)}
        onApply={setActivityRegion}
      />
    </div>
  );
}

function EventForm({ meetingId, onDone }: { meetingId: string; onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [place, setPlace] = useState('');
  const [capacityText, setCapacityText] = useState('10');
  const capacity = Number(capacityText.replace(/[^0-9]/g, '')) || 0;
  const valid = Boolean(title.trim() && date && place.trim() && capacity >= 1);

  return (
    <div className="px-5 pb-6">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="일정 제목"
        className="h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="일정 날짜"
          className="h-12 rounded-2xl border border-gray-200 px-3 text-[15px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <select
          value={time}
          onChange={(e) => setTime(e.target.value)}
          aria-label="일정 시간"
          className="h-12 rounded-2xl border border-gray-200 px-3 text-[15px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          {Array.from({ length: 25 }).map((_, i) => {
            const h = 9 + Math.floor(i / 2);
            const label = `${String(h).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`;
            return (
              <option key={label} value={label}>
                {label}
              </option>
            );
          })}
        </select>
      </div>
      <input
        value={place}
        onChange={(e) => setPlace(e.target.value)}
        placeholder="만날 장소 (선택하면 제휴 장소도 가능)"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <input
        value={capacityText}
        onChange={(e) => setCapacityText(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
        inputMode="numeric"
        placeholder="참석 정원"
        aria-label="참석 정원"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => {
          communityActions.addMeetingEvent({
            id: `ev-${Date.now()}`,
            meetingId,
            title: title.trim(),
            date,
            time,
            place: place.trim(),
            capacity,
            attendeeCount: 0,
            attending: false,
          });
          onDone();
        }}
        className={`mt-4 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
      >
        일정 만들기 완료
      </button>
    </div>
  );
}

function ChatScheduleForm({
  onDone,
}: {
  onDone: (title: string, when: string, place: string, capacity: number) => void;
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [place, setPlace] = useState('');
  const [capacityText, setCapacityText] = useState('10');
  const capacity = Number(capacityText.replace(/[^0-9]/g, '')) || 0;
  const valid = Boolean(title.trim() && date && place.trim() && capacity >= 1);

  return (
    <div className="px-5 pb-6">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="일정 제목"
        className="h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="일정 날짜"
          className="h-12 rounded-2xl border border-gray-200 px-3 text-[15px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <select
          value={time}
          onChange={(e) => setTime(e.target.value)}
          aria-label="일정 시간"
          className="h-12 rounded-2xl border border-gray-200 px-3 text-[15px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          {Array.from({ length: 25 }).map((_, i) => {
            const h = 9 + Math.floor(i / 2);
            const label = `${String(h).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`;
            return (
              <option key={label} value={label}>
                {label}
              </option>
            );
          })}
        </select>
      </div>
      <input
        value={place}
        onChange={(e) => setPlace(e.target.value)}
        placeholder="만날 장소"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <input
        value={capacityText}
        onChange={(e) => setCapacityText(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
        inputMode="numeric"
        placeholder="정원"
        aria-label="정원"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => onDone(title.trim(), `${date} ${time}`, place.trim(), capacity)}
        className={`mt-4 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
      >
        일정 제안 보내기
      </button>
    </div>
  );
}
