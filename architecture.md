# Architecture

## Stack
React + Vite + TypeScript + Tailwind CSS. PWA 매니페스트 포함. 백엔드 없음 — 목업 데이터와 클라이언트 상태로 동작하며, 실제 API는 `src/services/api.ts` 인터페이스 뒤에 붙일 수 있게 분리했습니다. 실연동 미확인 항목(HQ 실시간 연동, PortOne 실결제, 본인인증, 푸시 발송, 일부 공유 쿠폰 단독 사용 완료)은 완료로 표시하지 않습니다.

## Design — 당근 스타일 (사용자 확정)
- Design Movement: 오래 봐도 눈이 편안한 동네 커머스형 모바일 UI
- Core Principles: 연한 웜그레이 배경 위에 흰 카드, 1px 연회색 구분선(#ECEEF0), 넉넉한 여백, 약한 그림자
- Color Philosophy: 배경 #F8F9FA, 카드 #FFFFFF, 제목 #212529, 보조 #6B7280/#868E96, 포인트 #FF6F0F를 활성 탭·주요 버튼·할인 배지에만 절제해 사용
- Layout Paradigm: 상단 58px 고정바 / 하단 76px 고정탭 / 가운데 스크롤. 430px 이하 전체화면, 넓은 화면은 390×844 프레임(테두리 10px, 모서리 40px)
- Signature Elements: 원형 업종 아이콘, 할인율 배지가 있는 정사각 썸네일(라운드 12px), 하단 메뉴 바 위 마감 특가 플로팅 버튼
- Interaction: 바텀 시트 중심, 30분 간격 시간 선택, PIN 숫자 키패드
- Typography: Pretendard 계열 산세리프, 넉넉한 줄간격, 카드 정보 단순 배치
- Brand Essence: 산본동 주민을 위한 쿠폰·알바·체험단·동네 커뮤니티 앱

## Region Rule
모든 목업 데이터는 산본동·산본1동·산본2동만 사용합니다. 기본 지역은 산본동으로 고정하고, 지역 패널·현 위치 버튼도 산본동 권역으로만 동작합니다.
