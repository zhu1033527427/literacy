// 1. 原生读取本地文件（支持 wxfile://）
function localFileToBase64(filePath) {
	return new Promise((resolve, reject) => {
		wx.getFileSystemManager().readFile({
			filePath,
			encoding: 'base64',
			success: (res) => resolve(res.data),
			fail: (err) => reject(new Error(`读取失败: ${err.errMsg}`)),
		});
	});
}

// 2. 统一处理封面
export async function getCoverBase64(image) {
	if (!image) return '';
	let filePath = image;

	// 如果是网络图片，必须先下载到本地临时路径
	if (/^https?:\/\//i.test(image)) {
		const res = await new Promise((resolve, reject) => {
			uni.downloadFile({ url: image, success: resolve, fail: reject });
		});
		if (res.statusCode !== 200 || !res.tempFilePath) {
			throw new Error(`下载失败 status=${res.statusCode}`);
		}
		filePath = res.tempFilePath; // 拿到 wxfile:// 路径
	}

	// 读取为 Base64
	const base64 = await localFileToBase64(filePath);

	// 简单防呆：防止读到空文件或错误信息
	if (!base64 || base64.length < 500) {
		throw new Error('封面数据过短，可能不是真实图片');
	}
	return base64;
}