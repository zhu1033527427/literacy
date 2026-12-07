// @ts-nocheck

/**
 * 生成圆角 Map Token（v2 命名）
 *
 * 采用「线性偏移」算法：以 seed borderRadius 作为 base（基准值），
 * 其余档位按固定偏移量向上下派生，档位关系 xs < sm < base < md < lg < xl。
 * - base = borderRadius（种子本身）
 * - sm / xs = base - 偏移（下偏移，clamp 到 0，避免负值）
 * - md / lg / xl = base + 偏移（上偏移）
 *
 * 按 seed 大小分三档切换偏移量（参照 Ant Design 的 radius 派生思路），
 * seed 越大偏移越大，各档位随 seed 连续增长，不再封顶。
 * 旧实现见文件末尾注释，radiusSM 在 borderRadius>=16 时被写死为 8px，已废弃。
 */
export function genRadiusMapToken(borderRadius : number | null) : UTSJSONObject {
	if (borderRadius == null) return {};
	let radiusXL = borderRadius;
	let radiusLG = borderRadius;
	let radiusMD = borderRadius;
	let radiusBase = borderRadius;
	let radiusSM = borderRadius;
	let radiusXS = borderRadius;

	if (borderRadius >= 12) {
		// 大圆角：偏移量最大，radiusSM = base - 4，可突破 8px
		radiusXS = borderRadius - 8;
		radiusSM = borderRadius - 4;
		radiusMD = borderRadius + 8;
		radiusLG = borderRadius + 10;
		radiusXL = borderRadius + 12;
	} else if (borderRadius >= 6) {
		// 中圆角：radiusSM = base - 2
		radiusXS = borderRadius - 4;
		radiusSM = borderRadius - 2;
		radiusMD = borderRadius + 4;
		radiusLG = borderRadius + 6;
		radiusXL = borderRadius + 8;
	} else if (borderRadius >= 2) {
		// 小圆角：下偏移需 clamp，避免负值
		radiusXS = Math.max(borderRadius - 4, 0);
		radiusSM = Math.max(borderRadius - 2, 0);
		radiusMD = borderRadius + 2;
		radiusLG = borderRadius + 4;
		radiusXL = borderRadius + 6;
	} else {
		// 0 / 1：基准极小，全部归零
		radiusXL = 0;
		radiusLG = 0;
		radiusMD = 0;
		radiusBase = 0;
		radiusSM = 0;
		radiusXS = 0;
	}

	return {
		borderRadius: borderRadius + 'px',
		borderRadiusXS: radiusXS + 'px',
		borderRadiusSM: radiusSM + 'px',
		borderRadiusMD: radiusMD + 'px',
		borderRadiusLG: radiusLG + 'px',
		borderRadiusXL: radiusXL + 'px',
		radiusXS: radiusXS + 'px',
		radiusSM: radiusSM + 'px',
		radiusBase: radiusBase + 'px',
		radiusMD: radiusMD + 'px',
		radiusLG: radiusLG + 'px',
		radiusXL: radiusXL + 'px',
	};
}

/* ------------------------------------------------------------------
 * 旧实现（查表封顶法），保留作参考，已弃用。
 *
 * 问题：
 * 1. radiusSM / radiusLG / radiusXL 在 borderRadius >= 16 时被写死为
 *    固定常量（如 radiusSM 恒为 8），seed 再大也不增长；
 * 2. radiusMD / radiusBase 在 >= 5 的分支里未被重新赋值，保留初始值
 *    borderRadius，导致 borderRadius=20 时出现 radiusMD(20) > radiusXL(16)
 *    的倒挂。
 * 已替换为上方的线性偏移实现。
 * ------------------------------------------------------------------
 *
 * if (borderRadius >= 16) {
 * 	radiusXL = 16;
 * 	radiusLG = 16;
 * 	radiusSM = 8;
 * 	radiusXS = 2;
 * } else if (borderRadius >= 14) {
 * 	radiusXL = 16;
 * 	radiusLG = 16;
 * 	radiusSM = 6;
 * 	radiusXS = 2;
 * } else if (borderRadius >= 8) {
 * 	radiusXL = borderRadius + 6;
 * 	radiusLG = borderRadius + 3;
 * 	radiusSM = 5;
 * 	radiusXS = 2;
 * } else if (borderRadius >= 7) {
 * 	radiusXL = borderRadius + 6;
 * 	radiusLG = borderRadius + 3;
 * 	radiusSM = 4;
 * 	radiusXS = 2;
 * } else if (borderRadius >= 6) {
 * 	radiusXL = borderRadius + 6;
 * 	radiusLG = borderRadius + 3;
 * 	radiusSM = 3;
 * 	radiusXS = 2;
 * } else if (borderRadius >= 5) {
 * 	radiusXL = borderRadius + 3;
 * 	radiusLG = borderRadius + 1;
 * 	radiusSM = 3;
 * 	radiusXS = 1;
 * } else if (borderRadius >= 2) {
 * 	radiusXS = 1;
 * } else if (borderRadius == 0) {
 * 	radiusXL = 0;
 * 	radiusLG = 0;
 * 	radiusMD = 0;
 * 	radiusBase = 0;
 * 	radiusSM = 0;
 * 	radiusXS = 0;
 * }
 */
