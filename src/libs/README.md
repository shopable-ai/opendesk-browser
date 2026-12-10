# OpenDesk Browser 公共预装第三方库

更新：2026-10-11，R15.9 交接。实际源码与**规划中的文件**必须分开：部分库已接线但尚未通过最新同候选工程/Chrome 验收，不能因文件存在就视为正式可交付。总需求见 [公共预装合同](../../docs/architecture/browser-framework/public-preinstalled-libraries.contract.zh-CN.md)。

> **按来源选依赖，而不是“见到 `src/libs` 就 import”**：本地多文件混合用法（HTTPS ESM / npm ESM / 相对 ESM **三条真正的 import**，再加项目声明的**按需预置库**与运行器的**默认库**）见[五种依赖使用合同](../../docs/framework/universal-dependency-runtime-usage-contract.zh-CN.md)。当前 Catalog 13 项中默认 3 项、其余 10 项按需且按世界授权；React/Vue 另归 Page Frameworks。扩展构建时打包 ≠ 运行时自动加载 ≠ 同一 JS 实例，不能靠增加 `@opendesk/ui` 挂载 UI 来证明纯 Import 正确。混合五来源仍待同包 Chrome 实测。

## 首先确认用户代码入口（2026-10-12 补充的不可回退需求）

用户**不需要**把内置变量通过 `main` 参数传入。Controller 多文件 ESM 直接写：

```js
export default async function main() {
  const title = await page.title();
  return {title,words:_.words(title),date:dayjs().format('YYYY-MM-DD')};
}
```

Sidebar 内联 Controller 草稿写 `async function main()`（不含 `export default`），拥有同样的 `page`、`_`、`dayjs` 使用合同。这里 `page` / `params` 是受控 Worker 的**词法能力**，不是网页 `window.page`；`_` / `dayjs` / `OpenDeskLibs` 由内置库注册器只在 Controller / Page USER_SCRIPT 世界预装。Controller 的旧 `main({page})` ESM 入口仍兼容，但不能以此要求新用户显式传参。

Page USER_SCRIPT 用 `document` + 默认 `_` / `dayjs`，没有 Controller `page`。SW、Side Panel 可信宿主和扩展自定义 HTML 页面要在**各自的 WXT 固定入口**静态导入依赖，不能把 `src/libs` 当作整个浏览器共享的 JS 全局；安装的 Side Panel 工具 iframe 使用 `OpenDeskTool.root/request`，不继承主扩展全局。可选 Page 库按多个 `@opendesk-lib` 行有序声明、按需加载；无 CDN、不污染网站 MAIN。

具体的世界矩阵、正确 API、零参数 Controller/Page 双 Demo 和下一阶段验收入口，见 **[零参数 main 与预装库使用合同](../../docs/api/runtime-globals-and-preinstalled-libraries.zh-CN.md)**。请优先引用该规范，避免继续从历史样例误推导 `main({page,params})` 是强制签名。

**四类用法的可复制演示（R16.5）**：普通用户 [Controller 零参数 ESM](../../examples/programs/controller-globals-zero-arg/README.md)、[Page 零参数 ESM](../../examples/programs/page-globals-zero-arg/README.md)、[单文件 Page](../../examples/programs/single-file/page-globals-zero-arg.js) 使用已提供的变量；扩展维护者的 [Background/可信 Side Panel/自定义页静态 import](../../examples/libs/trusted-imports/README.zh-CN.md) 与用户的 [可打包 Side Panel 工具 OpenDeskTool](../../examples/sidebar-tools/runtime-globals-demo/README.md) 则走各自独立构建/沙箱规则。每类都有 Node/打包校验，原生 Chrome 结果仍单独记账。不要把这五类源码格式混作一份 `main({page})` 模板。

## 多库组合（R16.6 新增）

普通用户无需传参、无需 npm：单文件 Page 源码最前面依次写 `// @opendesk-lib react`、`// @opendesk-lib axios`、`// @opendesk-lib query-string`，再写零参数 `async function main()`。正式 UserScript 元数据头也接受多条。支持最多六条声明、重复去重、按作者顺序加载，拒绝 React+Vue 和 `@require` 混用。

