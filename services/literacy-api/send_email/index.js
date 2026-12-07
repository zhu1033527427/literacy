const nodemailer = require('nodemailer');
const zlib = require('zlib');

// ==================== SMTP 配置 ====================
const SMTP_CONFIG = {
  host: 'smtp.qq.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
};

// ==================== 手搓 ZIP 构建器 ====================
// 这个函数接收一组文件，构建一个符合 EPUB OCF 规范的 ZIP Buffer
function buildZip(files) {
  const parts = [];
  const centralDirectory = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    let dataBuf = Buffer.isBuffer(file.data)
      ? file.data
      : Buffer.from(file.data, 'utf8');
    const isMimetype = file.name === 'mimetype';
    const method = isMimetype ? 0 : 8; // 0 = STORE (不压缩), 8 = DEFLATE

    if (!isMimetype) {
      dataBuf = zlib.deflateRawSync(dataBuf); // 使用 zlib 进行 DEFLATE 压缩
    }

    const crc = crc32(dataBuf);
    const compSize = dataBuf.length;
    const uncompSize = isMimetype
      ? dataBuf.length
      : zlib.inflateRawSync(dataBuf).length;

    // 1. 本地文件头 (Local File Header)
    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0); // 签名
    localHeader.writeUInt16LE(20, 4); // 版本
    localHeader.writeUInt16LE(0, 6); // 标志位
    localHeader.writeUInt16LE(method, 8); // 压缩方法
    localHeader.writeUInt16LE(0, 10); // 修改时间
    localHeader.writeUInt16LE(0, 12); // 修改日期
    localHeader.writeUInt32LE(crc, 14); // CRC-32
    localHeader.writeUInt32LE(compSize, 18); // 压缩后大小
    localHeader.writeUInt32LE(uncompSize, 22); // 原始大小
    localHeader.writeUInt16LE(nameBuf.length, 26); // 文件名长度
    localHeader.writeUInt16LE(0, 28); // 扩展字段长度
    nameBuf.copy(localHeader, 30);

    parts.push(localHeader, dataBuf);

    // 2. 中央目录记录 (Central Directory Header)
    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compSize, 20);
    centralHeader.writeUInt32LE(uncompSize, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42); // 本地头相对偏移量
    nameBuf.copy(centralHeader, 46);

    centralDirectory.push(centralHeader);
    offset += localHeader.length + dataBuf.length;
  }

  // 3. 中央目录结束记录 (End of Central Directory Record)
  const centralDirBuf = Buffer.concat(centralDirectory);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...parts, centralDirBuf, eocd]);
}

// 简单的 CRC-32 实现 (用于 ZIP 校验)
let crcTable = null;
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[i] = c;
    }
  }
  let crc = 0 ^ -1;
  for (let i = 0; i < buf.length; i++)
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

// ==================== EPUB 内容构建 ====================
function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateMinimalEpub({ title, author, chapters }) {
  const uuid = `urn:uuid:${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const safeTitle = escapeXml(title || 'Untitled');
  const safeAuthor = escapeXml(author || 'anonymous');

  const files = [];

  // 1. mimetype（必须是第一个，且不压缩）
  files.push({ name: 'mimetype', data: 'application/epub+zip' });

  // 2. META-INF/container.xml
  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  files.push({ name: 'META-INF/container.xml', data: containerXml });

  // 3. 章节 XHTML 文件
  const chapterFiles = [];
  chapters.forEach((ch, index) => {
    const fileName = `chapter_${index + 1}.xhtml`;
    const chapterTitle = escapeXml(ch.title || `Chapter ${index + 1}`);
    const content = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${chapterTitle}</title>
<style>body { font-family: serif; line-height: 1.6; margin: 1em; }</style>
</head>
<body>
<section epub:type="chapter">
<h1>${chapterTitle}</h1>
${ch.html || ch.content || '<p></p>'}
</section>
</body>
</html>`;
    files.push({ name: `OEBPS/${fileName}`, data: content });
    chapterFiles.push({
      fileName,
      title: ch.title || `Chapter ${index + 1}`,
      id: `ch${index + 1}`,
    });
  });

  // 4. nav.xhtml（EPUB3 目录，会作为书的第一页显示）
  const navItems = chapterFiles
    .map((ch) => `<li><a href="${ch.fileName}">${escapeXml(ch.title)}</a></li>`)
    .join('\n      ');
  const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>目录</title>
