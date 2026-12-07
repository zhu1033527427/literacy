// utils/storage.ts
export const STORAGE_KEYS = {
  ocrResult: 'lastOcrResult',
  settings: 'settings',
  dictCache: 'app_dict_cache_v1', // 新增
} as const;

type Validator<T> = (v : unknown) => v is T;

export function loadStorage<T>(
  key : string,
  fallback : T,
  validate ?: Validator<T>,
) : T {
  try {
    const v = uni.getStorageSync(key);
    // uni.getStorageSync 在 key 不存在时返回空字符串
    if (v === '' || v === null || v === undefined) return fallback;
    if (validate && !validate(v)) {
      console.warn(`[storage] ${key} 数据格式异常，已忽略`, v);
      return fallback;
    }
    return v as T;
  } catch (e) {
    console.warn(`[storage] 读取 ${key} 失败`, e);
    return fallback;
  }
}

export function saveStorage(key : string, value : unknown) {
  try {
    uni.setStorageSync(key, value);
  } catch (e) {
    console.warn(`[storage] 写入 ${key} 失败`, e);
  }
}

export function removeStorage(key : string) {
  try {
    uni.removeStorageSync(key);
  } catch (e) {
    console.warn(`[storage] 删除 ${key} 失败`, e);
  }
}