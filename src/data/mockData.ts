import type {
  Category,
  ChatRoom,
  Coupon,
  Experience,
  MarketItem,
  Meeting,
  NoticeItem,
  Region,
  WalletCoupon,
} from './types';

export const REGIONS: Region[] = [
  { id: 'sanbon', label: '산본동', detail: '산본1동 · 산본2동' },
  { id: 'sanbon1', label: '산본1동', detail: '산본역 인근' },
  { id: 'sanbon2', label: '산본2동', detail: '수리산역 인근' },
];

export const DEFAULT_REGION: Region = REGIONS[0];

export const CATEGORIES: Category[] = [
  { id: 'all', label: '전체', subs: [] },
  { id: 'food', label: '식당·맛집', subs: ['한식', '중식', '일식', '양식', '고기', '치킨', '피자', '분식', '주점', '반찬', '기타'] },
  { id: 'cafe', label: '카페·디저트', subs: ['카페', '베이커리', '디저트', '떡집', '아이스크림·빙수', '음료', '기타'] },
  { id: 'golf', label: '골프', subs: ['스크린골프', '골프연습장', '골프레슨', '골프장 부킹', '기타'] },
  { id: 'exercise', label: '운동·헬스', subs: ['헬스/PT', '필라테스', '요가', '테니스', '수영', '크로스핏·복싱', '개인 레슨', '기타'] },
  { id: 'beauty', label: '뷰티·미용', subs: ['미용실', '네일', '피부관리실', '마사지', '속눈썹', '왁싱', '바버샵', '기타'] },
  { id: 'life', label: '생활·편의', subs: ['세탁소', '빨래방', '옷수선', '청소', '반려동물', '안경', '학원', '세차', '카센터·정비', '인테리어·열쇠', '기타'] },
  { id: 'hospital', label: '병원·약국', subs: ['피부과', '성형외과', '치과', '안과', '정형외과', '내과', '한의원', '동네 약국', '이비인후과', '산부인과', '소아과', '동물병원', '기타'] },
];

export const SUB_CHIPS_BY_CATEGORY: Record<string, string[]> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.subs]),
);

