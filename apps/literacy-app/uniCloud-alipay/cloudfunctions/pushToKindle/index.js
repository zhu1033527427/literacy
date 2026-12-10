'use strict';

const nodemailer = require('nodemailer');
const Jimp = require('jimp'); // 修改了这里

const {
	generateEpub
} = require('./lib/quarto.cjs');

const SMTP_CONFIG = {
	host: 'smtp.qq.com',
	port: 465,
	secure: true,
	auth: {
		user: process.env.MAIL_USER,
		pass: process.env.MAIL_PASS,
	},
};

function base64ToBuffer(cover) {
	if (Buffer.isBuffer(cover)) return cover;
	if (cover instanceof Uint8Array) return Buffer.from(cover);
	if (typeof cover !== 'string') throw new Error('cover 必须是 Base64 字符串');

	let s = cover.trim();
	if (s.startsWith('data:')) {
		const commaIdx = s.indexOf(',');
		if (commaIdx === -1) throw new Error('cover 的 Data URI 格式不合法');
		s = s.slice(commaIdx + 1);
	}
	s = s.replace(/[\r\n\t\s]/g, '');
	if (!s || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) {
		throw new Error('cover 不是合法的 Base64 字符串');
	}
	return Buffer.from(s, 'base64');
}

async function normalizeCover(inputBuffer) {
	let img;
	try {
		// 0.16.x 版本极其稳定，直接 read 即可，无需 mime 回退
		img = await Jimp.read(inputBuffer);
	} catch (err) {
		throw new Error(`无法读取封面图片尺寸: ${err.message}`);
	}

	const w = img.bitmap.width;
	const h = img.bitmap.height;
	if (!w || !h) throw new Error('无法读取封面图片尺寸，可能是无效图片');

	const min = Math.min(w, h);
	const max = Math.max(w, h);

	if (min < 500) {
		const k = 500 / min;
		img.resize(Math.round(w * k), Math.round(h * k));
	}

	const newMax = Math.max(img.bitmap.width, img.bitmap.height);
	if (newMax > 2000) {
		const k = 2000 / newMax;
		img.resize(Math.round(img.bitmap.width * k), Math.round(img.bitmap.height * k));
	}

	return img.quality(85).getBufferAsync(Jimp.MIME_JPEG);
}

async function buildEpub({
	title,
	author,
	chapters,
	coverBuffer
}) {
	const epubChapters = chapters.map((ch, index) => ({
		title: ch.title || `Chapter ${index + 1}`,
		html: ch.html || ch.content || '<p></p>',
		insertTitle: false,
	}));

	const epub = await generateEpub({
		title: title || 'Untitled',
		author: author || 'anonymous',
		chapters: epubChapters,
		cover: coverBuffer || undefined, // 直接传 Buffer
		includeToc: true,
		language: 'zh-CN',
	});

	return Buffer.from(epub);
}

exports.main = async (event, context) => {
	const {
		to,
		title,
		author = '',
		chapters,
		cover
	} = event;

	if (!to) return {
		success: false,
		message: '缺少收件人地址 (to)'
	};
	if (!chapters || !Array.isArray(chapters) || chapters.length === 0) {
		return {
			success: false,
			message: '缺少内容 (chapters)'
		};
	}

	try {
		let coverBuffer = null;
		if (cover) {
			try {
				const raw = base64ToBuffer(cover);
				coverBuffer = await normalizeCover(raw);
			} catch (err) {
				console.warn('[pushToKindle] 封面处理失败，使用无封面继续推送:', err.message);
				coverBuffer = null;
			}
		}

		const epubBuffer = await buildEpub({
			title,
			author,
			chapters,
			coverBuffer
		});

		if (epubBuffer.length > 18 * 1024 * 1024) {
			return {
				success: false,
				message: `EPUB 文件过大 (${(epubBuffer.length / 1024 / 1024).toFixed(1)}MB)`
			};
		}

		const transporter = nodemailer.createTransport(SMTP_CONFIG);
		// 注意：依旧不要 verify()

		const safeFileName = String(title || 'book').replace(/[\\/:*?"<>|]/g, '_');

		const info = await transporter.sendMail({
			from: `"Kindle Push" <${SMTP_CONFIG.auth.user}>`,
			to,
			subject: title,
			text: 'Kindle 推送文档',
			attachments: [{
				filename: `${safeFileName}.epub`,
				content: epubBuffer,
				contentType: 'application/epub+zip',
				contentDisposition: 'attachment',
			}],
		});

		return {
			success: true,
			message: '邮件发送成功',
			messageId: info.messageId
		};
	} catch (error) {
		console.error('发送失败:', error);
		return {
			success: false,
			message: error.message,
			code: error.code
		};
	}
};