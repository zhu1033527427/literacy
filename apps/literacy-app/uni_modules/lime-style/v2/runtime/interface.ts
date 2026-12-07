// @ts-nocheck
export type SeedToken = {
	/**
	 * 是否生成深色色板
	 */
	useDark ?: boolean;

	/**
	 * 品牌主色
	 */
	primaryColor ?: string;

	/**
	 * 成功色
	 */
	successColor ?: string;

	/**
	 * 警告色
	 */
	warningColor ?: string;

	/**
	 * 错误色
	 */
	errorColor ?: string;

	/**
	 * 信息色
	 */
	infoColor ?: string;

	/**
	 * 基础文本色
	 */
	textColorBase ?: string;

	/**
	 * 基础背景色
	 */
	bgColorBase ?: string;

	/**
	 * 超链接颜色
	 */
	linkColor ?: string;

	// ---------- Font ----------

	/**
	 * 字体
	 */
	fontFamily ?: string;

	/**
	 * 代码字体
	 */
	fontFamilyCode ?: string;

	/**
	 * 默认字号
	 * @default 14
	 */
	fontSize ?: number;

	// ---------- BorderRadius ----------

	/**
	 * 基础圆角
	 */
	borderRadius ?: number;

	// ---------- Size ----------

	/**
	 * 尺寸变化单位
	 * @default 4
	 */
	sizeUnit ?: number;

	/**
	 * 尺寸步长
	 * @default 4
	 */
	sizeStep ?: number;
}

export type FontSize = {
	size : number
	lineHeight : number
}

export type SizeMapToken = {
	/**
	 * Huge
	 * @default 80
	 */
	sizeHG : number;
	/**
	 * XL
	 * @default 48
	 */
	sizeXL : number;
	/**
	 * LG
	 * @default 32
	 */
	sizeLG : number;
	/**
	 * MD
	 * @default 24
	 */
	sizeMD : number;
	/** Same as size by default, but could be larger in compact mode */
	sizeMS : number;
	/**
	 * 默认
	 * @default 16
	 */
	size : number;
	/**
	 * SM
	 * @default 12
	 */
	sizeSM : number;
	/**
	 * XS
	 * @default 8
	 */
	sizeXS : number;
	/**
	 * Tiny
	 * @default 4
	 */
	sizeTN : number;
}
