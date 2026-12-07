// stores/ocr.ts
import { defineStore } from 'pinia';
import { Item } from '@literacy/shared-types';
import {
  loadStorage,
  saveStorage,
  removeStorage,
  STORAGE_KEYS,
} from '@/utils/storage';
import { removeLocalFile, removeLocalFiles } from '@/utils/fileCleaner';

const isItemArray = (v : unknown) : v is Item[] => Array.isArray(v);

export const useOcrStore = defineStore('ocr', {
  state: () => ({
    list: [] as Item[],
  }),

  actions: {
    initFromStorage() {
      this.list = loadStorage<Item[]>(STORAGE_KEYS.ocrResult, [], isItemArray);
    },

    saveToStorage() {
      saveStorage(STORAGE_KEYS.ocrResult, this.list);
    },

    setOcrStore(data : Item[]) {
      this.list = data;
      this.saveToStorage();
    },

    async removeItem(id : string) {
      const target = this.list.find((item) => item?.id === id);
      if (target) {
        await removeLocalFile(target); // 模块级函数，无 this 问题
      }
      this.list = this.list.filter((item) => item?.id !== id);
      this.saveToStorage();
    },

    clearStore() {
      const oldList = this.list;

      // 先清内存 + storage，UI 立即响应
      this.list = [];
      removeStorage(STORAGE_KEYS.ocrResult);

      // 再异步删本地文件；removeLocalFiles 内部已 try/catch，这里再加一层兜底
      void removeLocalFiles(oldList).catch((err) => {
        console.warn('[clearStore] 清理本地文件异常', err);
      });
    },
  },
});