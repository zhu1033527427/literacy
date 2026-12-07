// @ts-nocheck
// #ifndef UNI-APP-X
type UTSJSONObject = Record<string, any>
// #endif


/**
 * 将 CSS 字符串转换为样式对象
 * @param css CSS 字符串，例如 "color: red; font-size: 16px;"
 * @returns CSSProperties 对象
 */
export function parseStyle(css : string | UTSJSONObject | null) : UTSJSONObject {
	if(!css) return {}
	if(typeof css == 'object') return css as UTSJSONObject
	
	
	const style : UTSJSONObject = {};

	(css as string).split(';').forEach(decl => {
		const [prop, val] = decl.split(':').map(s => s.trim());
		if (prop && val) {
			const camelProp = prop.replace(/-([a-z])/g, (_, c) => {
				return c.toUpperCase()
			});
			style[camelProp] = val;
		}
	});

	return style;
}