读取器为组合共享一次本地 manifest，并对每个选中的本地资源校验固定 SHA/ABI。编译结果整体不能超过 512 KiB；超限直接 `E_PAGE_SOURCE_LIMIT`，不能通过增加浏览器权限或加载运行时 CDN 解决。新安装验收回执绑定每项 ID/SHA，历史单库回执不会自动批准多库更新。

双库单文件：[Axios + query-string](../../examples/programs/single-file/page-axios-query-string.README.md)；受管三库 React UI：[React + Axios + query-string](../../examples/programs/page-ui-react-axios-query/README.md)。React 的固定资源包含 ReactDOM，只加载一份；**可见 React UI 仍须使用已有受管挂载/Stop 系统**。本次新增源码和 Node 回归并不能替代新候选的 Chrome 原生结果。

## 1. 当前真实目录及库状态

```text
src/libs/
  catalog.js                  唯一作者元数据：公开 API、许可证
  runtime-contract.js         运行 ABI、文件、版本、执行环境
  core.js / loader.js          默认库安装和扩展内固定 SHA 资源读取
  identity.js                  已安装/候选程序的 ABI、bundle 身份
  runtime/bootstrap.js        原有注册握手
  packages/
    lodash.js                  已实现，受控 8 个方法
    dayjs.js                   已实现，核心 + duration/utc/timezone/customParseFormat
    js-cookie.js               已实现，Page USER_SCRIPT 显式 opt-in
    crypto-js.js               R15.8 新接线，真实 CryptoJS 子集（待构建/Chrome 验收）
    file-saver.js              R15.8 新接线，真实 FileSaver，仅 Page Blob 保存（待 Chrome 验收）
    query-string.js            R15.9 已接线，真实上游 9.5.1（仅 USER_SCRIPT，待同候选验收）
    axios.js                   R15.9 已接线，真实上游 Axios 1.20.0（Page opt-in，待验收）
    store.js                   R16.0 已接线，真实 store 2.0.12 按程序持久前缀（待验收）
    cheerio.js                 R16.1 已接线，真实 Cheerio 1.2.0 的 browser slim（待验收）
  adapters/
    axios-transport.js         已连接 Controller 的真实 Axios 与 Broker；逐请求取消/二进制仍不支持
  page-frameworks/
    contract.js / loader.js    并行已完成 Page 可选静态资源及哈希
    react-19.2.0.js            已有，包含 React + ReactDOM createRoot
    react-LICENSE.txt
    vue-3.5.22.js              已有 Vue runtime
    vue-LICENSE.txt
  vendor/
    jquery/3.7.1/              已实现，原样 JS+许可证，Page opt-in
    papaparse/5.7.0/           官方 MIT 原样发布文件，Papa.parse/unparse，Page opt-in
    my-utils/1.0.0/            自有演示库+许可证，保留 ABI 兼容
```

现有 npm 构建输入在根 `node_modules`，不是所有上游源码都必须复制到 packages。正式生成产物在 `dist/{production,development}/libs/**`；固定资源、版本、MIT 文件和 SHA 必须经本轮构建/ZIP 对账。

### 构建预装、启动加载和按需加载是三回事

- **构建期**：WXT 为每个 `src/libs/packages/*` 执行独立的固定入口，生成扩展本地 IIFE；所有正式预装代码随安装 ZIP 分发，用户不需要 npm/CDN，不在浏览器里现场编译。这会增加 ZIP 文件量，但**不等于把所有库合并进 SW 或浏览器启动时内存**。
- **后台启动**：SW 只依赖已审核的后台入口和明确登记的本地 sidecar；Lodash/Day.js 的公共包装器、Cheerio/React/Vue 等 UI 或解析库**不应被编进 SW**。发布构建的真实 Rollup 模块图由 `scripts/bundle-provenance.mjs` 检查。
- **用户运行**：Controller/Page 在启动相应用户程序时才取默认 Lodash、Day.js、my-utils 等固定资源；Page 的 `// @opendesk-lib <id>` 必须显式声明，才读取对应扩展内代码文件并验证 manifest SHA。jQuery、React（内含 ReactDOM）、Vue 和其他可选库**不进入未声明的程序**。一个 Page 程序现在最多六条可选库声明（顺序固定，重复项去重，不可组合 React 和 Vue），不是自动加载全部。
- **静态样式**：Tailwind 目标是本地构建的 CSS，只有特定工具 UI 用到时才挂载，不应生成后台 `tailwind.js` 或网页全局重置样式。

