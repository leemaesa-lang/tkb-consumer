import { appStore } from './store';

/**
 * 홈 화면에 추가(PWA 설치) 프롬프트를 메모리에서만 보관한다.
 * - beforeinstallprompt 이벤트 객체는 브라우저 저장소에 두지 않고 메모리 변수에만 둔다.
 * - appinstalled 이벤트나 standalone 실행을 감지하면 설치 완료로 표시해 배너를 숨긴다.
 * - 외부 네트워크 호출이나 웹 저장소는 사용하지 않는다.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let registered = false;

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

export function initInstallPrompt(): () => void {
  if (registered || typeof window === 'undefined') return () => undefined;
  registered = true;

  if (isStandaloneMode()) {
    appStore.markInstalled();
  }

  const handleBeforeInstall = (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    appStore.setInstallPromptReady(true);
  };

  const handleInstalled = () => {
    deferredPrompt = null;
    appStore.setInstallPromptReady(false);
    appStore.markInstalled();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstall);
  window.addEventListener('appinstalled', handleInstalled);

  return () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    window.removeEventListener('appinstalled', handleInstalled);
    registered = false;
  };
}

/** 설치 프롬프트를 띄웠으면 true, 지원하지 않는 브라우저면 false를 반환한다. */
export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt;
  if (!event) return false;
  deferredPrompt = null;
  appStore.setInstallPromptReady(false);
  await event.prompt();
  const choice = await event.userChoice.catch(() => null);
  if (choice?.outcome === 'accepted') {
    appStore.markInstalled();
  }
  return true;
}
