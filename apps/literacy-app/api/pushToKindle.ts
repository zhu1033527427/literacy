export interface PushToKindleChapter {
	title : string;
	html : string;
}

export interface PushToKindlePayload {
	to : string;
	title : string;
	chapters : PushToKindleChapter[];
	/** 封面 Base64（Data URI 或纯 Base64 均可，云函数会清洗） */
	cover ?: string;
}

/** 超时专用错误码，便于调用方区分"可能已发送"和"确定失败" */
export const PUSH_TIMEOUT_CODE = 'TIMEOUT_MAYBE_SENT';

export const pushToKindle = async (payload : PushToKindlePayload) => {
	try {
		const res = await uniCloud.callFunction({
			name: 'pushToKindle',
			data: {
				to: payload.to,
				title: payload.title,
				cover: payload.cover || '',
				chapters: payload.chapters,
			},
			// EPUB 生成 + QQ SMTP 发送大附件很容易超过默认 60s，
			// 延长等待时间，避免前端提前放弃（云函数其实还在正常跑）
			timeout: 120000,
		});

		// 防御：云函数异常时 result 可能为空
		if (!res || !res.result) {
			throw new Error('云函数无返回结果');
		}
		return res.result;
	} catch (err : any) {
		const msg = err?.message || String(err);

		// 超时场景：云函数可能已经发送成功，只是前端先挂断了
		if (/timeout/i.test(msg)) {
			const e = new Error('请求超时，邮件可能已发送，请稍后检查 Kindle 邮箱');
			(e as any).code = PUSH_TIMEOUT_CODE;
			throw e;
		}

		// 其他错误原样抛出，由调用方展示
		throw err;
	}
};