真实体积报告运行 `npm run build:size`，结果位于 `artifacts/package-size-production.json`。其中 `totalPackageBytes` 是 **dist 文件原始字节数之和，不等于压缩 ZIP 大小**（开发包还含 source map），`loadingGroups` 是彼此**重叠、不能相加**的典型资源集合；`runtimeResourcePlan` 明列 SW 启动、Page/Controller 默认资源及每项按需资源的独立字节数、真实加载器允许的上限和剩余空间。React/Vue 独立固定资源当前按其 **256 KiB** 运行时读取限制计，不得错误当成普通 JS 的 512 KiB 上限。报告不是内存峰值或性能基准；若需得到真正的运行开销，应使用实际 Chrome 内存和网络记录。

`npm run libs:list` 当前登记 Lodash、Day.js、my-utils、jQuery、js-cookie、CryptoJS、FileSaver、query-string、Axios、store.js、Cheerio、FingerprintJS、Papa Parse，React/Vue 通过已有独立 `page-frameworks/contract.js` 而非另一个 WXT/npm wrapper 注册。不要重复新增 `packages/react.js`、`packages/react-dom.js`、`packages/vue.js`，造成双份运行时。

## 2. 目前用户代码怎么用

无需用户单独安装 npm。默认可用 `_`、`dayjs`、`OpenDeskLibs.myUtils`；jQuery、React、Vue、js-cookie、CryptoJS、FileSaver 通过受控显式选择按需加载。**其中 CryptoJS 与 FileSaver 仍待同候选正式构建/实际页面操作验收，不得在发布说明中提前标记为验证通过。**

```js
// @opendesk-lib js-cookie
async function main() {
  Cookies.set('opendesk-demo','hello',{path:'/'});
  const result=Cookies.get('opendesk-demo');
  Cookies.remove('opendesk-demo',{path:'/'});
  return result;
}
```

`Cookies` 来自真实上游 `js-cookie@3.0.8`，用于当前页面可访问的 `document.cookie`；不提供 HttpOnly、浏览器扩展 Cookie API、Controller DOM 或越过用户的页面权限。只在目标网页的独立 USER_SCRIPT world 注册 `Cookies`，不会默认写目标网站 MAIN global。

`// @opendesk-lib react` 使用 `OpenDeskPageReact`；`// @opendesk-lib vue` 使用 `OpenDeskPageVue`。

Axios 1.20.0 的 Page 使用方式是显式声明：

```js
// @opendesk-lib axios
async function main() {
  const client = axios.create({baseURL: location.origin});
  const response = await client.get('/api/status');
  return response.data;
}
```

这是网页环境的真实 Axios，受实际同源/CORS/CSP 与网页网络策略约束，不会自动升级成扩展跨站权限。 发布包保留严格的动态反射扫描器；官方 Axios 在浏览器环境没有 Node Buffer，构建只将 v1.20.0 原样包的 Node Buffer 反射降为 false，并将 AxiosHeaders 的 `this.constructor` 动态判断改为准确的 `AxiosHeaders` 实例判断。任何上游源码模式变化均立即阻断 WXT 构建，不放宽 CSP。Controller 仍保留受授权的 `axiosx`；显式 `@opendesk-lib axios` 已通过适配器连接真实 Axios 及受控 Broker；逐请求取消/二进制尚未实现。

store.js 使用真实上游 `store@2.0.12`，只在 Page USER_SCRIPT 显式声明：

```js
// @opendesk-lib store
async function main() {
  const count = store.get('counter', 0);
  store.set('counter', count + 1);
  return store.get('counter');
}
```

同一正式安装程序跨页面的存储作用域按 namespace + programId 保持稳定；临时预览按源码哈希隔离。没有网站 localStorage 就报 `E_STORAGE_UNAVAILABLE`，**不会降级成易失内存**。这些键仍保存在**网站 origin 的 localStorage**，网站可以读取，不能用于密码、令牌或敏感内容；扩展私有存储继续使用 AppStorage。封装的 `clearAll` 只删除当前工具前缀，不调用整个网站的 `localStorage.clear()`。用户脚本自身仍能直接访问网站存储，封装不是权限边界，也不支持 Controller 的同步私有存储。

