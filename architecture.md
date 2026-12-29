# Architecture

## Stack
React + Vite + TypeScript + Tailwind CSS. PWA 매니페스트 포함. 백엔드 없음 — 목업 데이터와 클라이언트 상태로 동작하며, 실제 API는 `src/services/api.ts` 인터페이스 뒤에 붙일 수 있게 분리했습니다.

## Design — 선명한 카드형 (사용자 확정)
- Design Movement: 동네 할인 쿠폰 카드 중심의 선명한 커머스형 모바일 UI
- Core Principles: 큰 썸네일과 할인율 배지로 혜택을 즉시 인지, 흰 배경에 주황(#FF6B1A) 강조, 카드 위를 덮지 않는 플로팅 버튼 배치
- Color Philosophy: 흰 배경 + 진한 잉크 텍스트 + 주황 강조. 할인가와 활성 탭에만 주황을 강하게 사용
- Layout Paradigm: 상단 58px 고정바 / 하단 76px 고정탭 / 가운데 스크롤. 430px 이하 전체화면, 넓은 화면은 390×844 프레임
- Signature Elements: 원형 업종 아이콘, 할인율 배지 썸네일, 하단 메뉴 바 위 마감 특가 플로팅 버튼
- Interaction: 바텀 시트 중심, 30분 간격 시간 선택, PIN 숫자 키패드
- Typography: Pretendard / 시스템 폰트, 제목 굵게, 가격 크게
- Brand Essence: 산본동 주민을 위한 쿠폰·알바·체험단·동네 커뮤니티 앱

## Region Rule
모든 목업 데이터는 산본동·산본1동·산본2동만 사용합니다. 기본 지역은 산본동으로 고정하고, 지역 패널·현 위치 버튼도 산본동 권역으로만 동작합니다.
