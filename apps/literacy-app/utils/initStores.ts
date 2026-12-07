// stores/index.ts 或 utils/initStores.ts
import { useOcrStore } from '@/stores/ocr';
import { useSettingStore } from '@/stores/setting';

export function initStores() {
  useOcrStore().initFromStorage();
  useSettingStore().initFromStorage();
}