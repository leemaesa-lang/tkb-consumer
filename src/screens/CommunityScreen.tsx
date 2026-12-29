import { useMemo, useState } from 'react';
import { Armchair, Bike, BookOpen, Camera, Check, MessageCircle, Plug, Plus, Send, Users, Baby } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { MARKET_CATEGORIES, MEETING_TOPICS } from '../data/mockData';
import { useAppStore } from '../hooks/useAppStore';
import { communityActions } from '../services/actions';
import type { MarketItem, Meeting } from '../data/types';
import { formatWon } from '../utils/format';


function MeetingIcon({ topic }: { topic: string }) {
  if (topic.includes('운동')) return <Users size={24} className="text-brand" />;
  if (topic.includes('맛집')) return <MessageCircle size={24} className="text-brand" />;
  if (topic.includes('취미')) return <BookOpen size={24} className="text-brand" />;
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
}

type TopTab = '모임' | '장터';
type MeetingTab = '홈' | '참여' | '내 모임' | '채팅';
type MeetingSort = '최신순' | '거리순' | '인기순';
type ChatTab = '모임' | '중고거래' | '완료';

export default function CommunityScreen({ onToast }: Props) {
  const state = useAppStore();
  const { meetings: MEETINGS, marketItems: MARKET_ITEMS, chats: CHATS, joinedMeetingIds: joinedIds, chatMessages } = state;
  const [topTab, setTopTab] = useState<TopTab>('모임');
  const [meetingTab, setMeetingTab] = useState<MeetingTab>('홈');
  const [topic, setTopic] = useState('전체');
  const [meetingSort, setMeetingSort] = useState<MeetingSort>('최신순');
  const [marketCategory, setMarketCategory] = useState('전체');
  const [selectedItem, setSelectedItem] = useState<MarketItem | null>(null);
  const [sellOpen, setSellOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [chatTab, setChatTab] = useState<ChatTab>('모임');
  const [chatInput, setChatInput] = useState('');
  const [activeChatTitle, setActiveChatTitle] = useState<string | null>(null);

  const meetings = useMemo(() => {
    let list = MEETINGS.filter((m) => m.regionLabel.includes('산본'));
    if (topic !== '전체') list = list.filter((m) => m.topic === topic);
    if (meetingTab === '참여') list = list.filter((m) => !joinedIds.includes(m.id));
    if (meetingTab === '내 모임') list = list.filter((m) => joinedIds.includes(m.id));
    if (meetingSort === '최신순') list = [...list].sort((a, b) => b.createdOrder - a.createdOrder);
    if (meetingSort === '거리순') list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    if (meetingSort === '인기순') list = [...list].sort((a, b) => b.memberCount - a.memberCount);
    return list;
  }, [topic, meetingTab, joinedIds, meetingSort]);

  const marketItems = useMemo(() => {
    return MARKET_ITEMS.filter((item) => {
      if (!item.regionLabel.includes('산본')) return false;
      if (marketCategory !== '전체' && item.category !== marketCategory) return false;
      return true;
    });
  }, [marketCategory]);

  const chats = useMemo(() => CHATS.filter((c) => c.type === chatTab), [chatTab]);

  const toggleJoin = (id: string, title: string) => {
    const joined = joinedIds.includes(id);
    communityActions.toggleJoin(id);
    onToast(joined ? `${title}에서 나갔어요.` : `${title}에 참여했어요.`);
  };

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    communityActions.sendChat(text);
    setChatInput('');
    window.setTimeout(() => {
      communityActions.receiveChat('네, 확인했습니다! 감사합니다.');
    }, 500);
  };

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
                    <li key={chat.id}>
                      <button
                        type="button"
                        onClick={() => setActiveChatTitle(chat.title)}
                        className="flex w-full items-center gap-3 border-b border-line bg-white py-3 text-left last:border-0"
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-canvas"><ChatIcon type={chat.type} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[17px] font-extrabold text-ink">{chat.title}</span>
                            <span className="shrink-0 text-[13px] text-sub">{chat.time}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[15px] font-semibold text-sub">{chat.lastMessage}</span>
                        </span>
                        {chat.unread > 0 ? (
                          <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-canvas px-1 text-[13px] font-extrabold text-sub">{chat.unread}</span>
                        ) : null}
                      </button>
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
                      <div className="flex gap-3">
                        <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl bg-canvas"><MeetingIcon topic={meeting.topic} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-[14px] font-semibold leading-normal text-sub">
                            <span>{meeting.topic}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Users size={12} /> {meeting.memberCount + (joined && !meeting.joined ? 1 : 0)}/{meeting.maxMembers}명
                            </span>
                          </p>
                          <h3 className="mt-1 truncate text-[17px] font-extrabold leading-normal text-ink">{meeting.title}</h3>
                          <p className="mt-1 truncate text-[14px] leading-normal text-sub">
                            {meeting.nextDate} · {meeting.place} · {meeting.regionLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleJoin(meeting.id, meeting.title)}
                            aria-pressed={joined}
                            className={`mt-2 inline-flex h-8 items-center px-1 text-[15px] font-extrabold leading-none ${
                              joined ? 'text-sub' : 'text-brand'
                            }`}
                          >
                            {joined ? '참여 중' : '참여하기'}
                          </button>
                        </div>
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
              onClick={() => setSellOpen(true)}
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
                      onClick={() => setSelectedItem(item)}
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
                        <span className="mt-1 block text-[17px] font-extrabold text-ink">{formatWon(item.price)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <BottomSheet open={Boolean(selectedItem)} onClose={() => setSelectedItem(null)}>
        {selectedItem ? (
          <div className="pb-6">
            <div className="flex h-[220px] items-center justify-center" style={{ backgroundColor: selectedItem.bg }}>
              <MarketIcon category={selectedItem.category} size={72} />
            </div>
            <div className="px-5 pt-4">
              <p className="text-[14px] font-extrabold text-brand">
                {selectedItem.category} · {selectedItem.regionLabel} · {selectedItem.timeAgo}
              </p>
              <h3 className="mt-1 text-[22px] font-extrabold text-ink">{selectedItem.title}</h3>
              <p className="mt-1 text-[22px] font-extrabold text-ink">{formatWon(selectedItem.price)}</p>
              <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">{selectedItem.description}</p>
              <p className="mt-2 text-[15px] font-semibold text-sub">판매자 · {selectedItem.seller}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  setTopTab('모임');
                  setMeetingTab('채팅');
                  setChatTab('중고거래');
                  setActiveChatTitle(`${selectedItem.title} 판매자님`);
                }}
                className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-extrabold text-white"
              >
                <MessageCircle size={18} /> 채팅하기
              </button>
            </div>
          </div>
        ) : null}
      </BottomSheet>

      <BottomSheet open={sellOpen} onClose={() => setSellOpen(false)} title="판매하기">
        <SellForm
          onDone={(item) => {
            communityActions.createMarketItem(item);
            setSellOpen(false);
            setMarketCategory('전체');
            onToast('판매 글이 등록됐어요. (목업)');
          }}
          onToast={onToast}
        />
      </BottomSheet>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="모임 만들기">
        <CreateMeetingForm
          onDone={(meeting) => {
            communityActions.createMeeting(meeting);
            setCreateOpen(false);
            setMeetingTab('내 모임');
            setTopic('전체');
            onToast('모임이 만들어졌어요. (목업)');
          }}
        />
      </BottomSheet>

      <BottomSheet open={Boolean(activeChatTitle)} onClose={() => setActiveChatTitle(null)} title={activeChatTitle ?? '채팅'}>
        <div className="flex min-h-[320px] flex-col px-4 pb-4">
          <div className="smooth-scroll flex-1 space-y-2 overflow-y-auto py-3">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                <span className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-[16px] leading-relaxed ${msg.from === 'me' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-gray-100 text-gray-800'}`}>
                  {msg.text}
                </span>
              </div>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendChat();
            }}
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="메시지를 입력하세요"
              className="h-12 flex-1 rounded-xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            <button type="submit" aria-label="전송" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Send size={19} />
            </button>
          </form>
        </div>
      </BottomSheet>
    </div>
  );
}

