// @ts-nocheck
import { getAlphaColor, getSolidColor, generateColorPalettes } from './shared'
import { SeedToken } from './interface'
// #ifndef UNI-APP-X
type UTSJSONObject = Record<string, any>
const UTSJSONObject = Object
// #endif

/**
 * 生成中性色色板（v2 语义化命名）
 */
export function generateNeutralColorPalettes(
	bgBaseColor : string | null,
	textBaseColor : string | null
) : UTSJSONObject {
	const colorBgBase = bgBaseColor ?? '#fff';
	const colorTextBase = textBaseColor ?? '#000';

	return {
		'bgBase': colorBgBase,
		'textBase': colorTextBase,

		// 文字色（语义化）
		'textPrimary': getAlphaColor(colorTextBase, 0.88),
		'textSecondary': getAlphaColor(colorTextBase, 0.65),
		'textTertiary': getAlphaColor(colorTextBase, 0.45),
		'textQuaternary': getAlphaColor(colorTextBase, 0.25),

		// 填充色（语义化）
		'fillPrimary': getAlphaColor(colorTextBase, 0.15),
		'fillSecondary': getAlphaColor(colorTextBase, 0.06),
		'fillTertiary': getAlphaColor(colorTextBase, 0.04),
		'fillQuaternary': getAlphaColor(colorTextBase, 0.02),

		// 背景色（语义化）
		'bgPage': getSolidColor(colorBgBase, 4),
		'bgSurface': getSolidColor(colorBgBase, 0),
		'bgSecondary': getSolidColor(colorBgBase, 4),
		'bgTertiary': getSolidColor(colorBgBase, 6),
		'bgRaised': getSolidColor(colorBgBase, 0),
		'bgElevated': getSolidColor(colorBgBase, 0),
		'bgSpotlight': getAlphaColor(colorTextBase, 0.85),

		// 边框色（语义化）
		'borderPrimary': getSolidColor(colorBgBase, 15),
		'borderSecondary': getSolidColor(colorBgBase, 6),
		'borderTertiary': getSolidColor(colorBgBase, 15),
		'borderQuaternary': getSolidColor(colorBgBase, 30),

		// 遮罩
		'overlay': getAlphaColor(colorTextBase, 0.5),
	}
};

/**
 * 生成完整颜色 Token（v2 Tailwind 风格色阶 + 语义化命名）
 */
export function genColorMapToken(token : SeedToken) : UTSJSONObject {
	const colorPrimaryBase = token.primaryColor;
	const colorSuccessBase = token.successColor;
	const colorWarningBase = token.warningColor;
	const colorErrorBase = token.errorColor;
	const colorInfoBase = token.infoColor;
	const colorBgBase = token.bgColorBase;
	const colorTextBase = token.textColorBase;

	const primaryColors = generateColorPalettes(colorPrimaryBase, 'primary');
	const successColors = generateColorPalettes(colorSuccessBase, 'success');
	const warningColors = generateColorPalettes(colorWarningBase, 'warning');
	const errorColors = generateColorPalettes(colorErrorBase, 'error');
	const infoColors = generateColorPalettes(colorInfoBase, 'info');
	const neutralColors = generateNeutralColorPalettes(colorBgBase, colorTextBase);

	// 交互状态色
	const interactionColors : UTSJSONObject = {
		'primaryHover': primaryColors['primary700'],
		'primarySelect': primaryColors['primary100'],
		'primaryActive': primaryColors['primary500'],
		'successHover': successColors['success700'],
		'successSelect': successColors['success100'],
		'successActive': successColors['success500'],
		'warningHover': warningColors['warning700'],
		'warningSelect': warningColors['warning100'],
		'warningActive': warningColors['warning500'],
		'errorHover': errorColors['error700'],
		'errorSelect': errorColors['error100'],
		'errorActive': errorColors['error500'],
		'infoHover': infoColors['info700'],
		'infoSelect': infoColors['info100'],
		'infoActive': infoColors['info500'],
	};

	// 柔和色
	const softColors : UTSJSONObject = {
		'primarySoft': primaryColors['primary50'],
		'primarySoftHover': primaryColors['primary100'],
		'successSoft': successColors['success50'],
		'successSoftHover': successColors['success100'],
		'warningSoft': warningColors['warning50'],
		'warningSoftHover': warningColors['warning100'],
		'errorSoft': errorColors['error50'],
		'errorSoftHover': errorColors['error100'],
		'infoSoft': infoColors['info50'],
		'infoSoftHover': infoColors['info100'],
	};

	return UTSJSONObject.assign(
		{},
		primaryColors,
		successColors,
		warningColors,
		errorColors,
		infoColors,
		neutralColors,
		interactionColors,
		softColors
	)
}
