export function buildMizigeSvgBase64(char) {
  const svgString = `
		<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
		  <rect x="0" y="0" width="100" height="100" fill="none" stroke="#999" stroke-width="1"/>
		  <line x1="0" y1="50" x2="100" y2="50" stroke="#ccc" stroke-width="0.5"/>
		  <line x1="50" y1="0" x2="50" y2="100" stroke="#ccc" stroke-width="0.5"/>
		  <line x1="0" y1="0" x2="100" y2="100" stroke="#ccc" stroke-width="0.5" stroke-dasharray="2,2"/>
		  <line x1="100" y1="0" x2="0" y2="100" stroke="#ccc" stroke-width="0.5" stroke-dasharray="2,2"/>
		  <!-- 动态嵌入文字 -->
		  <text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="60" font-family="serif" fill="#000">${char}</text>
		</svg>
	  `;
  // 转 Base64 的逻辑（同上）
  return 'data:image/svg+xml;base64,' + wx.arrayBufferToBase64(new TextEncoder().encode(svgString).buffer);
}