FingerprintJS 的 npm 版上游默认允许少量使用统计监测。OpenDesk
**始终强制关闭 upstream monitoring**，并且不在声明或加载库文件时执行
指纹采集。用户需要显式 opt-in，再自主调用 `load()` 和 `agent.get()`：

```js
// @opendesk-lib fingerprintjs
async function main() {
  const agent = await FingerprintJS.load();
  const result = await agent.get();
  // 指纹属于敏感浏览器识别数据，由你的程序自行处理。
  return { available: typeof result.visitorId === 'string' };
}
```

`FingerprintJS.load({monitoring:true})`、`debug:true` 均明确拒绝，
不自动上传任何数据、不在网页 MAIN 公开，也不缓存或持久化 visitorId。
这不等于网页隐私沙箱：工具代码自己的网络请求仍受原有用户授权、
目标页 CORS/CSP 和浏览器行为约束。

FingerprintJS `5.3.0` 的固定脚本与 [MIT 许可](vendor/fingerprintjs/5.3.0/LICENSE.txt)原样取自 2026-11-28 送审、随后上线的 GrayDove `2.0.5 / 2.0.5` ZIP。送审记录绑定上传文件的 SHA-256，后续商店记录确认线上版本为 2.0.5。

| 项目 | SHA-256 |
| --- | --- |
| 2.0.5 实际送审 ZIP | `d7f8e40b5006217d825eeb76f06f571de0c4d494564be7cbf2cdaf436ec84174` |
| `libs/packages/fingerprintjs.js`（77,348 字节） | `386b8580574061dfa38ab8076a583e4d9cd9b23574ca33652aa222b623e331b8` |
| `licenses/fingerprintjs-MIT.txt` | `b7eeaf845cbd307fbabdde266a01c632ab9ca30d08355dbfc7acc463b5ea8ee9` |

[catalog.js](catalog.js) 锁定脚本和许可。生产、开发和 serve 通过 WXT 静态资源路径原字节复制到上表路径，内置资源清单记录实际字节。打包读取最终 ZIP 查验这两个条目、资源清单和独立的 page-agent 可读定义后写入回执，商店发布入口再次核对。运行时库版本、目录身份和原有授权入口沿用现有合同。

要从源码复现，使用下面的独立维护入口。它以历史 Git 提交中的 facade、npm 锁及 esbuild `0.28.2` 为输入，检查 FingerprintJS 上游 `v5.3.0`（提交 `dac5ae59409669f09aa09c0b2f44b7615b0520da`）的 npm 归档完整性与 ESM SHA-256，验证 100 个解码值、45 个分组、205 个选择器及顺序，随后生成与送审脚本同字节的文件。

```bash
snapshot="$(mktemp -d)"
output="$(mktemp -d)"
git archive a6e747c66ef19c30442b2a61b9746d87d6aa53e6 \
  package.json package-lock.json src/libs/packages/fingerprintjs.js | tar -xf - -C "$snapshot"
(cd "$snapshot" && npm ci --ignore-scripts --include=dev --no-audit --no-fund)
node docs/release/greydove/reproduce-fingerprintjs.mjs "$snapshot" "$output"
cmp "$output/fingerprintjs.js" src/libs/vendor/fingerprintjs/5.3.0/fingerprintjs.js
cmp "$output/LICENSE.txt" src/libs/vendor/fingerprintjs/5.3.0/LICENSE.txt
```

升级时在独立目录锁定新版标签、归档及 ESM。以维护脚本为依据复核更新后的选择器、公开 API、monitoring/debug 约束及原许可，再把审查过的 IIFE 和 MIT 许可按原字节登记到 `vendor/`。同步更新 `runtime-contract.js` 的版本、`catalog.js` 的脚本与许可身份及本节来源记录。重跑生产、开发构建、`tests/environment/fingerprintjs-r163.test.mjs` 和发布入口的最终 ZIP 验证。

Cheerio slim 只做本地 HTML 文本解析，明确 opt-in：

```js
// @opendesk-lib cheerio
async function main() {
  const $ = cheerio.load('<h1 class="title">OpenDesk</h1>');
  return $('.title').text();
}
```

`cheerio` 不是 DOMPurify；其解析结果不代表已净化，未经审核不得插入特权 DOM。默认不抓取网页、不自动联网、不加载网站 MAIN。

