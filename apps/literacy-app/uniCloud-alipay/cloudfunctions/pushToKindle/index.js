'use strict';

const nodemailer = require('nodemailer');
const sharp = require('sharp');

// 转译后的 quarto（esbuild --bundle --platform=node --format=cjs 产物）
const {
	generateEpub
} = require('./lib/quarto.cjs');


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
// ==================== 封面处理 ====================

/**
 * 把前端传来的 Base64 字符串解码为 Buffer
 * 兼容纯 Base64、Data URI、带换行的 Base64
 */
function base64ToBuffer(cover) {
	if (Buffer.isBuffer(cover)) return cover;
	if (cover instanceof Uint8Array) return Buffer.from(cover);
	if (typeof cover !== 'string') {
		throw new Error('cover 必须是 Base64 字符串');
	}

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

/**
 * 用 sharp 将封面统一转成 JPEG，保证最短边 >= 500px（Kindle 要求）
 */
async function normalizeCover(inputBuffer) {
	const image = sharp(inputBuffer, {
		failOn: 'none'
	});
	const meta = await image.metadata();

	const width = meta.width || 0;
	const height = meta.height || 0;
	if (!width || !height) {
		throw new Error('无法读取封面图片尺寸，可能是无效图片');
	}

	const minSide = Math.min(width, height);
	const maxSide = Math.max(width, height);
	let pipeline = image.rotate();

	if (minSide < 500) {
		const scale = 500 / minSide;
		pipeline = pipeline.resize({
			width: Math.round(width * scale),
			height: Math.round(height * scale),
			fit: 'fill',
		});
	}

	if (maxSide > 2000) {
		const scale = 2000 / maxSide;
		pipeline = pipeline.resize({
			width: Math.round(width * scale),
			height: Math.round(height * scale),
			fit: 'fill',
		});
	}

	return pipeline
		.jpeg({
			quality: 85,
			progressive: true
		})
		.toBuffer();
}

// ==================== EPUB 生成（转译后的 quarto） ====================

async function buildEpub({
	title,
	author,
	chapters,
	coverBuffer
}) {
	const epubChapters = chapters.map((ch, index) => ({
		title: ch.title || `Chapter ${index + 1}`,
		html: ch.html || ch.content || '<p></p>',
		insertTitle: false, // 关键：html 里已有大字标题，不要再自动插
	}));

	const epub = await generateEpub({
		title: title || 'Untitled',
		author: author || 'anonymous',
		chapters: epubChapters,
		cover: coverBuffer ? new Uint8Array(coverBuffer) : undefined,
		includeToc: true,
		language: 'zh-CN',
	});

	return Buffer.from(epub);
}

// ==================== 云函数入口 ====================

exports.main = async (event, context) => {
	const {
		to,
		title,
		author = '',
		chapters,
		cover
	} = event;

	if (!to) {
		return {
			success: false,
			message: '缺少收件人地址 (to)'
		};
	}
	if (!chapters || !Array.isArray(chapters) || chapters.length === 0) {
		return {
			success: false,
			message: '缺少内容 (chapters)'
		};
	}

	try {
		// 1. 封面：Base64 -> Buffer -> sharp 规范化
		let coverBuffer = null;
		if (cover) {
			const raw = base64ToBuffer(cover);
			coverBuffer = await normalizeCover(raw);
		}

		// 2. 生成 EPUB
		const epubBuffer = await buildEpub({
			title,
			author,
			chapters,
			coverBuffer,
		});

		// 3. 大小检查
		if (epubBuffer.length > 18 * 1024 * 1024) {
			return {
				success: false,
				message: `EPUB 文件过大 (${(epubBuffer.length / 1024 / 1024).toFixed(1)}MB)`,
			};
		}

		// 4. 发送邮件
		const transporter = nodemailer.createTransport(SMTP_CONFIG);
		await transporter.verify();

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
			}, ],
		});

		return {
			success: true,
			message: '邮件发送成功',
			messageId: info.messageId,
		};
	} catch (error) {
		console.error('发送失败:', error);
		return {
			success: false,
			message: error.message,
			code: error.code,
		};
	}
};