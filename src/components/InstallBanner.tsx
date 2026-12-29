import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAppStore } from '../hooks/useAppStore';
import { installActions } from '../services/actions';
import { isStandaloneMode } from '../services/installPrompt';

/**
 * 홈 화면에 추가 설치 안내 배너.
 * - 홈 진입 약 2.5초 후 노출한다.
 * - standalone 실행이거나 설치 완료 이벤트를 받으면 숨긴다.
 * - 닫으면 메모리 스토어에 기록해 현재 세션 동안 다시 보이지 않는다.
 * - 설치 프롬프트가 없는 브라우저(iOS 등)에서는 버튼을 비활성화하지 않고
 *   배너 안에 수동 추가 안내를 함께 보여 준다.
 */
export default function InstallBanner() {
  const state = useAppStore();
  const [visible, setVisible] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);

  useEffect(() => {
    if (isStandaloneMode()) return;
    const timer = window.setTimeout(() => setVisible(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;
  if (state.installBannerDismissed || state.appInstalled) return null;
  if (isStandaloneMode()) return null;

  const handleInstall = async () => {
    const prompted = await installActions.prompt();
    if (!prompted) {
      setShowManualGuide(true);
    }
  };

  return (
    <div className="border-b border-line bg-white px-4 py-3" aria-label="홈 화면에 추가 안내">
      <div className="relative flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
        <img
          src="/consumer-app-icon-192.png"
          alt="소비자앱 아이콘"
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-[14px] object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-extrabold leading-snug text-ink">
            소비자의 현명한 소비요정 팅커밸
          </p>
          {showManualGuide || !state.installPromptReady ? (
            <p className="mt-1 text-[14px] font-semibold leading-snug text-sub">
              공유/메뉴 → 홈 화면에 추가
            </p>
          ) : (
            <p className="mt-1 text-[14px] font-semibold leading-snug text-sub">
              홈 화면에 추가해 앱처럼 바로 열어보세요.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand px-4 text-[15px] font-extrabold text-white active:bg-brand-dark"
        >
          앱깔기
        </button>
        <button
          type="button"
          aria-label="앱 설치 안내 닫기"
          onClick={installActions.dismissBanner}
          className="absolute -top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-sub ring-1 ring-line active:bg-soft"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