query-string 必须在 Page USER_SCRIPT 显式声明（可与 Axios/React 等组合）：

```js
// @opendesk-lib query-string
async function main() {
  return queryString.parse('tag=one&tag=two');
}
```

返回的重复参数为数组；本阶段尚未向 Controller 暴露 queryString，不能把这段 Page 示例当作双环境验收。

CryptoJS 必须显式声明（只在当前 Page 的 USER_SCRIPT world 中安装）：

```js
// @opendesk-lib crypto-js
async function main() {
  return CryptoJS.SHA256('abc').toString(CryptoJS.enc.Hex);
}
```

### CSV：Papa Parse 5.7.0（按需固定资源）

主流 CSV 解析与生成直接使用官方 `Papa.parse()` 和 `Papa.unparse()`，不维护第二套 CSV 编码器。

```js
// @opendesk-lib papa-parse
async function main() {
  const csv = Papa.unparse([{name:'Book',price:18},{name:'Pen',price:3}],{
    columns:['name','price'],newline:'\r\n',escapeFormulae:true
  });
  return {csv,records:Papa.parse(csv,{header:true,skipEmptyLines:true}).data};
}
```

正式 Page 源码声明 `// @opendesk-lib papa-parse`，由既有 Catalog/manifest/固定 SHA 加载到隔离 USER_SCRIPT，不注入网站 MAIN、不进入 SW；打开网页本身不会加载。官方发布源码固定在 `src/libs/vendor/papaparse/5.7.0/`，实际 Chrome 验收仍需当次回执。文件下载按需组合 `// @opendesk-lib file-saver` 和 `FileSaver.saveAs(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}),'products.csv')`；保存必须在有效的用户手势上下文中进行，返回值不能当落盘回执。已安装 Sidebar Tool 不继承 Page 全局，应在工具本地构建中固定导入 Papa Parse，再使用现有获授权 Host 通道下载。

[单文件 Page 示例](../../examples/programs/single-file/page-papaparse-csv.js) · [用法与迁移说明](../../examples/programs/single-file/page-papaparse-csv.README.md) · [Controller 开发版 ESM 示例](../../examples/programs/single-file/controller-papaparse-esm.js)。

历史 `@vanillaes/csv@4.1.3` 仅保留为真实三模块 ESM 传递依赖/离线锁回归证据；不作为新业务默认推荐，也不强行改写已有已固定程序。

FileSaver 仅在 Page USER_SCRIPT 显式声明时执行，不需要 Chrome downloads 权限：

```js
// @opendesk-lib file-saver
async function main() {
  FileSaver.saveAs(new Blob(['hello'], {type:'text/plain'}), 'hello.txt');
}
```

受浏览器用户激活状态限制，调用返回不能视为文件已保存；拒绝 URL 和路径型文件名。不能把 Page 原生保存误称为扩展 downloads API。

这是真实上游包的受控兼容子集，不是将 WebCrypto 冒充 CryptoJS。上游已停止维护；新加密设计优先 WebCrypto，不默认加载或提供网站 MAIN 特权。当前 Page 已支持**最多六条可选库声明**（同名去重、顺序受控，禁止 React+Vue、与 @require 混用）；这不是任意上游模块的自动依赖闭包，也不能把未经当次 Chrome 验证的组合称为已交付。

```js
async function main() {
  return {
    minutes: dayjs.duration(90,'seconds').asMinutes(),
    tokyo: dayjs.utc('2026-10-11T00:00:00Z').tz('Asia/Tokyo').format('HH:mm')
  };
}
```

上述 Day.js 公开功能已实现并有源码、WXT 产物测试；同版本 Mac Chrome 回执仍需独立验收。`dayjs` 不是 `moment` 的假别名；不预装 Moment。

## 3. 缺失库的真实目标，不得标已完成

