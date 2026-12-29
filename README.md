# 소비자앱 (산본동 전용 목업 PWA)

첨부 명세를 기준으로 기존 코드·저장소·서버 설정을 참조하지 않고 새 폴더에서 처음부터 만든 소비자앱 프런트엔드입니다. 백엔드 없이 목업 데이터와 상태 관리로 모든 메뉴·탭·시트·필터·버튼이 동작합니다.

## 핵심 고정 사항

- 지역은 **산본동 권역(산본동·산본1동·산본2동)만** 노출됩니다. 다른 지역 샘플 데이터는 포함하지 않았습니다.
- 기본 지역은 **산본동**으로 고정됩니다. 지역 선택 패널과 ‘현 위치’ 버튼은 있지만, 어떤 동네를 눌러도 산본동 권역 목록만 섞이지 않게 처리됩니다.
- 디자인은 **선명한 카드형**입니다. 상단은 흰색 배경, 왼쪽 산본동 선택 + 현 위치, 오른쪽 검색·알림. 카드는 왼쪽 할인율 배지·별표 썸네일, 오른쪽 매장명·D-day·혜택명·취소선 정가·굵은 할인가·쿠폰받기 구조입니다.
- 오늘의 마감 특가 플로팅 버튼과 닫기 X는 카드 위를 덮지 않도록 **하단 메뉴 바 바로 위 오른쪽**에 고정됩니다.
- 하단 5개 탭: 쿠폰&알바 / 쿠폰함 / 체험단 / 커뮤니티 / 설정. 커뮤니티 안에는 동네 모임·동네 장터만 있습니다(동네 게시판 탭 없음).
- 소비자앱에 **쿠폰 생성 메뉴는 없습니다.**
- PIN 평문은 브라우저 저장소(localStorage 등)에 저장하지 않습니다. PIN 입력값은 화면 상태에만 잠깐 존재하고 확인 후 초기화됩니다.

## 모바일 기준

- `viewport-fit=cover` + `env(safe-area-inset-top/bottom)` 적용
- 430px 이하: 프레임 없이 100dvh 전체화면
- 넓은 화면: 가운데 약 390px × 최대 844px, 테두리 10px, 모서리 40px 스마트폰 프레임
- 상단 바 58px + 하단 바 76px 고정, 가운데만 세로 스크롤
- 입력창 기본 16px 이상으로 iPhone Safari 자동 확대 방지, 바텀 시트는 dvh 단위 사용

## 실행

```bash
pnpm install
pnpm dev   # http://localhost:3000
```

빌드 검증:

```bash
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/vite build
# dist/index.html 생성 확인 완료
```

## 파일 구조

```text
consumer/
├─ index.html                  # viewport-fit, PWA 메타
├─ package.json
├─ vite.config.ts
├─ tailwind.config.js
├─ postcss.config.js
├─ tsconfig.json
├─ public/
│  ├─ icon.svg
│  ├─ manifest.webmanifest    # PWA 매니페스트
│  └─ manus-routes.json
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                 # 전역 상태·화면 전환·시트 연결
│  ├─ index.css               # 프레임·안전 영역·터치 피드백
│  ├─ data/
│  │  ├─ types.ts
│  │  └─ mockData.ts          # 산본동 전용 목업 데이터
│  ├─ services/
│  │  └─ api.ts               # API 인터페이스 분리 (추후 실제 API 연결 지점)
│  ├─ utils/
│  │  └─ format.ts
│  ├─ components/
│  │  ├─ TopBar.tsx           # 지역·현 위치·검색·알림 (58px)
│  │  ├─ BottomNav.tsx        # 하단 5개 대메뉴 (76px, 활성 주황)
│  │  ├─ CouponCard.tsx       # 선명한 카드형 쿠폰 카드
│  │  ├─ CouponDetailSheet.tsx
│  │  ├─ ReservationSheet.tsx # 날짜·30분 간격 시간·인원·전화 동의
│  │  ├─ RegionPanel.tsx      # 산본동 권역만 선택 가능
│  │  ├─ SearchOverlay.tsx    # 인기 검색·최근 검색·전체 삭제
│  │  ├─ NoticeSheet.tsx
│  │  ├─ BottomSheet.tsx
│  │  └─ Modal.tsx
│  └─ screens/
│     ├─ HomeScreen.tsx       # 쿠폰&알바 홈
│     ├─ WalletScreen.tsx     # 쿠폰함 (PIN 확인, 예약, 채팅, 취소)
│     ├─ ExperienceScreen.tsx # 체험단 + 3단계 지원 시트
│     ├─ CommunityScreen.tsx  # 동네 모임·동네 장터·채팅
│     └─ ProfileScreen.tsx    # 내 정보·멤버십 UI·고객센터·약관·알림 설정
└─ dist/                      # 빌드 결과물
```

## 구현된 흐름

- 홈: 업종 원형 그리드, 세부 칩, 거리순/할인순/인기순/마감순/알바 모집 탭, 쿠폰 카드, 상세 시트(전화·매장 위치·주소복사·카톡선물하기·리뷰·받기/추천), 예약 시트
- 쿠폰함: 사용가능/찜/지원알바/체험단/완료 탭, 4자리 PIN 매장 확인(inputMode numeric, 비밀번호 마스킹), 방문 예약, 채팅 이동, 보유 취소
- 체험단: 업종·세부·지역 필터, D-day, 모집/지원 수, 상세 및 3단계 지원(채널→일정→각오 80자·전화 동의→완료)
- 커뮤니티: 동네 모임(홈/참여/내 모임/채팅, 주제·정렬, 만들기 버튼), 동네 장터(카테고리, 상세, 판매하기 사진 최대 6장), 채팅 목록(모임/중고거래/완료)
- 설정: 프로필 수정(사진·닉네임·관심 지역 최대 10곳), 정회원 멤버십 안내·결제 선택 UI(실제 결제 비활성), 고객센터·문의, 약관·정책, 알림 상세 설정 모달
