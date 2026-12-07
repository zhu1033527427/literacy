// stores/dict.ts
import { defineStore } from 'pinia';
import { loadStorage, saveStorage, STORAGE_KEYS } from '@/utils/storage';

/**  TODO：英文接入
考虑
const { load, cut } = require("@node-rs/jieba");
load(); // 加载默认词典

const result = cut("我在杭州开发小程序", false);
console.log(result);

然后再接入词典
https://dict.youdao.com/jsonapi?q=%E7%AB%A5%E5%B9%B4  //有道
https://freedictionaryapi.com/api/v1/entries/zh/%E7%AB%A5%E5%B9%B4?translations=true
https://uapis.cn/docs/api-reference/get-dictionary-lookup?word=childhood&lang=en    //半收费
**/



// 释义数据的结构
interface DictData {
  pinyin ?: string;
  explanation ?: string;
  derivation ?: string;
  example ?: string;
  [key : string] : any;
}

// 缓存的结构：Key 为 'type_text'，Value 为 DictData
type DictCache = Record<string, DictData>;

const MAX_CACHE_SIZE = 3000; // 最大缓存词条数

// 把大对象放在 Store 外部，避免 Vue 深度响应式带来的性能灾难
let memoryCache : DictCache | null = null;

export const useDictStore = defineStore('dict', {
  state: () => ({
    isInitialized: false, // 只存简单的状态标记
  }),

  actions: {
    // 1. 初始化（从本地缓存加载到内存）
    initFromStorage() {
      if (this.isInitialized) return;
      memoryCache = loadStorage<DictCache>(STORAGE_KEYS.dictCache, {});
      this.isInitialized = true;
    },

    // 2. 核心逻辑：带本地缓存的批量查词
    async querySegmentsWithCache(segments : Array<{ text : string; type : string; }>) {
      if (!this.isInitialized) this.initFromStorage();

      const cache = memoryCache || {};
      const result : any[] = [];
      const needQuery : any[] = []; // 需要请求云端的
      const needQueryIndices : number[] = []; // 记录在结果数组里的位置

      // 第一步：先扫一遍本地缓存
      segments.forEach((seg, index) => {
        const cacheKey = `${seg.type}_${seg.text}`;
        if (cache[cacheKey]) {
          // 命中缓存，直接给数据
          result[index] = { ...seg, data: cache[cacheKey] };
        } else {
          // 未命中，占位并记录
          result[index] = seg;
          needQuery.push(seg);
          needQueryIndices.push(index);
        }
      });

      // 如果全部命中，直接返回
      if (needQuery.length === 0) {
        return result;
      }

      // 第二步：对未命中的部分，调用云端
      const dictService = uniCloud.importObject('dictService');
      const cloudResult = await dictService.querySegments(needQuery);

      // 第三步：填补结果，并写入缓存
      cloudResult.forEach((item, i) => {
        const targetIndex = needQueryIndices[i];
        result[targetIndex] = item;

        const cacheKey = `${item.type}_${item.text}`;
        // 过滤掉提示“未找到”的无效数据，只缓存真实有效的释义
        if (item.data && (!item.data.explanation || !item.data.explanation.includes('未找到'))) {
          cache[cacheKey] = item.data;
        }
      });

      // 第四步：缓存淘汰（超出上限时，暴力删掉最旧的）
      const keys = Object.keys(cache);
      if (keys.length > MAX_CACHE_SIZE) {
        const deleteCount = keys.length - MAX_CACHE_SIZE;
        for (let i = 0; i < deleteCount; i++) {
          delete cache[keys[i]];
        }
      }

      // 第五步：保存最新缓存到本地
      memoryCache = cache;
      saveStorage(STORAGE_KEYS.dictCache, cache);

      return result;
    },

    // 3. 清理缓存（可选，方便调试或设置页使用）
    clearStore() {
      memoryCache = null; // 清空内存
      this.isInitialized = false; // 重置状态
      // 清空本地存储（或者 saveStorage(STORAGE_KEYS.dictCache, {}) ）
      uni.removeStorageSync(STORAGE_KEYS.dictCache);
    }
  },
});