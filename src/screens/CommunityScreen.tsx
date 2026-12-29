import { useMemo, useRef, useState } from 'react';
import {
  Armchair,
  Baby,
  Bike,
  BookOpen,
  CalendarCheck,
  Camera,
  Check,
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
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { MARKET_CATEGORIES, MEETING_TOPICS } from '../data/mockData';
import { useAppStore } from '../hooks/useAppStore';
import { communityActions } from '../services/actions';
import type { MarketItem, Meeting } from '../data/types';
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
  onToast: (message: string) => void;
  onReturnToWallet?: (tab: string) => void;
}

type TopTab = '모임' | '장터';
type MeetingTab = '홈' | '참여' | '내 모임' | '채팅';
type MeetingSort = '최신순' | '거리순' | '인기순';
type ChatTab = '모임' | '중고거래' | '완료';

export default function CommunityScreen({ onToast, onReturnToWallet }: Props) {
  const state = useAppStore();
  const {
    meetings: MEETINGS,
    marketItems: MARKET_ITEMS,
    chats: CHATS,
    joinedMeetingIds: joinedIds,
    chatMessages,
    activeChatId,
    chatReturn,
    meetingEvents,
    likedItemIds,
  } = state;

  const [topTab, setTopTab] = useState<TopTab>('모임');
  const [meetingTab, setMeetingTab] = useState<MeetingTab>('홈');
  const [topic, setTopic] = useState('전체');
  const [meetingSort, setMeetingSort] = useState<MeetingSort>('최신순');
  const [marketCategory, setMarketCategory] = useState('전체');
  const [selectedItem, setSelectedItem] = useState<MarketItem | null>(null);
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
    const label = file.name.replace(/\.[^.]+$/, '') || '첨부 사진';
    communityActions.sendPhoto(activeChat.id, label);
    setChatPlusOpen(false);
    onToast('사진이 전송됐어요.');
  };
  const [chatScheduleOpen, setChatScheduleOpen] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [deleteItemOpen, setDeleteItemOpen] = useState(false);
  const [deleteChatOpen, setDeleteChatOpen] = useState(false);

  const selectedMeeting = MEETINGS.find((m) => m.id === selectedMeetingId) ?? null;
  const activeChat = CHATS.find((c) => c.id === activeChatId) ?? null;
  const activeMessages = activeChat ? chatMessages.filter((m) => m.roomId === activeChat.id) : [];

  const meetings = useMemo(() => {
    let list = MEETINGS.filter((m) => m.regionLabel.includes('산본'));
    if (topic !== '전체') list = list.filter((m) => m.topic === topic);
    if (meetingTab === '참여') list = list.filter((m) => !joinedIds.includes(m.id));
    if (meetingTab === '내 모임') list = list.filter((m) => joinedIds.includes(m.id));
    if (meetingSort === '최신순') list = [...list].sort((a, b) => b.createdOrder - a.createdOrder);
    if (meetingSort === '거리순') list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    if (meetingSort === '인기순') list = [...list].sort((a, b) => b.memberCount - a.memberCount);
    return list;
  }, [MEETINGS, topic, meetingTab, joinedIds, meetingSort]);

  const marketItems = useMemo(() => {
    return MARKET_ITEMS.filter((item) => {
      if (!item.regionLabel.includes('산본')) return false;
      if (marketCategory !== '전체' && item.category !== marketCategory) return false;
      return true;
    });
  }, [MARKET_ITEMS, marketCategory]);

  const chats = useMemo(() => CHATS.filter((c) => c.type === chatTab), [CHATS, chatTab]);

  const toggleJoin = (meeting: Meeting) => {
    const joined = joinedIds.includes(meeting.id);
    if (!joined && meeting.memberCount >= meeting.maxMembers) {
      onToast('정원이 찼어요. 가입할 수 없어요.');
      return;
    }
    communityActions.toggleJoin(meeting.id);
    onToast(joined ? `${meeting.title}에서 나갔어요.` : `${meeting.title}에 참여했어요.`);
  };

  const openMeetingChat = (meeting: Meeting) => {
    const roomId = communityActions.ensureMeetingChat(meeting);
    communityActions.openChat(roomId, { kind: '모임상세', meetingId: meeting.id });
  };

  const openMarketChat = (item: MarketItem) => {
    if (item.mine) {
      onToast('내 상품에는 채팅을 시작할 수 없어요.');
      return;
    }
    if (item.status === '판매완료') {
      onToast('거래완료된 상품은 채팅을 시작할 수 없어요.');
      return;
    }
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
      onToast('차단한 상대에게는 메시지를 보낼 수 없어요.');
      return;
    }
    communityActions.sendChat(activeChat.id, text);
    setChatInput('');
    window.setTimeout(() => {
      communityActions.receiveChat(activeChat.id, '네, 확인했습니다. 감사합니다.');
    }, 500);
  };

  const photosOf = (item: MarketItem) => item.photos && item.photos.length > 0 ? item.photos : ['대표 사진'];

  const similarItems = selectedItem
    ? MARKET_ITEMS.filter((m) => m.id !== selectedItem.id && m.regionLabel.includes('산본')).slice(0, 4)
    : [];

  return (
    <div className="relative pb-24">
      <div className="sticky top-0 z-20 border-b border-line bg-white px-4 py-3">
        <div className="flex gap-2">
          {(['모임', '장터'] as TopTab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTopTab(item)}
              aria-pressed={topTab === item}
              className={`flex h-11 flex-1 items-center justify-center rounded-xl text-[17px] leading-none ${
                topTab === item ? 'bg-[#111111] font-extrabold text-white' : 'bg-canvas font-bold text-sub'
              }`}
            >
              {item === '모임' ? '동네 모임' : '동네 장터'}
            </button>
          ))}
        </div>
      </div>

      {topTab === '모임' ? (
        <>
          <div className="no-scrollbar flex gap-3 overflow-x-auto border-b border-line bg-white px-4 py-3" aria-label="추천 모임">
            {MEETINGS.filter((m) => m.regionLabel.includes('산본')).map((meeting) => (
              <button
                key={meeting.id}
                type="button"
                onClick={() => {
                  setMeetingTab('홈');
                  setTopic(meeting.topic);
                  setSelectedMeetingId(meeting.id);
                }}
                className="w-[72px] shrink-0 text-left"
              >
                <span className="relative flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-2xl bg-canvas">
                  <MeetingIcon topic={meeting.topic} />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-xl bg-brand" />
                </span>
                <span className="mt-1.5 block truncate text-center text-[14px] font-semibold leading-normal text-ink">{meeting.title}</span>
              </button>
            ))}
          </div>

          <div className="border-b border-line bg-white px-4">
            <div className="flex gap-2 py-2.5" role="tablist" aria-label="모임 보기">
              {(['홈', '참여', '내 모임'] as MeetingTab[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={meetingTab === item}
                  onClick={() => setMeetingTab(item)}
                  className={`flex h-10 flex-1 items-center justify-center rounded-xl text-[16px] leading-none ${
                    meetingTab === item ? 'bg-[#111111] font-extrabold text-white' : 'bg-canvas font-extrabold text-sub'
                  }`}
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMeetingTab('채팅')}
                aria-pressed={meetingTab === '채팅'}
                className={`flex h-10 items-center justify-center px-2 text-[15px] font-extrabold leading-none ${
                  meetingTab === '채팅' ? 'text-[#111111]' : 'text-sub'
                }`}
              >
                채팅
              </button>
            </div>
            {meetingTab !== '채팅' ? (
              <>
                <div className="no-scrollbar flex gap-1 overflow-x-auto" aria-label="모임 카테고리">
                  {MEETING_TOPICS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTopic(item)}
                      aria-pressed={topic === item}
                      className={`relative flex h-11 shrink-0 items-center px-2.5 text-[15px] leading-none ${
                        topic === item ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
                      }`}
                    >
                      {item}
                      {topic === item ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1 pb-1" aria-label="모임 정렬">
                  {(['최신순', '거리순', '인기순'] as MeetingSort[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setMeetingSort(item)}
                      aria-pressed={meetingSort === item}
                      className={`relative flex h-10 items-center px-2.5 text-[15px] leading-none ${
                        meetingSort === item ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
                      }`}
                    >
                      {item}
                      {meetingSort === item ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {meetingTab === '채팅' ? (
            <section className="border-b border-line bg-white px-4">
              <div className="flex gap-1">
                {(['모임', '중고거래', '완료'] as ChatTab[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setChatTab(item)}
                    aria-pressed={chatTab === item}
                    className={`relative flex h-11 flex-1 items-center justify-center text-[16px] leading-none ${
                      chatTab === item ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
                    }`}
                  >
                    {item}
                    {chatTab === item ? <span className="absolute inset-x-3 bottom-0 h-[2px] bg-[#111111]" /> : null}
                  </button>
                ))}
              </div>
              {chats.length === 0 ? (
                <p className="py-14 text-center text-[16px] font-extrabold text-sub">채팅이 없어요.</p>
              ) : (
                <ul className="bg-white">
                  {chats.map((chat) => (
                    <li key={chat.id} className="flex items-center gap-1 border-b border-line last:border-0">
                      <button
                        type="button"
                        onClick={() => communityActions.openChat(chat.id, { kind: '목록' })}
                        className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left"
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-canvas"><ChatIcon type={chat.type} /></span>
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
              )}
            </section>
          ) : meetings.length === 0 ? (
            <p className="bg-white px-4 py-16 text-center text-[16px] font-extrabold text-sub">해당 모임이 없어요.</p>
          ) : (
            <section className="bg-white">
              <ul className="bg-white">
                {meetings.map((meeting) => {
                  const joined = joinedIds.includes(meeting.id);
                  return (
                    <li key={meeting.id} className="border-b border-line bg-white px-4 py-3">
                      <button type="button" onClick={() => setSelectedMeetingId(meeting.id)} className="flex w-full gap-3 text-left">
                        <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl bg-canvas"><MeetingIcon topic={meeting.topic} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-[14px] font-semibold leading-normal text-sub">
                            <span>{meeting.topic}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Users size={12} /> {meeting.memberCount}/{meeting.maxMembers}명
                            </span>
                          </span>
                          <span className="mt-1 block truncate text-[17px] font-extrabold leading-normal text-ink">{meeting.title}</span>
                          <span className="mt-1 block truncate text-[14px] leading-normal text-sub">
                            {meeting.nextDate} · {meeting.place} · {meeting.regionLabel}
                          </span>
                        </span>
                      </button>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => toggleJoin(meeting)}
                          aria-pressed={joined}
                          className={`inline-flex h-10 flex-1 items-center justify-center rounded-xl text-[15px] font-extrabold ${
                            joined ? 'bg-canvas text-sub' : 'bg-brand text-white'
                          }`}
                        >
                          {joined ? '참여 중 · 탈퇴하기' : '참여하기'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMeetingId(meeting.id)}
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                        >
                          모임 보기
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            aria-label="모임 만들기"
            className="absolute bottom-4 right-4 flex h-[52px] w-[52px] items-center justify-center rounded-xl bg-brand text-white shadow-fab"
          >
            <Plus size={26} />
          </button>
        </>
      ) : (
        <>
          <div className="border-b border-line bg-white px-4">
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {MARKET_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMarketCategory(cat)}
                  aria-pressed={marketCategory === cat}
                  className={`relative flex h-11 shrink-0 items-center px-2.5 text-[15px] leading-none ${
                    marketCategory === cat ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
                  }`}
                >
                  {cat}
                  {marketCategory === cat ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setSellOpen(true);
              }}
              className="flex h-10 items-center gap-1.5 text-[15px] font-extrabold text-sub"
            >
              <Camera size={16} /> 판매하기
            </button>
          </div>

          <section className="bg-white">
            {marketItems.length === 0 ? (
              <p className="px-4 py-14 text-center text-[16px] font-extrabold text-sub">등록된 상품이 없어요.</p>
            ) : (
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
                      <span className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl" style={{ backgroundColor: item.bg }}>
                        <MarketIcon category={item.category} size={34} />
                        <span className="absolute left-1.5 top-1.5 rounded-lg bg-canvas px-1.5 py-0.5 text-[13px] font-extrabold leading-none text-sub">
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
            )}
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
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-canvas text-sub"
              >
                <ChevronLeft size={20} />
              </button>
              <h3 className="min-w-0 flex-1 truncate text-[19px] font-extrabold text-ink">{selectedMeeting.title}</h3>
            </div>
            <div className="flex h-[160px] items-center justify-center bg-canvas">
              <MeetingIcon topic={selectedMeeting.topic} />
            </div>
            <div className="px-5 pt-4">
              <p className="text-[14px] font-extrabold text-brand">
                {selectedMeeting.topic} · {selectedMeeting.regionLabel}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold text-sub">
                <Users size={15} /> {selectedMeeting.memberCount}/{selectedMeeting.maxMembers}명 참여 중
              </p>
              <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">
                {selectedMeeting.description ?? '산본동 모임입니다. 일정과 장소를 확인하고 편하게 참여해 주세요.'}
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
                    className="flex h-10 items-center gap-1 rounded-xl bg-canvas px-3 text-[14px] font-extrabold text-sub"
                  >
                    <CalendarCheck size={15} /> 일정 만들기
                  </button>
                </div>
                {meetingEvents.filter((e) => e.meetingId === selectedMeeting.id).length === 0 ? (
                  <p className="mt-2 text-[14px] font-semibold text-sub">등록된 일정이 없어요.</p>
                ) : (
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
                            onClick={() => {
                              communityActions.toggleEventAttending(event.id);
                              onToast(event.attending ? '일정 참석이 취소됐어요.' : '일정에 참석해요.');
                            }}
                            className={`mt-2 flex h-10 w-full items-center justify-center rounded-xl text-[15px] font-extrabold ${
                              event.attending ? 'bg-canvas text-sub' : 'bg-brand text-white'
                            }`}
                          >
                            {event.attending ? '참석 취소' : '참석하기'}
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleJoin(selectedMeeting)}
                  className={`flex h-[52px] items-center justify-center rounded-xl text-[16px] font-extrabold ${
                    joinedIds.includes(selectedMeeting.id) ? 'bg-canvas text-sub' : 'bg-brand text-white'
                  }`}
                >
                  {joinedIds.includes(selectedMeeting.id) ? '탈퇴하기' : '가입하기'}
                </button>
                <button
                  type="button"
                  onClick={() => openMeetingChat(selectedMeeting)}
                  className="flex h-[52px] items-center justify-center gap-1.5 rounded-xl bg-canvas text-[16px] font-extrabold text-sub"
                >
                  <MessageCircle size={17} /> 채팅방 열기
                </button>
              </div>

              {selectedMeeting.host ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMeetingEditOpen(true)}
                    className="flex h-11 items-center justify-center rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                  >
                    모임 수정하기
                  </button>
                  <button
                    type="button"
                    onClick={() => setDissolveOpen(true)}
                    className="flex h-11 items-center justify-center rounded-xl bg-canvas text-[15px] font-extrabold text-brand"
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
              setMeetingTab('내 모임');
              onToast('모임이 수정됐어요.');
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
            <button type="button" onClick={() => setDissolveOpen(false)} className="flex h-[52px] items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub">
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedMeeting) communityActions.dissolveMeeting(selectedMeeting.id);
                setDissolveOpen(false);
                setSelectedMeetingId(null);
                setMeetingTab('내 모임');
                onToast('모임이 해제됐어요.');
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
              onToast('일정이 만들어졌어요.');
            }}
          />
        ) : null}
      </BottomSheet>

      {/* 장터 상세 */}
      <BottomSheet open={Boolean(selectedItem)} onClose={() => setSelectedItem(null)}>
        {selectedItem ? (
          <div className="pb-6">
            <div className="relative flex h-[220px] items-center justify-center" style={{ backgroundColor: selectedItem.bg }}>
              <MarketIcon category={selectedItem.category} size={72} />
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[13px] font-extrabold text-white">
                {photosOf(selectedItem)[photoIndex]} · {photoIndex + 1}/{photosOf(selectedItem).length}
              </span>
              {photosOf(selectedItem).length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="이전 사진"
                    onClick={() => setPhotoIndex((v) => (v - 1 + photosOf(selectedItem).length) % photosOf(selectedItem).length)}
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="다음 사진"
                    onClick={() => setPhotoIndex((v) => (v + 1) % photosOf(selectedItem).length)}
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
                  {selectedItem.category} · {selectedItem.regionLabel} · {selectedItem.timeAgo}
                </p>
                <button
                  type="button"
                  onClick={() => communityActions.toggleLikeItem(selectedItem.id)}
                  aria-label="상품 찜하기"
                  aria-pressed={likedItemIds.includes(selectedItem.id)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas"
                >
                  <Star size={18} className={likedItemIds.includes(selectedItem.id) ? 'fill-amber-400 text-amber-400' : 'text-sub'} />
                </button>
              </div>
              <h3 className="mt-1 text-[22px] font-extrabold text-ink">{selectedItem.title}</h3>
              <p className="mt-1 text-[22px] font-extrabold text-ink">{selectedItem.free ? '나눔' : formatWon(selectedItem.price)}</p>
              <p className="mt-1 flex items-center gap-3 text-[14px] font-semibold text-sub">
                <span className="inline-flex items-center gap-1"><Star size={13} /> 관심 {selectedItem.likeCount ?? 0}</span>
                <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> 채팅 {selectedItem.chatCount ?? 0}</span>
                <span>{selectedItem.status}</span>
              </p>
              <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">{selectedItem.description}</p>
              <p className="mt-2 text-[15px] font-semibold text-sub">판매자 · {selectedItem.seller}</p>

              {selectedItem.mine ? (
                <div className="mt-5">
                  <p className="text-[14px] font-extrabold text-sub">판매 상태</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['판매중', '예약중', '판매완료'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={selectedItem.status === status}
                        onClick={() => {
                          communityActions.setMarketItemStatus(selectedItem.id, status);
                          setSelectedItem({ ...selectedItem, status });
                          onToast(`판매 상태가 ${status}으로 바뀌었어요.`);
                        }}
                        className={`flex h-11 items-center justify-center rounded-xl text-[15px] font-extrabold ${
                          selectedItem.status === status ? 'bg-brand text-white' : 'bg-canvas text-sub'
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
                      className="flex h-[52px] items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub"
                    >
                      수정하기
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteItemOpen(true)}
                      className="flex h-[52px] items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-brand"
                    >
                      삭제하기
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={selectedItem.status === '판매완료'}
                  onClick={() => openMarketChat(selectedItem)}
                  className={`mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[17px] font-extrabold text-white ${
                    selectedItem.status === '판매완료' ? 'bg-gray-300' : 'bg-brand'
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
            <button type="button" onClick={() => setDeleteItemOpen(false)} className="flex h-[52px] items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub">
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedItem) communityActions.deleteMarketItem(selectedItem.id);
                setDeleteItemOpen(false);
                setSelectedItem(null);
                onToast('상품이 삭제됐어요.');
              }}
              className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              삭제하기
            </button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet open={sellOpen} onClose={() => setSellOpen(false)} title={editingItem ? '상품 수정하기' : '판매하기'}>
        <SellForm
          key={editingItem?.id ?? 'new'}
          initial={editingItem}
          onDone={(item) => {
            if (editingItem) {
              communityActions.updateMarketItem(item);
              setSelectedItem(item);
              onToast('상품이 수정됐어요.');
            } else {
              communityActions.createMarketItem(item);
              setMarketCategory('전체');
              onToast('판매 글이 등록됐어요.');
            }
            setSellOpen(false);
            setEditingItem(null);
          }}
          onToast={onToast}
        />
      </BottomSheet>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="모임 만들기">
        <MeetingForm
          submitLabel="만들기"
          onDone={(meeting) => {
            communityActions.createMeeting(meeting);
            setCreateOpen(false);
            setMeetingTab('내 모임');
            setTopic('전체');
            onToast('모임이 만들어졌어요.');
          }}
        />
      </BottomSheet>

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
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas text-sub"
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
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                >
                  <Flag size={15} /> 신고하기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    communityActions.setBlocked(activeChat.id, !activeChat.blocked);
                    onToast(activeChat.blocked ? '차단이 해제됐어요.' : '상대가 차단됐어요.');
                  }}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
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
                    className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-brand"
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
                            onToast(`상품 상태가 ${status}으로 바뀌었어요.`);
                          }}
                          className="flex h-10 items-center justify-center rounded-xl bg-canvas text-[14px] font-extrabold text-sub"
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {activeChat.blocked ? (
              <p className="mt-2 rounded-xl bg-canvas px-3 py-2 text-center text-[14px] font-extrabold text-sub">
                차단한 상대입니다. 메시지를 보낼 수 없어요.
              </p>
            ) : null}

            <div className="smooth-scroll flex-1 space-y-2 overflow-y-auto py-3">
              {activeMessages.length === 0 ? (
                <p className="py-10 text-center text-[15px] font-extrabold text-sub">아직 주고받은 메시지가 없어요.</p>
              ) : (
                activeMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                    {msg.kind === '사진' ? (
                      <span className="max-w-[75%] rounded-2xl rounded-bl-md bg-gray-100 px-3.5 py-2.5 text-[15px] font-extrabold text-gray-800">
                        사진 · {msg.photoLabel ?? msg.text}
                      </span>
                    ) : msg.kind === '일정' ? (
                      <span className="max-w-[80%] rounded-2xl rounded-bl-md bg-brand-light px-3.5 py-2.5 text-[15px] font-extrabold text-ink">
                        일정 제안 · {msg.scheduleTitle}
                        <span className="block text-[13px] font-semibold text-sub">
                          {msg.scheduleWhen} · {msg.schedulePlace} · 정원 {msg.scheduleCapacity}명
                        </span>
                      </span>
                    ) : (
                      <span className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-[16px] leading-relaxed ${msg.from === 'me' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-gray-100 text-gray-800'}`}>
                        {msg.text}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            <input
              ref={chatPhotoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="채팅 사진 파일 선택"
              onChange={(e) => handleChatPhoto(e.target.files?.[0])}
            />
            {chatPlusOpen ? (
              <div className="mb-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => chatPhotoInputRef.current?.click()}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                >
                  <Camera size={16} /> 사진 올리기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChatPlusOpen(false);
                    setChatScheduleOpen(true);
                  }}
                  className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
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
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-canvas text-sub"
              >
                <Plus size={19} />
              </button>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={activeChat.blocked ? '차단되어 메시지를 보낼 수 없어요.' : '메시지를 입력하세요'}
                disabled={activeChat.blocked}
                className="h-12 min-w-0 flex-1 rounded-xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-canvas"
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
              onToast('일정 제안이 전송됐어요.');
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
            disabled={!reportReason.trim()}
            onClick={() => {
              setReportOpen(false);
              onToast('신고가 접수됐어요.');
            }}
            className={`mt-3 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${reportReason.trim() ? 'bg-brand' : 'bg-gray-300'}`}
          >
            신고 접수하기
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={deleteChatOpen} onClose={() => setDeleteChatOpen(false)} title="완료 대화 삭제">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">
            완료 목록에서 이 대화를 삭제합니다. 거래나 모임 상태 자체는 바뀌지 않습니다.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDeleteChatOpen(false)} className="flex h-[52px] items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub">
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeChat) communityActions.deleteCompletedChat(activeChat.id);
                setDeleteChatOpen(false);
                onToast('완료 대화가 삭제됐어요.');
              }}
              className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              삭제하기
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}

function SellForm({
  onDone,
  onToast,
  initial,
}: {
  onDone: (item: MarketItem) => void;
  onToast: (msg: string) => void;
  initial?: MarketItem | null;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [category, setCategory] = useState(initial?.category ?? '기타');
  const [free, setFree] = useState(initial?.free ?? false);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);

  const valid = Boolean(title.trim() && (free || price.trim()));

  return (
    <div className="px-5 pb-6">
      <p className="text-[15px] font-semibold text-sub">사진은 최대 6장까지 등록할 수 있습니다.</p>
      <div className="mt-3 flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (photos[i]) {
                setPhotos((prev) => prev.filter((_, idx) => idx !== i));
                return;
              }
              if (photos.length >= 6) {
                onToast('사진은 최대 6장까지 등록할 수 있어요.');
                return;
              }
              setPhotos((prev) => [...prev, `${i + 1}번째 사진`]);
            }}
            className="flex h-[52px] flex-1 items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-[13px] font-extrabold text-sub"
            aria-label={photos[i] ? `사진 ${i + 1} 삭제` : `사진 ${i + 1} 추가`}
          >
            {photos[i] ?? <Camera size={20} className="text-sub" />}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[13px] font-semibold text-sub">등록한 사진을 누르면 삭제돼요. 첫 사진이 대표 사진입니다.</p>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="상품명을 입력하세요 (산본동 직거래)"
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
            className={`relative flex h-11 shrink-0 items-center px-2.5 text-[15px] leading-none ${category === cat ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'}`}
          >
            {cat}
            {category === cat ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={!valid}
        onClick={() =>
          onDone({
            id: initial?.id ?? `mk-new-${Date.now()}`,
            title: title.trim(),
            category,
            price: free ? 0 : Number(price) || 0,
            free,
            photos: photos.length > 0 ? photos : ['대표 사진'],
            regionLabel: initial?.regionLabel ?? '산본동',
            timeAgo: initial?.timeAgo ?? '방금 전',
            bg: initial?.bg ?? '#FFF1E8',
            status: initial?.status ?? '판매중',
            description: description.trim() || '산본동 직거래 상품입니다.',
            seller: initial?.seller ?? '산본주민',
            mine: true,
            likeCount: initial?.likeCount ?? 0,
            chatCount: initial?.chatCount ?? 0,
          })
        }
        className={`mt-5 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
      >
        {initial ? '수정 완료' : '상품 올리기'}
      </button>
    </div>
  );
}

function MeetingForm({
  onDone,
  initial,
  submitLabel,
}: {
  onDone: (meeting: Meeting) => void;
  initial?: Meeting | null;
  submitLabel: string;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [topic, setTopic] = useState(initial?.topic ?? '취미');
  const [place, setPlace] = useState(initial?.place ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const valid = Boolean(title.trim());

  return (
    <div className="px-5 pb-6">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="모임 이름을 입력하세요 (예: 산본동 산책 모임)"
        className="h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <input
        value={place}
        onChange={(e) => setPlace(e.target.value)}
        placeholder="모임 장소 (예: 산본도서관 2층)"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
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
            className={`relative flex h-11 shrink-0 items-center px-2.5 text-[15px] leading-none ${topic === item ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'}`}
          >
            {item}
            {topic === item ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={!valid}
        onClick={() =>
          onDone({
            id: initial?.id ?? `m-new-${Date.now()}`,
            title: title.trim(),
            topic,
            regionLabel: initial?.regionLabel ?? '산본동',
            memberCount: initial?.memberCount ?? 1,
            maxMembers: initial?.maxMembers ?? 20,
            nextDate: initial?.nextDate ?? '일정 협의 중',
            place: place.trim() || '산본동',
            distanceKm: initial?.distanceKm ?? 0.5,
            createdOrder: initial?.createdOrder ?? 999,
            joined: true,
            host: initial?.host ?? true,
            description: description.trim() || '산본동 모임입니다.',
          })
        }
        className={`mt-4 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
      >
        {submitLabel}
      </button>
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
            attendeeCount: 1,
            attending: true,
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