| 目标上游库 | 源码拟落点 | 当前缺口 |
| --- | --- | --- |
| **Axios** | packages/axios.js | R15.9 已接入真实上游 Axios 1.20.0 到 Page USER_SCRIPT；Controller 的受控 Broker transport、单请求取消及完整兼容性仍缺，不得标全量完成 |
| CryptoJS | packages/crypto-js.js | R15.8 已接入真实 crypto-js@4.2.0，Page 显式声明、限制 SHA256/HmacSHA256/AES/enc；工程及 Chrome 同候选证据待确认；上游停止维护，默认不注入 |
| query-string | packages/query-string.js | R15.9 接入真实 query-string@9.5.1、三项真实传递依赖和许可，Page USER_SCRIPT 显式 opt-in，支持 parse/stringify/parseUrl/stringifyUrl/extract/pick/exclude；Controller 仍未开放，工程/Chrome 待同候选验收 |
| store.js | packages/store.js | R16.0 已接入真实 store@2.0.12 的 Page 同步适配，仅网站 localStorage、由编译器给程序分配前缀，clearAll 不影响其他程序/网站；Controller 尚缺、同候选验收待检查 |
| Papa Parse | vendor/papaparse/5.7.0/papaparse.min.js | 官方 5.7.0 MIT 原样资源，Page USER_SCRIPT `@opendesk-lib papa-parse` 按需，原生 `Papa.parse/unparse`；真实 Chrome 原生验收待核验 |
| FileSaver | packages/file-saver.js | R15.8 已接入真实 file-saver@2.0.5，仅允许 Blob/File 与显式 Page 声明；下载用户手势及落盘回执仍待 Chrome 验收 |
| Cheerio | packages/cheerio.js | R16.1 真实 Cheerio 1.2.0 browser slim 入口，仅 Page USER_SCRIPT `cheerio.load(html)`，无网络抓取/HTML 清洗功能；同候选工程与 Chrome 验收待核查 |
| FingerprintJS | vendor/fingerprintjs/5.3.0/fingerprintjs.js | 5.3.0 MIT 固定资源；仅显式 Page opt-in；导入时不执行 load/get、任何 load 都强制 monitoring:false、拒绝 debug:true |
| Socket.IO Client | packages/socket-io.js | **不存在**；须用户明确连接、授权/断开/停止/重连生命周期 |
| Tailwind 用户 UI 样式 | styles/ | **不存在**；当前根工程有 Tailwind 构建工具不代表已向用户提供类名预编译 CSS |

用户程序就是消费者，不得因框架内部没有 import 而删库；但也不能绕过许可证、CSP、Browser 世界或供应链门槛将旧版 min.js 直接复制成为默认包。TimeReview、Monaco、ECharts、Docsify 和旧远控/旧指纹上报业务本轮不迁移。PSL、CSS Selector Generator、PrismJS、Marked、QRCode 是后续候选。

`packages` = 真实上游 npm ES/CJS 适配和公开接口；
`adapters` = 仅必要的执行环境协议转换，不新建一套 Broker；
`vendor` = 只有必须原字节发布的文件及可核对许可证；
`page-frameworks` = 当前已有单独固定 Page React/Vue 可选资源（不可再复制）。

## 4. 发布链条与验收

```text
根 package.json + package-lock.json（真实上游固定版本/integrity）
 -> node_modules（构建输入）
 -> src/libs/packages/<库>.js + WXT 审批入口
 -> dist/<mode>/libs/packages/<库>.js
 -> libs/builtin-resources.json + 精确 SHA / ABI / 许可证
 -> 受授权的 Controller / USER_SCRIPT / 独立工具执行世界
 -> 普通用户程序实际调用 + 失败关闭测试
```

```sh
npm run libs:list
npm run libs:check
npm run check
npm run build
npm run build:dev
npm run libs:doctor -- --strict
npm run verify
npm test
npm run pack
npm run pack:dev
node scripts/verify-builtin-upgrade.mjs dist/production [--baseline <上一商店.zip>]
```

