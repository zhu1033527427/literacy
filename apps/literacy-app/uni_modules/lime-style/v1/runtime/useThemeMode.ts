// @ts-nocheck
// #ifndef UNI-APP-X
import { type ComputedRef, ref, watch,  getCurrentScope, onScopeDispose, computed, reactive  } from './vue';
// #endif

type ThemeMode = 'light' | 'dark' | 'auto'
const THEME_LOCAL_STORAGE_KEY = 'app-theme-preference'

let limeThemeId = -1
export const isDarkMode = ref(false)

// #ifdef WEB
function applyPageHeadTheme (pageHead : Element) {
	const backBtn = pageHead.querySelector('svg')
	const path = backBtn?.querySelector('path')

	if (isDarkMode.value) {
		pageHead.style.backgroundColor = '#181818'
		pageHead.style.color = ''
		if(!path) return
		path.style.fill = '#ffffff'
	} else {
		pageHead.style.backgroundColor = 'rgb(245, 245, 245)'
		pageHead.style.color = 'rgb(0, 0, 0)'
		if(!path) return
		path.style.fill = '#000000'
	}
}
// #endif

function updateWebTheme () {
	// #ifdef WEB
	// 设置 :root 的 data-lime-theme 属性
	const root = document.documentElement
	if (isDarkMode.value) {
		root.setAttribute('data-lime-theme', 'dark')
	} else {
		root.removeAttribute('data-lime-theme')
	}
	
	const pageHead = document.querySelector(".uni-page-head");
	if(!pageHead) return
	applyPageHeadTheme(pageHead)
	// #endif
}

// #ifdef WEB
let pageHeadObserver : MutationObserver | null = null
function observePageHead() {
	if (pageHeadObserver) return
	pageHeadObserver = new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			for (const node of mutation.addedNodes) {
				if (node instanceof Element && node.classList?.contains('uni-page-head')) {
					applyPageHeadTheme(node)
				}
				if (node instanceof Element) {
					const heads = node.querySelectorAll?.('.uni-page-head')
					if (heads) {
						for (const head of heads) {
							applyPageHeadTheme(head as Element)
						}
					}
				}
			}
		}
	})
	pageHeadObserver.observe(document.body, { childList: true, subtree: true })
}
// #endif


export function getTheme(): 'dark' | 'light' {
	let _theme = ''
	// #ifndef UNI-APP-X && APP
	// #ifndef APP
	let mode = uni.getStorageSync(THEME_LOCAL_STORAGE_KEY) || 'auto'
	const theme = uni.getAppBaseInfo().theme; // dark | light // 小程序 // hostTheme 仅app
	// const {osTheme, theme} = uni.getSystemInfoSync();
	_theme = mode === 'auto' ? (theme || 'light') : mode
	// #endif
	
	// #ifdef APP
	let theme = uni.getSystemInfoSync().theme
	// #ifndef APP-HARMONY
	theme = plus?.navigator.getUIStyle() || theme;  
	// #endif
	_theme = theme
	// #endif
	console.log('_theme:::', _theme)
	return _theme
	// #endif
	
	
	// #ifdef UNI-APP-X && APP
	let { osTheme, appTheme } = uni.getSystemInfoSync();
	return appTheme == "auto" ? osTheme! : appTheme!
	// #endif
}

export function stop() {
	
	// #ifndef UNI-APP-X && APP
	if(uni.offHostThemeChange){
		uni.offHostThemeChange(limeThemeId)
	}
	
	// #endif
	
	// #ifdef UNI-APP-X && APP
	uni.offAppThemeChange(limeThemeId)
	// #endif
}


// 检查系统主题
export const checkSystemTheme = () => {
	
	stop()
	
	// #ifndef UNI-APP-X && APP
	// #ifdef APP
	// if(plus){
	// 	plus.nativeUI.setUIStyle("auto")
	// }
	// #endif
	const theme = getTheme()
	isDarkMode.value = theme == 'dark'
	// #ifdef WEB
	observePageHead()
	// #endif
	if(uni.onHostThemeChange){
		limeThemeId = uni.onHostThemeChange(({theme}) => {
			isDarkMode.value = theme == 'dark'
		});
	}
	if(uni.onThemeChange){
		uni.onThemeChange(({ theme }) => {
			if(theme == 'auto') {
				theme = getTheme()
			}
			isDarkMode.value = theme == 'dark' 
		})
	}
	// #endif
	
	// #ifdef UNI-APP-X && APP
	// uni.setAppTheme({
	// 	theme: "auto"
	// });
	const theme = getTheme()
	isDarkMode.value = theme == 'dark'
	limeThemeId = uni.onAppThemeChange((result : AppThemeChangeResult) => {
		isDarkMode.value = result.appTheme.trim() == 'dark'
	})
	// #endif
}

export function toggleThemeMode(theme: ThemeMode) {
	// #ifdef UNI-APP-X && APP
	uni.setAppTheme({
		theme,
		success: function (result: SetAppThemeSuccessResult) {
			let theme = result.theme
			if(theme == 'auto') {
				theme = getTheme()
			}
			isDarkMode.value = theme == 'dark'
		},
		fail: function (e : IAppThemeFail) {
			console.log("设置appTheme为 auto 失败,原因:", e.errMsg)
		}
	})
	// #endif
	
	
	
	// #ifndef UNI-APP-X && APP
	
	// #ifdef APP
	plus?.nativeUI.setUIStyle(theme)
	// #endif
	
	// #ifndef APP
	uni.setStorageSync(THEME_LOCAL_STORAGE_KEY, theme)
	// #endif
	isDarkMode.value = getTheme() == 'dark'
	// #endif
	
	// #ifdef WEB
	updateWebTheme()
	// #endif
}


export function toggleTheme() {
	toggleThemeMode(isDarkMode.value ? 'light' : 'dark')
}

// #ifdef WEB
watch(isDarkMode, ()=>{
	updateWebTheme()
})
// #endif