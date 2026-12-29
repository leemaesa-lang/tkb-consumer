import { useSyncExternalStore } from 'react';
import { appStore, type AppState } from '../services/store';

/** 공통 스토어를 구독하는 훅. 어떤 화면에서 바꿔도 전 화면에 즉시 반영된다. */
export function useAppStore(): AppState {
  return useSyncExternalStore(appStore.subscribe, () => appStore.getState(), () => appStore.getState());
}

export { appStore };
