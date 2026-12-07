/**
 * 给 HTML 中的常用标签加上 class
 * @param {string} html - 原始 HTML
 * @returns {string} - 带 class 的 HTML
 */
export function addClassesToHtml(html) {
  const classMap = {
    'h1': 'art-h1',
    'h2': 'art-h2',
    'h3': 'art-h3',
    'p': 'art-p',
    'blockquote': 'art-blockquote',
    'pre': 'art-pre',
    'code': 'art-code',
    'img': 'art-img',
    'ul': 'art-ul',
    'ol': 'art-ol',
    'li': 'art-li',
    'a': 'art-a',
    'table': 'art-table',
    'figure': 'art-figure',
    'figcaption': 'art-figcaption'
  }

  let result = html
  for (const [tag, className] of Object.entries(classMap)) {
    // 只给没有 class 的标签添加
    const regex = new RegExp(`<${tag}(?!\\s+class=)`, 'gi')
    result = result.replace(regex, `<${tag} class="${className}"`)
  }

  return result
}