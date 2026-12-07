// ================= 1. 单字渲染实现 =================
const renderChar = (text, data) => {
  let htmlStr = `
		<div style="text-align: center; margin: 0.5em 0 0.3em 0; font-size: 6em; line-height: 1; font-family: 'KaiTi', 'STKaiti', serif;">${text}</div>
	`;

  // 无数据 / 未收录：灰色提示，保留标题
  if (!data || data.source === 'none') {
    const tip = data?.explanation || '（暂无释义）';
    htmlStr += `<div style="padding: 0 0.3em; text-align: center; color: #999; font-size: 0.9em;">${tip}</div>`;
    return htmlStr;
  }

  // 字典结构：{ defs: { "pinyin|...": ["释义1", "释义2"] } }
  if (data.defs && Object.keys(data.defs).length > 0) {
    const list = Object.entries(data.defs);
    htmlStr += `<div style="padding: 0 0.3em; text-align: left;">`;

    list.forEach(([key, words], groupIndex) => {
      const pinyin = key.split('|')[0];
      const pinyinMarginTop = groupIndex === 0 ? '0.2em' : '1em';

      htmlStr += `
				<div style="margin-top: ${pinyinMarginTop}; margin-bottom: 0.5em; border-left: 4px solid #cbb852; padding-left: 0.6em;">
					<span style="font-size: 1.25em; font-weight: bold; color: #333;">${pinyin}</span>
				</div>
			`;

      words.forEach((word, index) => {
        htmlStr += `
					<table style="width: 100%; margin-bottom: 0.2em; border-collapse: collapse;">
						<tr>
							<td style="width: 1.6em; vertical-align: top; font-size: 1em; line-height: 1.45; font-weight: bold; color: #555;">${index + 1}.</td>
							<td style="vertical-align: top; font-size: 1em; line-height: 1.45; color: #444;">${word}</td>
						</tr>
					</table>
				`;
      });
    });
    htmlStr += `</div>`;
    return htmlStr;
  }

  // 字符串释义
  if (data.explanation) {
    htmlStr += `<div style="padding: 0 0.3em; line-height: 1.6; color: #444;">${data.explanation}</div>`;
    return htmlStr;
  }

  // 有 data 但结构都不匹配
  htmlStr += `<div style="padding: 0 0.3em; text-align: center; color: #999; font-size: 0.9em;">（暂无释义）</div>`;
  return htmlStr;
};

// ================= 2. 词语/成语渲染实现 =================
const renderPhrase = (text, data) => {
  let html =
    `<div style="text-align:center; margin:0.5em 0 0.3em 0; font-size:4em; line-height:1; font-family:'KaiTi','STKaiti',serif;">${text}</div>`;

  // 无数据 / 未收录：灰色提示
  if (!data || data.source === 'none') {
    const tip = data?.explanation || '（词库中未找到该词的释义）';
    html += `<div style="text-align:center; color:#999; font-size:0.9em;">${tip}</div>`;
    return html;
  }

  // 拼音
  if (data.pinyin) {
    html +=
      `<div style="text-align:center; margin-bottom:1em; font-size:1em; color:#666;">${data.pinyin}</div>`;
  }

  const body = [];
  if (data.explanation) body.push(`<p style="margin-bottom: 0.8em;">${data.explanation}</p>`);
  if (data.derivation) body.push(
    `<p style="margin-bottom: 0.8em; font-size:0.9em; color:#666;">出处：${data.derivation}</p>`);
  if (data.example) body.push(`<p style="font-size:0.9em; color:#666;">例句：${data.example}</p>`);

  if (body.length) {
    html += `<div style="padding:0 0.3em; line-height: 1.6; color: #444;">${body.join('')}</div>`;
  } else {
    html += `<div style="text-align:center; color:#999; font-size:0.9em;">（暂无释义）</div>`;
  }

  return html;
};

// ================= 3. 英文渲染实现 =================
const renderEnglish = (text, data) => {
  let html =
    `<div style="text-align:center; margin:2em 0 1em 0; font-size:3.5em; line-height:1; font-family:serif;">${text}</div>`;

  // 无数据 / 查询失败 / 未命中
  if (!data || data.source === 'none') {
    html += `<div style="text-align:center; color:#999; font-size:0.9em;">（暂无详细释义）</div>`;
    return html;
  }

  // 音标：英 / 美
  const phonetic = data.phonetic || {};
  if (phonetic.uk || phonetic.us) {
    const parts = [];
    if (phonetic.uk) parts.push(`英 /${phonetic.uk}/`);
    if (phonetic.us) parts.push(`美 /${phonetic.us}/`);
    html +=
      `<div style="text-align:center; margin-bottom:1.2em; font-size:0.95em; color:#666;">${parts.join('　')}</div>`;
  }

  html += `<div style="padding:0 0.3em; line-height:1.6; color:#444;">`;

  // 中文释义
  if (Array.isArray(data.zh) && data.zh.length) {
    html += `<div style="margin-bottom:1em; border-left:4px solid #cbb852; padding-left:0.6em;">`;
    data.zh.forEach((z, i) => {
      html += `
				<div style="margin-bottom:0.2em; font-size:1em; line-height:1.45;">
					<span style="font-weight:bold; color:#555; margin-right:0.3em;">${i + 1}.</span>
					<span>${z}</span>
				</div>
			`;
    });
    html += `</div>`;
  }

  // 英英释义
  if (data.en) {
    html += `<div style="margin-bottom:1em; font-size:0.95em; color:#555; line-height:1.5;">
			<span style="font-weight:bold; color:#888;">英英：</span>${data.en}
		</div>`;
  }

  // 双语例句
  if (Array.isArray(data.examples) && data.examples.length) {
    html += `<div style="margin-top:1em;">`;
    html += `<div style="font-size:0.95em; font-weight:bold; color:#888; margin-bottom:0.4em;">例句</div>`;
    data.examples.forEach((ex) => {
      html += `<div style="margin-bottom:0.8em; padding-left:0.6em; border-left:2px solid #e0e0e0;">`;
      if (ex.en) html += `<div style="font-size:0.95em; color:#333; line-height:1.5;">${ex.en}</div>`;
      if (ex.zh) html +=
        `<div style="font-size:0.9em; color:#777; line-height:1.5; margin-top:0.2em;">${ex.zh}</div>`;
      html += `</div>`;
    });
    html += `</div>`;
  }

  // 派生词
  if (data.derivation) {
    html += `<div style="margin-top:1em; font-size:0.9em; color:#666;">派生：${data.derivation}</div>`;
  }

  html += `</div>`;

  return html;
};

// ================= 4. 统一出口 =================
/**
 * 统一生成 Kindle 章节 HTML
 * @param {Object} seg 包含 { text, type, data } 的对象
 * @returns {Object} 包含 { title, html } 的对象
 */
export const buildKindle = (seg) => {
  if (!seg || !seg.text) return null;

  const {
    text,
    type,
    data
  } = seg;
  let html = '';

  switch (type) {
    case 'char':
      html = renderChar(text, data);
      break;
    case 'phrase':
      html = renderPhrase(text, data);
      break;
    case 'en':
      html = renderEnglish(text, data);
      break;
    default:
      // 未知 type：优先按单字渲染，再按词语渲染，确保有内容可看
      html = (text.length === 1) ?
        renderChar(text, data) :
        renderPhrase(text, data);
  }

  return {
    title: text,
    html
  };
};