// @ts-nocheck

/**
 * base64转路径
 * @param {Object} base64
 */
export function base64ToPath(base64: string, filename: string | null = null):Promise<string> {
	return new Promise((resolve,reject) => {
		const [, format] = /^data:image\/(\w+);base64,/.exec(base64) || [];
		const fs = uni.getFileSystemManager()
		//自定义文件名
		if (!filename && !format) {
			reject(new Error('ERROR_BASE64SRC_PARSE'))
		}
		// const time = new Date().getTime();
		const name = filename || `${new Date().getTime()}.${format}`;
		const filePath = `${uni.env.CACHE_PATH}/${name}`
		fs.writeFile({
			filePath,
			data: base64.split(',')[1], 
			encoding: 'base64',
			success() {
				resolve(filePath)
			},
			fail(err) {
				console.error(err)
				reject(err)
			}
		})
	})
}