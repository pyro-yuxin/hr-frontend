# 知序平台招聘系统前端

首次启动时，将 `.env.example` 复制为 `.env`，再按本地后端地址调整配置。

前端启动与构建只读取本目录的 `.env`。浏览器使用 `VITE_API_BASE_URL`，本地 Vite 代理使用 `API_PROXY_TARGET`。修改文件后重启开发服务，生产部署需要重新构建。后端凭据只放在后端自己的配置文件中。

Word 和 PDF 通过鉴权接口统一预览；Word 首次转换可能较慢，请在 `.env` 设置预览等待上限：

```dotenv
# 等待预览的上限（毫秒），应略大于后端 RESUME_PREVIEW_TIMEOUT（秒）。
VITE_RESUME_PREVIEW_TIMEOUT_MS=130000
```

预览支持加载提示、失败重试和下载原件。OCR 在后台识别，姓名或邮箱校验不通过时留空并提示核对；识别期间可以查看预览和手动编辑表单。

## 管理入口

- 个人设置：修改用户名、姓名、手机号及登录密码；密码修改成功后重新登录。
- 员工、部门及 HR 名单向超级管理员和人事部成员开放。人事部成员可维护员工资料与部门，人事部负责人可任免部门负责人。超级管理员保留全部组织管理操作。
- 部门管理（超级管理员）：新增、编辑、删除部门；存在业务关联时保留并提示原因。
- 职位管理：HR 在管辖部门内维护职位，管理员管理全部；支持编辑、开放/关闭及删除无投递职位。
- 候选人管理：按阶段筛选，更正基础资料；沿用已有部门和面试官权限。

导航、列表、表单和弹窗共用青蓝主题；窄屏使用折叠导航。新增功能需要同步更新后端，旧登录令牌在后端更新后需重新登录。

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```


## 文件与代码规范

Vue 组件使用 PascalCase，页面入口使用 `index.vue` / `add.vue`；页面专用组件放在对应页面的 `components/`。TypeScript 文件使用 camelCase，各层按业务模块分目录：

```text
src/
├── apis/          # assistant/api.ts、candidate/api.ts 等；common/request.ts 共用客户端
├── components/    # common/、layout/、organization/、recruitment/、resume/
├── pages/         # 各业务页面及其专用 components/
├── stores/        # user/store.ts
├── styles/        # common/base.css、organization/index.css、recruitment/index.css
├── utils/         # common/、candidate/
└── router/        # index.ts 汇总页面路由
```

`main.ts`、`App.vue` 保留为应用入口。公共代码放在 `common/`，目录已表达业务范围时，文件名不重复业务前缀。

运行 `npm run format:check` 检查格式，`npm run format` 统一格式，`npm run build` 执行类型检查和生产构建。移动或重命名模块时直接更新引用，不保留旧路径兼容文件。
