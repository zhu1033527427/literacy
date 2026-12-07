# Lime-Style v2 设计系统 Skill

> 帮助 AI 正确使用 lime-style v2 的颜色 token、设计函数和 mixins

## 🎨 颜色系统

### 功能色 (50-900)

```scss
// 主色
$primary-50, $primary-100, $primary-200, $primary-300, $primary-400
$primary-500 (主色)
$primary-600, $primary-700, $primary-800, $primary-900

// 成功色
$success-50 to $success-900

// 警告色
$warning-50 to $warning-900

// 错误色
$error-50 to $error-900

// 信息色
$info-50 to $info-900
```

### 中性色 (50-950)

```scss
$gray-50, $gray-100, $gray-200, $gray-300, $gray-400
$gray-500
$gray-600, $gray-700, $gray-800, $gray-900, $gray-950
```

## 🔧 核心函数

### 颜色生成函数

```scss
// 生成功能色色阶
// 内部使用，外部通常直接使用 token
@function genLightColor($color, $index)

// 中性色生成器 (ease-in-out 平滑)
@function genNeutral($index, $steps: 11, $start: 250, $end: 20)

// Tailwind 风格调用
@function genTailwindColor($color, $tailwind-index, $theme: default)
```

### 暗色主题

```scss
// 暗色版本生成
@function genDarkColor($color, $index, $bg-color: #141414)

// 统一入口
@function genColor($color, $index, $theme: default, $bg-color: #141414)
```

### 工具函数

```scss
// 透明度叠加
@function genAlphaColor($color, $alpha)

// 暗化颜色 (浅色模式)
@function genSolidColorLight($color, $brightness)

// 亮化颜色 (暗色模式)
@function genSolidColorDark($color, $brightness)
```

## 📦 Token 分类

### 基础颜色

```scss
$white
$black
```

### 交互状态

```scss
// 浅色模式
$primary-hover, $primary-select, $primary-active
$success-hover, $success-select, $success-active
$warning-hover, $warning-select, $warning-active
$error-hover, $error-select, $error-active
$info-hover, $info-select, $info-active

// 暗色模式
// 使用 $dark- 前缀，如 $dark-primary-500
```

### 柔和色（用于 Soft/Filled 按钮）

```scss
$primary-soft, $primary-soft-hover
$success-soft, $success-soft-hover
$warning-soft, $warning-soft-hover
$error-soft, $error-soft-hover
$info-soft, $info-soft-hover
```

### 背景色

```scss
$bg-page, $bg-surface, $bg-secondary, $bg-tertiary
$bg-elevated, $bg-spotlight
```

### 文字色

```scss
$text-primary, $text-secondary
$text-tertiary, $text-quaternary
```

### 边框色

```scss
$border-primary, $border-secondary
$border-tertiary, $border-quaternary
```

### 圆角

```scss
$radius-sm, $radius-base, $radius-md, $radius-lg, $radius-xl
```

### 间距

```scss
$spacing-2xs, $spacing-xs, $spacing-sm, $spacing-md
$spacing-lg, $spacing-xl, $spacing-2xl, $spacing-3xl
```

## 🧩 BEM 命名系统

### 核心 Mixins

```scss
@use '@/uni_modules/lime-style/v2/mixins' as *;
```

#### 1. 块 (Block)

```scss
@include bem('button') {
  // .l-button
}
```

#### 2. 元素 (Element)

```scss
@include bem('button') {
  @include e('icon', 'text') {
    // .l-button__icon
    // .l-button__text
  }
}
```

#### 3. 修饰符 (Modifier)

```scss
@include bem('button') {
  @include m('primary', 'large') {
    // .l-button--primary
    // .l-button--large
  }
}
```

#### 4. 修饰符变体 (Variant)

```scss
@include bem('button') {
  @include m('active') {
    @include v('border') {
      // .l-button--active-border
    }
  }
}
```

#### 5. 子元素 (Child)

```scss
@include bem('button') {
  @include c('img') {
    // .l-button-img
  }
}
```

#### 6. 组合使用

