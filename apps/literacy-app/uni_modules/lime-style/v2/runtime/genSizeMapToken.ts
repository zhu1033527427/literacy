// @ts-nocheck

/**
 * 生成尺寸 Map Token（v2 命名）
 * sizeUnit 尺寸变化单位
 * sizeStep 尺寸步长
 */
export function genSizeMapToken(sizeUnit : number | null = 4, sizeStep : number | null = 4) : UTSJSONObject {
	if (sizeUnit == null || sizeStep == null) return {};
	return {
		space3XL: sizeUnit * (sizeStep + 12) + 'px',  // 64px
		space2XL: sizeUnit * (sizeStep + 8) + 'px',    // 48px
		spaceXL: sizeUnit * (sizeStep + 4) + 'px',     // 32px
		spaceLG: sizeUnit * (sizeStep + 2) + 'px',     // 24px
		spaceMD: sizeUnit * sizeStep + 'px',            // 16px
		spaceBase: sizeUnit * (sizeStep - 1) + 'px',    // 12px
		spaceSM: sizeUnit * (sizeStep - 2) + 'px',      // 8px
		spaceXS: sizeUnit * (sizeStep - 3) + 'px',      // 4px
	};
}
