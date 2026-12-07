/**
 * 跨平台 Base64 编解码
 * @description 不依赖宿主环境的全局 atob / btoa，使用纯算术实现，
 * 可在 H5、小程序、App（uni-app x 的 Kotlin / Swift / ArkTS）全端运行。
 * <br>encodeBase64 内部已做 UTF-8 处理，可直接编码中文等非 ASCII 字符，
 * 无需再写 btoa(unescape(encodeURIComponent(str))) 这种兼容写法。
 *
 * @example
 * const str = decodeBase64('5L2g5aW9')   // => '你好'
 * const b64 = encodeBase64('你好')       // => '5L2g5aW9'
 */

const BASE64_ALPHABET: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/** 2 的幂查表，避免使用位运算（UTS 中 number 归约到各平台类型时位运算行为不一致） */
const POW2: number[] = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096]

/** UTF-16 代理项区间 */
const SURROGATE_HIGH_START: number = 0xD800
const SURROGATE_HIGH_END: number = 0xDBFF
const SURROGATE_LOW_START: number = 0xDC00

/** 字符 → 6bit 取值的反查表，惰性构建（-1 表示非法字符） */
let base64Lookup: number[] | null = null

function getBase64Lookup(): number[] {
	if (base64Lookup != null) return base64Lookup!
	const lookup: number[] = []
	for (let i: number = 0; i < 256; i++) {
		lookup.push(-1)
	}
	for (let i: number = 0; i < BASE64_ALPHABET.length; i++) {
		lookup[BASE64_ALPHABET.charCodeAt(i)] = i
	}
	base64Lookup = lookup
	return lookup
}

/** 字符串按 UTF-8 编码为字节数组 */
function stringToUtf8Bytes(input: string): number[] {
	const bytes: number[] = []
	let i: number = 0
	while (i < input.length) {
		const code: number = input.charCodeAt(i)
		if (code < 0x80) {
			// 0xxxxxxx
			bytes.push(code)
		} else if (code < 0x800) {
			// 110xxxxx 10xxxxxx
			bytes.push(Math.floor(code / 64) + 0xC0)
			bytes.push(code % 64 + 0x80)
		} else if (code < SURROGATE_HIGH_START || code > SURROGATE_HIGH_END + 1) {
			// 1110xxxx 10xxxxxx 10xxxxxx（含 U+DBFF 之后到 U+DFFF 的区间，避免漏判低位代理）
			bytes.push(Math.floor(code / 4096) + 0xE0)
			bytes.push(Math.floor(code / 64) % 64 + 0x80)
			bytes.push(code % 64 + 0x80)
		} else {
			// UTF-16 代理对 → 单个码点 → 4 字节 UTF-8
			const low: number = i + 1 < input.length ? input.charCodeAt(i + 1) : SURROGATE_LOW_START
			i = i + 1
			const codePoint: number = 0x10000 + (code - SURROGATE_HIGH_START) * 1024 + (low - SURROGATE_LOW_START)
			bytes.push(Math.floor(codePoint / 262144) + 0xF0)
			bytes.push(Math.floor(codePoint / 4096) % 64 + 0x80)
			bytes.push(Math.floor(codePoint / 64) % 64 + 0x80)
			bytes.push(codePoint % 64 + 0x80)
		}
		i = i + 1
	}
	return bytes
}

/**
 * Base64 解码，等价于宿主环境的 atob
 * @description 自动忽略换行、空格与填充符 `=`，兼容标准 Base64。
 * @param input Base64 字符串
 * @returns 解码后的原始字符串（每个字符为一个字节，范围 0-255）
 */
export function decodeBase64(input: string): string {
	const lookup: number[] = getBase64Lookup()
	let out: string = ''
	let buffer: number = 0
	let bits: number = 0
	for (let i: number = 0; i < input.length; i++) {
		const charCode: number = input.charCodeAt(i)
		// 越界索引在 UTS 中会取到 null，这里提前过滤中文等非 Latin-1 字符
		if (charCode > 255) continue
		const code: number = lookup[charCode]
		if (code < 0) continue
		buffer = buffer * 64 + code
		bits = bits + 6
		if (bits >= 8) {
			bits = bits - 8
			out = out + String.fromCharCode(Math.floor(buffer / POW2[bits]) % 256)
			buffer = buffer % POW2[bits]
		}
	}
	return out
}

/**
 * Base64 编码，等价于宿主环境的 btoa，并额外支持非 ASCII 字符
 * @description 内部先按 UTF-8 编码，因此中文无需先做 encodeURIComponent / unescape。
 * @param input 待编码的原始字符串
 * @returns 标准 Base64 字符串（含必要的 `=` 填充）
 */
export function encodeBase64(input: string): string {
	const bytes: number[] = stringToUtf8Bytes(input)
	let out: string = ''
	let i: number = 0
	while (i < bytes.length) {
		const hasSecond: boolean = i + 1 < bytes.length
		const hasThird: boolean = i + 2 < bytes.length
		const b1: number = hasSecond ? bytes[i + 1] : 0
		const b2: number = hasThird ? bytes[i + 2] : 0
		const triple: number = bytes[i] * 65536 + b1 * 256 + b2
		out = out + BASE64_ALPHABET.charAt(Math.floor(triple / 262144) % 64)
		out = out + BASE64_ALPHABET.charAt(Math.floor(triple / 4096) % 64)
		out = out + (hasSecond ? BASE64_ALPHABET.charAt(Math.floor(triple / 64) % 64) : '=')
		out = out + (hasThird ? BASE64_ALPHABET.charAt(triple % 64) : '=')
		i = i + 3
	}
	return out
}

/**
 * Base64 解码为字节数组
 * @param input Base64 字符串（可带 data:xxx;base64, 前缀）
 * @returns 字节数组
 */
export function decodeBase64ToBytes(input: string): number[] {
	const commaIndex: number = input.indexOf(',')
	const body: string = commaIndex >= 0 ? input.substring(commaIndex + 1) : input
	const raw: string = decodeBase64(body)
	const bytes: number[] = []
	for (let i: number = 0; i < raw.length; i++) {
		bytes.push(raw.charCodeAt(i))
	}
	return bytes
}