function SellForm({ onDone, onToast }: { onDone: (item: MarketItem) => void; onToast: (msg: string) => void }) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('기타');
  const [photos, setPhotos] = useState<string[]>([]);

  const valid = Boolean(title.trim() && price.trim());

  return (
    <div className="px-5 pb-6">
      <p className="text-[15px] font-semibold text-sub">사진은 최대 6장까지 등록할 수 있습니다.</p>
      <div className="mt-3 flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (photos.length >= 6) {
                onToast('사진은 최대 6장까지 등록할 수 있어요.');
                return;
              }
              setPhotos((prev) => [...prev, `${i + 1}`]);
            }}
            className="flex h-[52px] flex-1 items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-[20px]"
            aria-label={`사진 ${i + 1} 추가`}
          >
            {photos[i] ?? <Camera size={20} className="text-sub" />}
          </button>
        ))}
      </div>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="상품명을 입력하세요 (산본동 직거래)"
        className="mt-3 h-12 w-full rounded-2xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <input
        value={price}
        onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))}
        inputMode="numeric"
        placeholder="가격 (원)"
        className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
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
            id: `mk-new-${Date.now()}`,
            title: title.trim(),
            category,
            price: Number(price) || 0,
            regionLabel: '산본동',
            timeAgo: '방금 전',
            bg: '#FFF1E8',
            status: '판매중',
            description: '산본동 직거래 상품입니다.',
            seller: '산본주민',
          })
        }
        className={`mt-5 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
      >
        등록하기
      </button>
    </div>
  );
}

function CreateMeetingForm({ onDone }: { onDone: (meeting: Meeting) => void }) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('취미');
  const valid = Boolean(title.trim());

  return (
    <div className="px-5 pb-6">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="모임 이름을 입력하세요 (예: 산본동 산책 모임)"
        className="h-12 w-full rounded-2xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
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
            id: `m-new-${Date.now()}`,
            title: title.trim(),
            topic,
            regionLabel: '산본동',
            memberCount: 1,
            maxMembers: 20,
            nextDate: '일정 협의 중',
            place: '산본동',
            distanceKm: 0.5,
            createdOrder: 999,
            joined: true,
          })
        }
        className={`mt-4 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
      >
        만들기
      </button>
    </div>
  );
}