```scss
@include bem('button') {
  @include em('icon', 'small', 'primary') {
    // .l-button__icon--small--primary
  }
  
  @include m-not('disabled') {
    // :not(.l-button--disabled)
  }
}
```

### BEM 完整示例

```scss
@include bem('card') {
  padding: $spacing-md;
  background: $bg-surface;
  border-radius: $radius-lg;
  
  @include e('header', 'body', 'footer') {
    padding: $spacing-sm;
  }
  
  @include m('primary') {
    border: 1px solid $primary-500;
  }
  
  @include m('shadow') {
    box-shadow: $shadow-md;
  }
  
  @include e('header') {
    @include m('compact') {
      padding: $spacing-xs;
    }
  }
}
```

## 🎯 使用最佳实践

### 1. 使用语义化 Token (推荐)

❌ 不推荐：直接使用色阶
```scss
background: $primary-600;  // 不推荐
```

✅ 推荐：使用语义化 Token
```scss
background: $primary-hover;  // hover 状态
color: $text-primary;
border: 1px solid $border-primary;
```

### 2. 色阶含义

| 色阶 | 典型用途 |
|------|----------|
| 50-100 | 背景填充、禁用状态 |
| 200-400 | 边框、辅助文字 |
| 500 | 主色、品牌色 |
| 600-700 | Hover 状态、强调 |
| 800-900 | 深色背景、暗色模式 |

### 3. 通用组件示例

```scss
// 按钮组件
@include bem('btn') {
  background: $primary-500;
  color: $white;
  padding: $spacing-sm $spacing-md;
  border-radius: $radius-base;
  
  @include m('primary') {
    background: $primary-500;
  }
  
  @include m('ghost') {
    background: transparent;
    border: 1px solid $border-primary;
    color: $text-primary;
  }
  
  @include m('hover') {
    background: $primary-hover;
  }
  
  @include e('icon') {
    margin-right: $spacing-xs;
  }
  
  @include m('disabled') {
    background: $primary-200;
    color: $text-quaternary;
  }
}

// 输入框
@include bem('input') {
  background: $bg-tertiary;
  border: 1px solid $border-primary;
  border-radius: $radius-base;
  padding: $spacing-sm;
  color: $text-primary;
  
  @include m('focus') {
    border-color: $primary-500;
  }
}
```

### UniApp X 使用示例 (Vue 3 Composition API)

```vue
<template>
  <view class="container">
    <!-- 按钮 - 使用 hover-class -->
    <view 
      class="l-btn l-btn--primary"
      hover-class="l-btn--hover"
      :class="{ 'l-btn--disabled': disabled }"
    >
      <text class="l-btn__icon">👍</text>
      <text class="l-btn__text">点击我</text>
    </view>
    
    <!-- 输入框 - 使用 focus 类 -->
    <view 
      class="l-input"
      :class="{ 'l-input--focus': isFocus }"
      @focus="isFocus = true"
      @blur="isFocus = false"
    >
      <input placeholder="请输入内容" />
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'

const disabled = ref(false)
const isFocus = ref(false)
</script>
```

## 🔌 工具函数

### CSS 变量创建

```scss
@function create-var($name, $value, $use-var: true)

$my-color: create-var('my-color', #ff0000);
// => var(--l-my-color, #ff0000)
```

### 单位转换

```scss
@function rpx-to-px($value)
// 将 rpx 转换为 px (VUE2)
```

### 数学工具

```scss
@function safe-div($dividend, $divisor)
// 跨版本兼容除法

@function strip-unit($number)
// 去掉数值的单位

@function parse-number($string)
// 从字符串解析数值

@function parse-integer($string)
// 从字符串解析整数
```

## 🔗 参考文件

- [颜色 Token](tokens/colors.scss)
- [颜色生成器](tokens/_colorGen.scss)
- [暗色主题](theme/dark.scss)
- [主题入口](theme/index.scss)
- [BEM 命名系统](mixins/_bem.scss)
- [CSS 变量工具](mixins/_create.scss)
- [工具函数](mixins/_functions.scss)