- **当前包防篡改 vs 跨版本准入职责边界**：`src/libs/loader.js` 与 `verify-package.mjs` 按当前扩展包的 `libs/builtin-resources.json`（含 `manifest.catalogSha256` 与逐文件 SHA-256）校验运行文件防篡改；`src/libs/identity.js` 的 `assertPageBuiltinIdentity` / `assertControllerBuiltinIdentity` 则作为跨扩展版本运行时兼容性门禁，统一仅按破坏性 `BUILTIN_ABI` 准入并强制保留 64 位 `catalogSha256` / `bundleSha256` 取证字段（零硬编码哈希白名单），彻底消除每次重编译 `page-core.js` / `worker-runtime.js` 或新增不相关可选库导致老用户升级报 `E_BUILTIN_VERSION_UNAVAILABLE` / `E_PAGE_ENVIRONMENT` 的风险。同快照 `page-installed-v1` 与 `page-candidate-v1` 一致性及同会话运行/校验绑定继续使用严格 `assertBuiltinIdentity`。
- **自动化升级门禁（`scripts/verify-builtin-upgrade.mjs`）**：已接入 `npm run check`、`npm run verify`、`npm run pack` 与 `npm run cws:package -- --baseline`。源码阶段锁定 `BUILTIN_ABI` 默认库契约，打包阶段用当前构建出的真实 Page / Worker 运行时复测历史 `2.0.8`、`2.0.9_0` 及上一商店 ZIP 的 Page `reconcile()` 自愈与 Task `assertInstalledTask` 准入，不通过直接阻断出包。

当前固定入口集合由 `scripts/build-contract.mjs` 的 `PACKAGE_ENTRIES`、`FIXED_OUTPUTS` 唯一定义；历史 19/20 个入口的数字已过时，脚本和测试须随真实入口变更同步核对。现行 `BUILD_POLICY`：**生产 SW 1 MiB 硬限、512 KiB 复核线；其他独立固定 JS 512 KiB 硬限、320 KiB 复核线；开发 SW 1.5 MiB**。此数值是仓库工程约束而不是 Chrome 平台强制上限；历史 327680 B 合同已被后续构建策略替代。单独按需库超限时应先精简依赖、确认模块溯源和拆分是否可行，确需提高某一类资源上限必须**同步调整加载器、manifest 校验、固定包验证、测试和文档**，不能仅修改一个 WXT 常量获得 PASS。所有体积调整均不允许扩大 Chrome 权限或放宽 CSP/供应链校验。Node CI/ZIP 结果和同包 Mac Chrome 结果分别记录；Chrome 未核验时为 `NATIVE_UNVERIFIED`。

本轮实际补充与阻断见 [R15.9 工作记录](../../docs/framework/workstreams/public-libraries-r159-status-20261011.md)。原 [R15.7 Mac Codex GOAL](../../docs/framework/prompts/goal-r157-public-libraries-mac-codex-final-20261011.zh-CN.md) 属于尚未完成库迁移的历史实施任务，**不能称为已经可执行的最终验收**。

## R16.7 Controller Axios 独立能力

Controller **不默认加载**真实 Axios。只有单文件源码开头 `// @opendesk-lib axios` 或 Controller 项目 `package.json#opendesk.libraries=["axios"]` 才从同一已审计、固定 SHA 的 `libs/packages/axios.js` 读取资源，在受控 Worker 中运行。没有再发布第二份 Axios 或将其打进 SW；Page 继续使用自身的 CORS Axios 实例，Controller 则通过现有 `axiosx` Broker 严格授权。用户均可零参数 `main()` 直接使用 `axios`，Controller 不暴露到网站 MAIN。

[完整零参数 Controller + Axios Demo](../../examples/programs/controller-axios-zero-arg/README.md)。其原生回执不能用单元测试替代；逐请求 AbortSignal、文件上传流和适配器覆盖明确不支持，禁止绕过 Broker。

## R7.9.4 五机制混合 Import · 实际示例

源码示例： [Page USER_SCRIPT](../../examples/programs/mixed-import-page/README.zh-CN.md) / [Controller Worker](../../examples/programs/mixed-import-controller/README.zh-CN.md)。两个项目的作者 `main.js` 各含 **HTTPS、npm、相对文件三条真实静态 ESM import**；`opendesk.libraries` 则按世界启用 Page `query-string` / Controller `axios`（**不写 import**），`_`/`dayjs` 是世界默认库（**不写 import**）。这是复用此目录既有固定包、Catalog 和初始化器，不在此目录新增库、复制 Catalog 或导入任何网站 MAIN 全局。

项目 HTTP(S) 与 npm 固定字节分别来自上游经 SHA 锁定缓存和锁定 npm tarball；Source 与 Node/Build/Chrome 验收必须分开记录。参考 [新增定向测试](../../tests/environment/mixed-import-projects.test.mjs)和 [R7.9.4 原始状态](../../docs/framework/workstreams/import-runtime-r794-20261014.md)，不可把源码示例的预期输出冒充真实 Chrome 结果。
