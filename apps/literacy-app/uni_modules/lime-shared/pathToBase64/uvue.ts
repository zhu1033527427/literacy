// @ts-nocheck
function isImage(extension : string) {
	const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp", "svg"];
	return imageExtensions.includes(extension.toLowerCase());
}
function isVideo(extension : string) {
	const videoExtensions = ["mp4", "webm", "mov", "avi", "mkv", "flv", "wmv", "3gp", "ogg", "m4v"];
	return videoExtensions.includes(extension.toLowerCase());
}

export function pathToBase64(path : string) : Promise<string> {
	if (/^data:/.test(path)) return path
	let extension = path.substring(path.lastIndexOf('.') + 1);
	const isImageFile = isImage(extension)
	const isVideoFile = isVideo(extension)
	let prefix = ''
	if (isImageFile) {
		prefix = 'image/';
		if(extension == 'svg') {
			extension += '+xml'
		}
	} else if (isVideoFile) {
		prefix = 'video/';
	} else if (extension === 'pdf') {
		prefix = 'application/pdf';
	} else if (extension === 'txt') {
		prefix = 'text/plain';
	} else {
		prefix = 'application/octet-stream';
	}
	return new Promise((resolve, reject) => {
		uni.getFileSystemManager().readFile({
			filePath: path,
			encoding: 'base64',
			success: (res) => {
				resolve(`data:${prefix}${extension};base64,${res.data}`)
			},
			fail: (error) => {
				console.error({ error, path })
				reject(error)
			}
		})
	})
}