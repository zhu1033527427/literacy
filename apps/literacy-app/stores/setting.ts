// stores/setting.ts
import { defineStore } from 'pinia';
import { loadStorage, saveStorage, STORAGE_KEYS } from '@/utils/storage';

interface Settings {
	kindleMail : string;
}

const DEFAULT_SETTINGS : Settings = { kindleMail: '' };

export const useSettingStore = defineStore('setting', {
	state: () => ({
		kindleMail: '',
	}),

	actions: {
		initFromStorage() {
			const saved = loadStorage<Partial<Settings>>(STORAGE_KEYS.settings, {});
			this.kindleMail = saved.kindleMail ?? ''; // ← 修掉类型 bug
		},

		setKindleMail(kindleMail : string) {
			this.kindleMail = kindleMail;
			// 注意：合并写入，避免以后加字段时互相覆盖
			const current = loadStorage<Partial<Settings>>(STORAGE_KEYS.settings, {});
			saveStorage(STORAGE_KEYS.settings, { ...current, kindleMail: kindleMail });
		},
		// 新增：恢复默认设置
		clearStore() {
			this.kindleMail = DEFAULT_SETTINGS.kindleMail;
			// 清空本地存储
			uni.removeStorageSync(STORAGE_KEYS.settings);
		}
	},
});