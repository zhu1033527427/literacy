// @ts-nocheck
import { TinyColor, generate } from '@/uni_modules/lime-color';
import type { LimeColorGenerateOptions } from '@/uni_modules/lime-color';

/**
 * 透明度叠加
 */
export const getAlphaColor = (baseColor : string, alpha : number) : string =>
	new TinyColor(baseColor).setAlpha(alpha).toRgbString();

/**
 * 暗化颜色
 */
export const getSolidColor = (baseColor : string, brightness : number) : string => {
	const instance = new TinyColor(baseColor);
	if (instance.isLight()) {
		return instance.darken(brightness).toHexString();
	}
	return instance.lighten(brightness).toHexString();
};

/**
 * 生成功能色色板（v2 Tailwind 风格色阶）
 * 返回 { primary50, primary100, ..., primary950, primary }
 */
export function generateColorPalettes(baseColor : string | null, name : string, theme : string = 'default') : UTSJSONObject {
	if (baseColor == null) return {};
	const colors = generate(baseColor, { theme } as LimeColorGenerateOptions);

	// v1 映射：index 0-9 → 1-10
	// v2 映射：Tailwind 风格 50-950
	// generate 返回 10 个颜色，映射关系：
	// colors[0] → 50, colors[1] → 100, colors[2] → 200, colors[3] → 300,
	// colors[4] → 400, colors[5] → 500, colors[6] → 600, colors[7] → 700,
	// colors[8] → 800, colors[9] → 900
	const tailwindLevels = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

	const colorPalettes : UTSJSONObject = {};
	colors.forEach((color : string, index : number) => {
		colorPalettes[`${name}${tailwindLevels[index]}`] = color;
	});

	// 默认主色为 500
	colorPalettes[name] = colorPalettes[`${name}500`];
	return colorPalettes;
}