<style>
  body { font-family: sans-serif; margin: 2em 1em; }
  h1 { font-size: 1.4em; border-bottom: 1px solid #ccc; padding-bottom: 0.3em; }
  ol { list-style: none; padding-left: 0; }
  li { margin: 0.8em 0; }
  a { text-decoration: none; color: #0066cc; font-size: 1.1em; }
</style>
</head>
<body>
<nav epub:type="toc" id="toc">
  <h1>目录</h1>
  <ol>
      ${navItems}
  </ol>
</nav>
</body>
</html>`;
  files.push({ name: 'OEBPS/nav.xhtml', data: navXhtml });

  // 5. toc.ncx（EPUB2 目录，Kindle 转换器优先读它）
  const navPoints = chapterFiles
    .map(
      (
        ch,
        index,
      ) => `    <navPoint id="navPoint-${index + 1}" playOrder="${index + 1}">
      <navLabel><text>${escapeXml(ch.title)}</text></navLabel>
      <content src="${ch.fileName}"/>
    </navPoint>`,
    )
    .join('\n');

  const tocNcx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${uuid}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${safeTitle}</text></docTitle>
  <navMap>
${navPoints}
  </navMap>
</ncx>`;
  files.push({ name: 'OEBPS/toc.ncx', data: tocNcx });

  // 6. content.opf（manifest 加 ncx，spine 加 toc 属性，并把 nav 放到第一位）
  const manifestItems = chapterFiles
    .map(
      (ch) =>
        `<item id="${ch.id}" href="${ch.fileName}" media-type="application/xhtml+xml"/>`,
    )
    .join('\n    ');
  const spineItems = chapterFiles
    .map((ch) => `<itemref idref="${ch.id}"/>`)
    .join('\n    ');

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">${uuid}</dc:identifier>
    <dc:title>${safeTitle}</dc:title>
    <dc:creator>${safeAuthor}</dc:creator>
    <dc:language>zh-CN</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    ${manifestItems}
  </manifest>
  <spine toc="ncx">
    <itemref idref="nav"/>
    ${spineItems}
  </spine>
</package>`;
  files.push({ name: 'OEBPS/content.opf', data: contentOpf });

  return buildZip(files);
}

// ==================== 云函数入口 ====================
exports.main = async (event, context) => {
  const { to, title, author = '', chapters } = event;

  if (!to) return { success: false, message: '缺少收件人地址 (to)' };
  if (!chapters || !Array.isArray(chapters) || chapters.length === 0)
    return { success: false, message: '缺少内容 (chapters)' };

  try {
    // 手搓 EPUB Buffer
    const epubBuffer = generateMinimalEpub({ title, author, chapters });

    // 安全检查：EPUB 大小
    if (epubBuffer.length > 18 * 1024 * 1024) {
      return {
        success: false,
        message: `EPUB 文件过大 (${(epubBuffer.length / 1024 / 1024).toFixed(1)}MB)`,
      };
    }

    const transporter = nodemailer.createTransport(SMTP_CONFIG);
    await transporter.verify();

    const safeFileName = String(title || 'book').replace(/[\\/:*?"<>|]/g, '_');
    const info = await transporter.sendMail({
      from: `"Kindle Push" <${SMTP_CONFIG.auth.user}>`,
      to,
      subject: title,
      text: 'Kindle 推送文档',
      attachments: [
        {
          filename: `${safeFileName}.epub`,
          content: epubBuffer,
          contentType: 'application/epub+zip',
          contentDisposition: 'attachment',
        },
      ],
    });

    return {
      success: true,
      message: '邮件发送成功',
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('发送失败:', error);
    return { success: false, message: error.message, code: error.code };
  }
};
