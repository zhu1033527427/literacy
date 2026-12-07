// @ts-nocheck
import { isDarkMode } from './useThemeMode'
import type { SeedToken } from './interface';
import { genFontMapToken } from './genFontMapToken';
import { genSizeMapToken } from './genSizeMapToken';
import { genRadiusMapToken } from './genRadiusMapToken';
import { genColorMapToken as genLightColorMapToken } from './light';
import { genColorMapToken as genDarkColorMapToken } from './dark';

// #ifndef UNI-APP-X
import { computed, reactive } from './vue';
type UTSJSONObject = Record<string, any>
const UTSJSONObject = Object
// #endif

// 内部存储的 tokens
type LimeTokens = {
	light : UTSJSONObject
	dark : UTSJSONObject
}

// 默认的基础 token
const DEFAULT_SEED_TOKEN : SeedToken = {
	primaryColor: '#3283ff',
	// 默认字号 14，与 v2 SCSS $font-size-base 一致
	// 用于生成 fontSizeXS/SM/Base/MD/LG 等 map token（base=14 → XS=10, SM=12, Base=14, MD=16, LG=20）
	fontSize: 14
};

export const themeTokenMaps = reactive<LimeTokens>({
	light: {},
	dark: {},
})

/**
 * v2 → v1 兼容映射
 * 将 v2 命名（primary500）映射为 v1 命名（primaryColor6）
 * 确保现有组件的 tokens['primaryColor'] 等写法仍然能工作
 */
function addV1CompatAliases(tokens : UTSJSONObject) : UTSJSONObject {
	const compat : UTSJSONObject = {};
	// 功能色：v2 primary500 → v1 primaryColor / primaryColor6
	const colorNames = ['primary', 'success', 'warning', 'error', 'info'];
	const tailwindToV1 = new Map<number, number>([
		[50, 1], [100, 2], [200, 3], [300, 4], [400, 5],
		[500, 6], [600, 7], [700, 8], [800, 9], [900, 10]
	]);

	for (const name of colorNames) {
		const v2Key = name;
		// primary → primaryColor (主色)
		if (tokens[`${v2Key}500`] != null) {
			compat[`${v2Key}Color`] = tokens[`${v2Key}500`];
		}
		// primary50 → primaryColor1, primary100 → primaryColor2, ...
		tailwindToV1.forEach((v1Level, twLevel) => {
			const v2LevelKey = `${v2Key}${twLevel}`;
			if (tokens[v2LevelKey] != null) {
				compat[`${v2Key}Color${v1Level}`] = tokens[v2LevelKey];
			}
		});
	}

	// 中性色：v2 textPrimary → v1 textColor1
	if (tokens['textPrimary'] != null) compat['textColor1'] = tokens['textPrimary'];
	if (tokens['textSecondary'] != null) compat['textColor2'] = tokens['textSecondary'];
	if (tokens['textTertiary'] != null) compat['textColor3'] = tokens['textTertiary'];
	if (tokens['textQuaternary'] != null) compat['textColor4'] = tokens['textQuaternary'];

	// 填充色：v2 fillPrimary → v1 fill1
	if (tokens['fillPrimary'] != null) compat['fill1'] = tokens['fillPrimary'];
	if (tokens['fillSecondary'] != null) compat['fill2'] = tokens['fillSecondary'];
	if (tokens['fillTertiary'] != null) compat['fill3'] = tokens['fillTertiary'];
	if (tokens['fillQuaternary'] != null) compat['fill4'] = tokens['fillQuaternary'];

	// 背景色：v2 bgPage → v1 bgColorPage
	if (tokens['bgPage'] != null) compat['bgColorPage'] = tokens['bgPage'];
	if (tokens['bgSurface'] != null) compat['bgColorContainer'] = tokens['bgSurface'];
	if (tokens['bgElevated'] != null) compat['bgColorElevated'] = tokens['bgElevated'];
	if (tokens['overlay'] != null) compat['bgColorMask'] = tokens['overlay'];
	if (tokens['bgSpotlight'] != null) compat['bgColorSpotlight'] = tokens['bgSpotlight'];

	// 边框色：v2 borderPrimary → v1 borderColor1
	if (tokens['borderPrimary'] != null) compat['borderColor1'] = tokens['borderPrimary'];
	if (tokens['borderSecondary'] != null) compat['borderColor2'] = tokens['borderSecondary'];

	return UTSJSONObject.assign({}, tokens, compat);
}

// 初始化默认 tokens
function initDefaultTokens() {
	// 字号 map token（base=14 → XS=10, SM=12, Base=14, MD=16, LG=20）
	// light/dark 共用同一套字号
	const fonts = genFontMapToken(DEFAULT_SEED_TOKEN.fontSize);

	// Light 主题颜色
	const lightColors = {
		white: '#fff',
		black: '#000',
		...genLightColorMapToken(DEFAULT_SEED_TOKEN),
		...fonts
	};
	// Dark 主题颜色
	const darkColors = {
		white: '#fff',
		black: '#000',
		...genDarkColorMapToken(DEFAULT_SEED_TOKEN),
		...fonts
	};

	themeTokenMaps.light = addV1CompatAliases(lightColors);
	themeTokenMaps.dark = addV1CompatAliases(darkColors);
}

initDefaultTokens();

// 导出的 themeTokens 是计算属性，自动返回当前主题的 tokens
export const themeTokens = computed((): UTSJSONObject => {
	return isDarkMode.value ? themeTokenMaps.dark : themeTokenMaps.light;
});

export function useThemeToken(token : SeedToken | null = null) {
	if (token != null) {
		const lightColors = genLightColorMapToken(token!);
		const darkColors = genDarkColorMapToken(token!);

		// 只有在提供了相关属性时才重新生成 fonts、sizes 和 radii
		const fonts = genFontMapToken(token!.fontSize)
		const sizes = genSizeMapToken(token!.sizeUnit, token.sizeStep)
		const radii = genRadiusMapToken(token!.borderRadius)
		themeTokenMaps.light = addV1CompatAliases(UTSJSONObject.assign({}, themeTokenMaps.light, lightColors, fonts, sizes, radii))
		themeTokenMaps.dark = addV1CompatAliases(UTSJSONObject.assign({}, themeTokenMaps.dark, darkColors, fonts, sizes, radii))
	}
}

export function useThemeVars(options : UTSJSONObject | null = null) {
	if (options != null) {
		const currentTheme = isDarkMode.value ? themeTokenMaps.dark : themeTokenMaps.light;

		// #ifdef APP-ANDROID
		// #ifndef VUE3-VAPOR
		options.toMap().forEach((value, key) => {
			currentTheme.set(key, value);
		});
		// #endif
		// #ifdef VUE3-VAPOR
		Object.entries(options).forEach(([key, value]) => {
			currentTheme[key] = value
		});
		// #endif
		// #endif

		// #ifndef APP-ANDROID
		Object.entries(options).forEach(([key, value]) => {
			currentTheme[key] = value
		});
		// #endif
	}
}