export const COUPONS: Coupon[] = [
  {
    id: 'c1', storeName: '산본 로데오 분식', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'food', subCategory: '분식', benefit: '떡볶이 + 튀김 세트 1개',
    originalPrice: 12000, salePrice: 7900, discountRate: 34, distanceKm: 0.3,
    rating: 4.8, reviewCount: 214, dday: 2, popularity: 98, status: 'available', thumbBg: '#FFE9D6', phone: '031-123-4501',
    address: '경기 군포시 산본로 317, 산본1동', description: '산본역 인근 로데오거리 분식 맛집. 떡볶이와 튀김, 김밥을 한 번에 즐길 수 있는 세트 쿠폰입니다.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 12, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c2', storeName: '수리산 커피랩', regionId: 'sanbon2', regionLabel: '산본2동',
    categoryId: 'cafe', subCategory: '카페', benefit: '아메리카노 2잔 + 조각 케이크',
    originalPrice: 14000, salePrice: 8900, discountRate: 36, distanceKm: 0.6,
    rating: 4.9, reviewCount: 187, dday: 1, popularity: 95, status: 'available', thumbBg: '#F1F3F5', phone: '031-123-4502',
    address: '경기 군포시 산본로 385, 산본2동', description: '수리산역 도보 3분. 직접 로스팅한 원두로 만든 커피와 수제 케이크를 합리적인 가격에 만나보세요.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 8, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c3', storeName: '산본동 한솥밥집', regionId: 'sanbon', regionLabel: '산본동',
    categoryId: 'food', subCategory: '한식', benefit: '제육덮밥 정식 1인분',
    originalPrice: 11000, salePrice: 6900, discountRate: 37, distanceKm: 0.8,
    rating: 4.7, reviewCount: 302, dday: 3, popularity: 92, status: 'available', thumbBg: '#FFF3D6', phone: '031-123-4503',
    address: '경기 군포시 산본로 298, 산본동', description: '매일 아침 준비하는 반찬과 따뜻한 솥밥. 점심 특선으로 가장 많이 찾는 산본동 한식 쿠폰입니다.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 20, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c4', storeName: '산본 헤어온', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'beauty', subCategory: '미용실', benefit: '여성 커트 + 두피 케어',
    originalPrice: 35000, salePrice: 19900, discountRate: 43, distanceKm: 0.4,
    rating: 4.9, reviewCount: 156, dday: 0, popularity: 88, status: 'available', thumbBg: '#FFE8F1', phone: '031-123-4504',
    address: '경기 군포시 번영로 550, 산본1동', description: '산본 로데오거리 헤어샵. 1:1 상담 후 스타일링, 두피 스케일링까지 포함된 쿠폰입니다.',
    notice: '예약 시 쿠폰 보유 여부를 먼저 확인해 주세요.', isJob: false, stock: 5, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c5', storeName: '수리산 치킨하우스', regionId: 'sanbon2', regionLabel: '산본2동',
    categoryId: 'food', subCategory: '치킨', benefit: '후라이드 치킨 1마리',
    originalPrice: 19000, salePrice: 12900, discountRate: 32, distanceKm: 1.1,
    rating: 4.6, reviewCount: 421, dday: 5, popularity: 90, status: 'available', thumbBg: '#FFEDD5', phone: '031-123-4505',
    address: '경기 군포시 수리산로 58, 산본2동', description: '바삭한 후라이드 치킨 전문점. 포장 주문 시에도 쿠폰 사용이 가능합니다.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 15, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c6', storeName: '산본 주말 알바 모집', regionId: 'sanbon', regionLabel: '산본동',
    categoryId: 'exercise', subCategory: '헬스/PT', benefit: '주말 카페 보조 알바 지원',
    originalPrice: 10000, salePrice: 10000, discountRate: 0, distanceKm: 0.5,
    rating: 4.5, reviewCount: 32, dday: 4, popularity: 76, status: 'available', thumbBg: '#E6F7EE', phone: '031-123-4506',
    address: '경기 군포시 산본로 340, 산본동', description: '산본동 카페 주말 보조 알바를 모집합니다. 토·일 10:00–15:00, 시급 12,000원 협의.',
    notice: '지원 시 담당자가 연락드립니다.', isJob: true, jobPay: '시급 12,000원', jobTime: '토·일 10:00–15:00',
  },
  {
    id: 'c7', storeName: '산본베이커리', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'cafe', subCategory: '베이커리', benefit: '소금빵 4개 세트',
    originalPrice: 12000, salePrice: 7200, discountRate: 40, distanceKm: 0.2,
    rating: 4.8, reviewCount: 267, dday: 0, popularity: 93, status: 'available', thumbBg: '#FFF1D6', phone: '031-123-4507',
    address: '경기 군포시 산본로 365, 산본1동', description: '매일 새벽 구워내는 소금빵과 식빵 맛집. 아침 일찍 방문하면 따뜻한 빵을 만날 수 있습니다.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 30, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c8', storeName: '산본2동 중화반점', regionId: 'sanbon2', regionLabel: '산본2동',
    categoryId: 'food', subCategory: '한식', benefit: '짜장면 2인 세트',
    originalPrice: 16000, salePrice: 9800, discountRate: 39, distanceKm: 1.4,
    rating: 4.4, reviewCount: 198, dday: 7, popularity: 81, status: 'available', thumbBg: '#F8F9FA', phone: '031-123-4508',
    address: '경기 군포시 산본천로 210, 산본2동', description: '산본2동 주민들이 자주 찾는 중화반점. 짜장면과 탕수육 미니 세트를 쿠폰으로 만나보세요.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 9, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c9', storeName: '산본 네일스튜디오', regionId: 'sanbon', regionLabel: '산본동',
    categoryId: 'beauty', subCategory: '네일', benefit: '손젤 네일 시술 1회',
    originalPrice: 45000, salePrice: 27900, discountRate: 38, distanceKm: 0.9,
    rating: 4.7, reviewCount: 143, dday: 6, popularity: 84, status: 'available', thumbBg: '#FFE4E6', phone: '031-123-4509',
    address: '경기 군포시 산본로 401, 산본동', description: '산본동 네일샵. 기본 손젤부터 이달의 아트까지, 예약제로 운영됩니다.',
    notice: '예약 확정 후 방문 바랍니다.', isJob: false, stock: 6, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
  {
    id: 'c10', storeName: '산본 고기집', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'food', subCategory: '고기', benefit: '삼겹살 2인 세트',
    originalPrice: 22000, salePrice: 14900, discountRate: 32, distanceKm: 0.35,
    rating: 4.6, reviewCount: 356, dday: 2, popularity: 91, status: 'ended', thumbBg: '#FFE8D6', phone: '031-123-4510',
    address: '경기 군포시 산본로 322, 산본1동', description: '산본역 인근 고깃집. 삼겹살 세트를 합리적인 가격에 즐겨보세요.',
    notice: '주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.', isJob: false, stock: 0, closedWeekdays: [1], openTime: '10:00', closeTime: '21:00',
  },
];

export const INITIAL_WALLET: WalletCoupon[] = [
  { ...COUPONS[0], expiresAt: '2026-12-31', pinVerified: false },
  { ...COUPONS[1], expiresAt: '2026-12-30', pinVerified: false },
  { ...COUPONS[5], expiresAt: '2027-01-05', pinVerified: false },
];

export const EXPERIENCES: Experience[] = [
  {
    id: 'e1', storeName: '산본 로데오 분식', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'food', subCategory: '분식', title: '신메뉴 떡볶이 체험단',
    benefit: '떡볶이 세트 무료 제공', dday: 2, recruitCount: 5, applicantCount: 23,
    rating: 4.8, reviewCount: 214, thumbBg: '#FFE9D6',
    channels: ['블로그', '인스타그램', '유튜브'], description: '산본1동 분식 맛집의 신메뉴를 먼저 맛보고 솔직한 리뷰를 남겨주세요.',
  },
  {
    id: 'e2', storeName: '수리산 커피랩', regionId: 'sanbon2', regionLabel: '산본2동',
    categoryId: 'cafe', subCategory: '카페', title: '시즌 음료 체험단',
    benefit: '시즌 음료 2잔 무료', dday: 4, recruitCount: 3, applicantCount: 18,
    rating: 4.9, reviewCount: 187, thumbBg: '#F1F3F5',
    channels: ['인스타그램', '블로그'], description: '수리산역 인근 카페의 시즌 메뉴를 체험하고 사진 리뷰를 작성해 주세요.',
  },
  {
    id: 'e3', storeName: '산본 헤어온', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'beauty', subCategory: '미용실', title: '헤어 커트 체험단',
    benefit: '여성 커트 무료 체험', dday: 1, recruitCount: 2, applicantCount: 31,
    rating: 4.9, reviewCount: 156, thumbBg: '#FFE8F1',
    channels: ['인스타그램', '유튜브'], description: '산본 로데오거리 헤어샵에서 커트와 스타일링을 체험해 보세요.',
  },
  {
    id: 'e4', storeName: '산본베이커리', regionId: 'sanbon1', regionLabel: '산본1동',
    categoryId: 'cafe', subCategory: '베이커리', title: '소금빵 체험단',
    benefit: '소금빵 세트 무료 제공', dday: 6, recruitCount: 10, applicantCount: 42,
    rating: 4.8, reviewCount: 267, thumbBg: '#FFF1D6',
    channels: ['블로그', '인스타그램'], description: '산본동 베이커리 대표 메뉴 소금빵을 체험하고 후기를 남겨주세요.',
  },
  {
    id: 'e5', storeName: '산본동 한솥밥집', regionId: 'sanbon', regionLabel: '산본동',
    categoryId: 'food', subCategory: '한식', title: '점심 정식 체험단',
    benefit: '제육덮밥 정식 무료', dday: 8, recruitCount: 4, applicantCount: 12,
    rating: 4.7, reviewCount: 302, thumbBg: '#FFF3D6',
    channels: ['블로그'], description: '산본동 한식당의 점심 특선을 체험해 보세요.',
  },
];

export const INITIAL_NOTICES: NoticeItem[] = [
  { id: 'n1', title: '산본동 마감 특가가 시작됐어요', body: '오늘 자정까지 산본1동·산본2동 쿠폰 할인이 확대됩니다.', time: '10분 전', read: false, kind: 'coupon' },
  { id: 'n2', title: '체험단 모집 마감 임박', body: '산본 헤어온 체험단은 내일 마감됩니다. 지금 지원하세요.', time: '1시간 전', read: false, kind: 'experience' },
  { id: 'n3', title: '동네 모임 새 글이 올라왔어요', body: '산본동 산책 모임에서 새 일정이 공지됐습니다.', time: '어제', read: true, kind: 'community' },
];

export const MEETINGS: Meeting[] = [
  { id: 'm1', title: '산본 수리산 아침 산책', topic: '운동·산책', regionLabel: '산본2동', memberCount: 18, maxMembers: 30, nextDate: '내일 07:00', place: '수리산역 2번 출구 앞', distanceKm: 0.8, createdOrder: 2, joined: false, description: '수리산 둘레를 함께 걷는 아침 모임입니다. 가벼운 운동복과 편한 신발을 준비해 주세요.' },
  { id: 'm2', title: '산본 로데오 맛집 탐방', topic: '맛집', regionLabel: '산본1동', memberCount: 12, maxMembers: 20, nextDate: '토요일 12:00', place: '수리산 커피랩', distanceKm: 0.4, createdOrder: 4, joined: false, partnerPlace: true, partnerStore: '수리산 커피랩', description: '산본역 인근 맛집을 함께 탐방하는 모임입니다. 제휴 매장에서 만나 메뉴를 나눠 먹어요.' },
  { id: 'm3', title: '산본동 독서 모임', topic: '취미', regionLabel: '산본동', memberCount: 9, maxMembers: 15, nextDate: '일요일 14:00', place: '산본도서관 2층', distanceKm: 0.6, createdOrder: 1, joined: true, host: true, description: '산본동에서 책을 함께 읽는 모임입니다. 매주 목요일 저녁에 만납니다.' },
  { id: 'm4', title: '산본 주말 러닝 클럽', topic: '운동·산책', regionLabel: '산본동', memberCount: 24, maxMembers: 40, nextDate: '일요일 08:00', place: '산본천 산책로 입구', distanceKm: 1.1, createdOrder: 3, joined: false },
  { id: 'm5', title: '산본동 육아맘 모임', topic: '육아', regionLabel: '산본1동', memberCount: 7, maxMembers: 12, nextDate: '수요일 10:00', place: '산본도서관 어린이실 앞', distanceKm: 0.5, createdOrder: 5, joined: false, description: '산본동 육아맘들이 모여 육아 이야기를 나누는 가족 모임입니다. 유모차 산책도 함께해요.' },
];

export const MARKET_ITEMS: MarketItem[] = [
  { id: 'mk1', photos: ['유모차 앞모습', '유모차 옆모습', '바구니 상세'], likeCount: 7, chatCount: 3, title: '유모차 (상태 좋음)', category: '육아·생활', price: 45000, regionLabel: '산본1동', timeAgo: '20분 전', bg: '#FFF1E8', status: '판매중', description: '산본1동에서 직거래 가능합니다. 거의 새 제품입니다.', seller: '산본맘' },
  { id: 'mk2', photos: ['책상 전체', '의자 세트'], likeCount: 4, chatCount: 2, mine: true, title: '책상 + 의자 세트', category: '가구', price: 30000, regionLabel: '산본2동', timeAgo: '1시간 전', bg: '#F1F3F5', status: '판매중', description: '수리산역 인근 직거래. 분해 후 전달 가능합니다.', seller: '동네주민' },
  { id: 'mk3', photos: ['자전거 전체', '타이어 상세', '헬멧 포함'], likeCount: 11, chatCount: 5, title: '자전거 (성인용)', category: '스포츠', price: 70000, regionLabel: '산본동', timeAgo: '어제', bg: '#E6F7EE', status: '예약중', description: '타이어 상태 양호, 헬멧 포함입니다.', seller: '러닝맨' },
  { id: 'mk4', photos: ['전자레인지 전체'], likeCount: 2, chatCount: 1, mine: true, free: true, title: '전자레인지', category: '가전', price: 25000, regionLabel: '산본1동', timeAgo: '2일 전', bg: '#FFF3D6', status: '판매완료', description: '정상 작동합니다. 산본로데오 인근 전달.', seller: '주부9단' },
];

export const CHATS: ChatRoom[] = [
  { id: 'ch1', type: '모임', title: '산본동 독서 모임', lastMessage: '이번 주 책 정했어요!', time: '오전 10:12', unread: 2, meetingId: 'm3' },
  { id: 'ch2', type: '중고거래', title: '유모차 판매자님', lastMessage: '오늘 저녁 직거래 가능해요', time: '어제', unread: 1, itemId: 'mk1' },
  { id: 'ch3', type: '완료', title: '책상 거래 완료', lastMessage: '거래 완료했습니다. 감사합니다!', time: '3일 전', unread: 0, itemId: 'mk2', seller: true },
];

export const POPULAR_KEYWORDS = ['산본역 맛집', '수리산 커피', '떡볶이', '소금빵', '헤어 커트', '주말 알바'];
export const MARKET_CATEGORIES = ['전체', '육아·생활', '가구', '가전', '스포츠', '기타'];
export const MEETING_TOPICS = ['전체', '운동·산책', '맛집', '취미', '육아', '공부'];
export const MEETING_FEED_FILTERS = ['동네모임', '밥·술 번개', '운동·취미', '육아·가족', '동네생활'];
