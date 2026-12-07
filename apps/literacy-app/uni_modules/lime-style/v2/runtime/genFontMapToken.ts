// @ts-nocheck
import { getFontSizes } from './genFontSizes';

/**
 * 生成字体 Map Token（v2 命名）
 */
export const genFontMapToken = (fontSize : number | null) : UTSJSONObject => {
	if (fontSize == null) return {};
	const fontSizePairs = getFontSizes(fontSize);
	const fontSizes = fontSizePairs.map((pair) : number => pair.size);
	const lineHeights = fontSizePairs.map((pair) : number => pair.lineHeight);

	return {
		fontSizeXS: fontSizes[0] + 'px',
		fontSizeSM: fontSizes[1] + 'px',
		fontSizeBase: fontSizes[2] + 'px',
		fontSizeMD: fontSizes[3] + 'px',
		fontSizeLG: fontSizes[4] + 'px',
		fontSizeXL: fontSizes[5] + 'px',
		fontSize2XL: fontSizes[6] + 'px',
		fontSize3XL: fontSizes[7] + 'px',

		lineHeight: lineHeights[2],
		lineHeightSM: lineHeights[1],
		lineHeightMD: lineHeights[3],
		lineHeightLG: lineHeights[4],
	};
};
