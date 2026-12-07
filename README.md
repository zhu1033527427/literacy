# Literacy

面向儿童的汉字识读辅助应用：拍摄或选择图片进行文字识别，将识别结果整理为学习素材，并可查询汉字信息、练习书写和发送内容到 Kindle。

## 功能

- **图片 OCR**：选择或拍摄图片，识别图片中的文字；支持单张和批量识别。
- **素材管理**：在首页查看和管理识别生成的素材。
- **汉字学习**：查询汉字拼音、释义和笔顺数据，并提供学习与书写页面。
- **Kindle 推送**：设置 Kindle 邮箱，将素材整理成电子书并通过邮件发送。

> 识字游戏页面目前仍处于开发中，页面中的游戏入口尚未开放。

## 技术栈

- 前端：Vue 3、uni-app x、UTS、Pinia
- 小程序与 H5：DCloud uni-app 构建工具
- 后端：FastAPI、RapidOCR、Pydantic
- 工作区：pnpm monorepo
- 云函数：uniCloud（支付宝云空间），用于字典查询和 Kindle 邮件推送

## 项目结构

```text
apps/
  literacy-app/       uni-app x 前端、页面、状态管理及 uniCloud 云函数
packages/
  shared-config/      前后端 API 地址配置
  shared-types/       前后端共享类型
services/
  literacy-api/       FastAPI OCR 与汉字字典服务
```

## 环境要求

- Node.js 与 pnpm（仓库指定 pnpm `12.15.0`）
- Python 3，以及 `services/literacy-api/requirements.txt` 中的依赖
- H5：现代浏览器
- 微信小程序：微信开发者工具；预览时还需配置小程序的网络请求域名
- Kindle 推送：已部署的 uniCloud（支付宝）云函数及 QQ 邮箱 SMTP 授权码

## 本地开发

### 1. 安装前端依赖

在项目根目录执行：

```sh
pnpm install
```

### 2. 配置 API 地址和密钥

`packages/shared-config/config.ts` 是本地配置文件，已加入 `.gitignore`。首次运行时从模板创建：

```sh
cp packages/shared-config/config.example.js packages/shared-config/config.ts
```

编辑 `packages/shared-config/config.ts`：

```ts
export const BASE_URL = 'http://localhost:8000'
export const API_KEY = 'your_local_api_key'
```

`BASE_URL` 应指向运行中后端可访问的地址。若使用微信开发者工具，通常需要改成开发机在局域网中的地址，并按需配置小程序合法请求域名或开发者工具的本地调试设置。

### 3. 启动 OCR 与字典 API

在项目根目录创建 Python 虚拟环境并安装依赖：

```sh
python3 -m venv services/literacy-api/.venv
source services/literacy-api/.venv/bin/activate
python -m pip install -r services/literacy-api/requirements.txt
```

设置与前端配置相同的本地 API Key，然后启动服务：

```sh
export API_KEY='your_local_api_key'
cd services/literacy-api
python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

健康检查地址：<http://localhost:8000/health>；FastAPI 文档：<http://localhost:8000/docs>。

### 4. 启动前端

在另一个终端回到项目根目录运行 H5：

```sh
pnpm run dev:h5
```

启动微信小程序开发构建：

```sh
pnpm --filter literacy-app run dev:mp-weixin
```

构建产物位于 `apps/literacy-app/dist/dev/mp-weixin`，可用微信开发者工具导入。`pnpm run frontend` 会尝试调用 macOS 上默认路径的微信开发者工具 CLI 自动打开项目。

## 生产与云服务配置

- 后端通过 `API_KEY` 环境变量校验 `X-API-Key` 请求头。部署时请使用自己的密钥，并通过安全的环境变量管理方式配置。
- 前端配置中的 API Key 会随应用一同分发，不能视为秘密凭证。生产环境请使用适当的服务端鉴权、访问控制和网络配置，不要将真实服务凭证提交到仓库。
- Kindle 推送云函数位于 `apps/literacy-app/uniCloud-alipay/cloudfunctions/pushToKindle`。部署前在云函数环境变量中设置 `MAIL_USER` 和 `MAIL_PASS`（QQ 邮箱及其 SMTP 授权码），并在 Kindle 账户中允许该发件地址发送个人文档。
- 字典数据由 `services/literacy-api/dict/data/chars.json` 提供，服务启动时加载。

## API 概览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/health` | 检查服务状态 |
| `POST` | `/ocr/single` | 识别单张图片 |
| `POST` | `/ocr/batch` | 批量识别图片 |
| `GET` | `/dict/char/{char}` | 查询汉字拼音及释义 |

除健康检查外，API 请求需要通过 `X-API-Key` 请求头提供 API Key。