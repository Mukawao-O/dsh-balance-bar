# DSH 余额项目栏 / DSH Balance Bar

在 DeepSeek Harness（DSH）Web/Desktop 的输入框下方显示**当前模型供应商**的账户余额、本会话累计消费和当前模型计价规则；点击余额药丸打开详情面板。

[简体中文](#简体中文) | [English](#english)

---

## 简体中文

### 功能

- **账户余额**：跟随当前选择的 model provider。
  - `qianwenaiapi`（阿里云 / 千问AI平台）：通过官方 `qianwen` CLI 读取阿里云控制台 [我的权益（Benefit）](https://home.console.aliyun.com/home/dashboard/Benefit) 页面展示的**代金券余额**，并加上**现金余额**。数据来自 `qianwen benefit coupon --all --status active --type voucher --format json` 和 `qianwen billing balance summary --format json`。
  - `deepseek-official`（DeepSeek 官方 API）：通过 `GET https://api.deepseek.com/user/balance` 查询，使用 DSH 凭据服务中的 `DEEPSEEK_API_KEY`。
- **余额详情**：余额来源、登录账号、代金券余额与最近到期时间、现金余额、信控额度、信控退款、当月欠费、历史欠费、平台快照时间、本地刷新时间。
- **本会话累计消费**：按**每次模型调用当时所属的 provider 和 model** 套用对应价目后累加，固定使用 CNY。
  - `qianwenaiapi` 使用千问AI平台价目；`deepseek-official` / `deepseek-account` 使用 DeepSeek 官方价目。
  - 同一会话里切换 provider/model 时，切换前历史调用仍按原价目计价，切换后按新价目计价。
  - 支持千问阶梯计价（按单次请求输入 Token 总数选档）、千问 DeepSeek 模型忙时/闲时价、上下文缓存命中折扣；DeepSeek 官方价目使用工作日忙时规则（北京时间 09:00–12:00、14:00–18:00，不含中国法定节假日）。
  - 未收录价目的调用不计入金额；部分调用未计价时金额后显示 `*`，全部调用未计价时显示“本会话 未计价”。
- **当前模型计价规则**：显示当前模型、当前计价价目、输入/缓存命中/输出价格（CNY / 百万 Token），以及忙时/闲时时段或阶梯档位。
- **用量**：显示本会话缓存命中率、未缓存输入、缓存读取、缓存写入（如有）、输出 Token（来自 DSH 的 `tokenUsage` 投影）。
- **交互**：点击余额药丸打开/关闭面板，打开时强制刷新一次余额；点击外部或按 `Escape` 关闭；页面可见时每 60 秒自动刷新。面板中的「本会话累计消费」使用人民币图标，「当前模型计价规则」使用规则/清单图标。
- **错误状态**：未安装或未登录 CLI、未配置 API Key、余额不可用或查询失败时显示原因；已有上次成功结果时保留旧值并标注“可能过期”。已切到新模型但尚未实际调用时，面板提示计价切换将在下一次调用生效。

### 安装

**中国大陆推荐（Gitee 镜像）**：<https://gitee.com/mukawa-lin/dsh-balance-bar>

GitHub：<https://github.com/Mukawao-O/dsh-balance-bar>（Gitee 仓库是它的镜像；能访问 GitHub 时也可以直接安装 GitHub 仓库）。

1. 打开 DSH 的 **Plugins（插件）** 页面。
2. 点击 **Add plugin（添加插件）**。
3. 填入 Gitee 仓库地址：
   ```text
   https://gitee.com/mukawa-lin/dsh-balance-bar.git
   ```
4. 安装并启用；如果页面仍显示旧的客户端代码，刷新一次 DSH 页面。

> Gitee 地址末尾的 `.git` 不能省略：DSH 把不带 `.git` 的 Gitee 地址当作 tarball 下载会失败。GitHub 地址则可以直接用 `https://github.com/Mukawao-O/dsh-balance-bar`。

如果安装时报 `git ls-remote failed` 或 `'git' 不是内部或外部命令`，说明这台电脑没有安装 Git，而 DSH 的 Git 安装依赖本机的 `git` 命令。这时可以：

- 安装 Git for Windows（安装时勾选把 Git 加入 PATH），完全退出并重启 DSH 后再试上面的 Gitee 地址；
- 或者不安装 Git，直接用 tarball 安装：
  ```text
  https://gitee.com/mukawa-lin/dsh-balance-bar/raw/main/dsh-balance-project-bar-1.0.0.tgz
  ```
  在 **Add plugin** 中填入这个 `.tgz` 地址即可。它下载的是打包好的 1.0.0 版本，不需要 `git`；升级时需要换用新版本地址。

本插件目前**不发布到 npm**，请不要在 DSH 中只填 npm 包名安装。npm 上的 `dsh-balance-bar` 是其他作者的另一个插件，与本项目无关；`dsh-balance-project-bar` 只是 `package.json` 中的包标识，也尚未发布到 npm。

仓库根目录就是 DSH 插件包（`package.json`、`cordis.patch.yml` 和客户端文件都在根目录），不需要构建步骤，也没有额外的 npm 依赖。如果之前装过旧版本（如 `@local/deepseek-balance` 或早期从 GitHub 安装的 `dsh-balance-bar`），请先在 Plugins 页面移除旧版本，再安装新包，避免出现两个余额药丸。

### 添加非官方 API（以阿里云 / 千问AI平台为例）并显示余额

当前插件能识别两种余额来源：`qianwenaiapi`（阿里云千问AI平台）和 `deepseek-official`（DeepSeek 官方 API）。要让余额显示出来，自定义 provider 的 **Provider ID 必须是 `qianwenaiapi`**。

#### 第 1 步：安装并登录千问 CLI

使用与你的 API Key 相同的阿里云账号：

```bash
npm install -g @qianwenai/qianwen-cli
qianwen auth login
qianwen auth status
```

可以用下面的命令单独确认余额数据：

```bash
qianwen billing balance summary --format json
qianwen benefit coupon --all --status active --type voucher --format json
```

如果 CLI 不在 npm 默认全局路径，设置环境变量 `QIANWEN_CLI_PATH`，指向 `qianwen.js` 的完整路径。插件默认会查找常见全局 npm 路径（Windows 如 `%APPDATA%\npm\node_modules\@qianwenai\qianwen-cli\dist\bin\qianwen.js`）。

#### 第 2 步：在 DSH 中添加自定义 provider

1. 打开 DSH 的 **Settings（设置）→ Models（模型）**。
2. 点击添加 provider（自定义 pi-ai provider）。
3. 按下表填写：

| 字段 | 值 |
|---|---|
| Provider ID | `qianwenaiapi`（必须完全一致） |
| Base URL | 例如 `https://maas.qianwenaiapi.com/compatible-mode/v1`，以你的平台实际地址为准 |
| API Key | 你的阿里云 / 千问AI平台 API Key；DSH 会以只写凭据保存，引用名通常为 `QIANWENAIAPI_API_KEY` |
| Models | 你要使用的模型 ID，例如 `deepseek-v4.1-flash-1214`、`deepseek-v4-pro`、`qwen-plus` |

4. 保存 provider 配置。
5. 在输入框的模型选择器中选择这个 provider 下的模型。

#### 第 3 步：让余额显示出来

选择 `qianwenaiapi` 的模型后，插件会通过 DSH 的 `modelSelection` 投影立即切换余额来源并重新查询。输入框下方会出现 `余额 ¥...` 药丸；点击它打开详情面板。

排查顺序：

1. **面板显示“千问AI平台未登录 / 请运行 qianwen auth login”**：重新运行 `qianwen auth login`，确认设备授权成功。
2. **面板显示“未找到 qianwen CLI”**：执行 `npm install -g @qianwenai/qianwen-cli`，或设置 `QIANWEN_CLI_PATH`。
3. **余额显示为 0 或与预期不符**：在面板里核对「登录账号」。CLI 管理登录账号必须与你的 API Key 所属阿里云账号一致；可运行 `qianwen auth status --format json` 查看当前登录账号。
4. **与阿里云控制台「我的权益」页面数字略有差异**：控制台页面自身有缓存，插件读取的是 CLI 返回的实时 `remainAmount`，通常更新时间更接近当前；刷新页面后再对比。
5. **模型消费金额显示“未计价”或金额后带 `*`**：该模型没有收录在 `prices.js` 的价目表中，消费估算不完整；可以更新 `prices.js` 补充该模型价目。

> **重要限制**：插件只对 `qianwenaiapi` 和 `deepseek-official` 查询余额。如果你添加的自定义 provider 使用了别的 Provider ID，余额面板会显示“当前模型供应商不支持余额查询”，消费也可能显示未计价。本插件不是通用余额聚合器；要支持其他供应商，需要在 `index.js` 的 `queryBalance` 中增加对应查询逻辑，并在 `cost.js` 中增加价目来源。

### DeepSeek 官方 API

1. 在 **Settings → Models** 中配置 DeepSeek API，保存 `DEEPSEEK_API_KEY`。
2. 选择 `deepseek-official` 下的模型（例如 `deepseek-flash`、`deepseek-v4-pro`）。
3. 插件会读取 DeepSeek 官方 `/user/balance`，并按 DeepSeek 官方 CNY 价目估算消费。
4. 当前 `deepseek-account` 只支持消费估算，不支持余额查询。
5. 余额查询固定使用 `https://api.deepseek.com` 和默认引用 `DEEPSEEK_API_KEY`；如果给 `llm-deepseek` 配置了自定义 `apiKeyEnv` 或 `baseURL`，余额不会自动跟随。

### 价目与估算说明

- 千问AI平台价目：2026-12-16 查询的 CNY 原价，含部分模型的阶梯价、忙时/闲时价和缓存命中折扣。
- DeepSeek 官方价目：2026-12-15 查询，CNY 原价；忙时为北京时间周一至周五 09:00–12:00、14:00–18:00（不含中国法定节假日），其余时间为闲时。
- 消费金额是**估算值，不是官方账单**；不含限时折扣、Batch 折扣；图片、视频、语音等按张/秒/字符计费的能力不在估算范围内。
- 思考/非思考分别定价时按非思考模式估算；缓存写入按输入价近似；显式缓存创建也按输入价近似。
- 消费估算固定使用 CNY；DeepSeek 官方余额如果返回 USD，余额会按 USD 显示，但消费估算仍为 CNY。
- 官方 DeepSeek 法定节假日表目前覆盖 2026 年；其他年份按周一至周五工作日规则判断。
- 估算覆盖会话日志中带 usage 的模型调用；未写入会话日志的辅助请求可能不计入。

### 数据与隐私

- 余额查询在 DSH Host 侧执行，浏览器不会接触 CLI 凭证或 API Key。
- 千问 CLI 的登录凭证由官方 CLI 自己保存；DeepSeek API Key 由 DSH 凭据服务保存。
- 插件不需要把 API Key 填写到插件里；它只读取当前 provider 和模型选择，以及 DSH 的会话 usage 投影。

### 项目结构

| 文件 | 作用 |
|---|---|
| `index.js` | Host 侧：余额查询路由、`qianwen` CLI 调用、DeepSeek 余额查询、价目查询路由 |
| `cost.js` | 会话消费投影、价目查询和计价规则归一化 |
| `prices.js` | 千问AI平台模型 CNY/百万 Token 价目 |
| `deepseek-official-prices.js` | DeepSeek 官方 API CNY/百万 Token 价目 |
| `client.js` | DSH Web 客户端：余额药丸和详情面板 |
| `locale/zh.json`、`locale/en.json` | 插件管理页的标题和描述 |
| `cordis.patch.yml` | DSH bundle patch |
| `icon.svg` | 插件图标 |

### 环境要求

- DeepSeek Harness `0.3.0-rc.2`（`engines.dsh: ^0.3.0-rc.2`）兼容的 Web/Desktop profile。
- 使用 `qianwenaiapi` 余额时，需要全局安装并登录 `qianwen` CLI。
- 使用 `deepseek-official` 余额时，需要配置 `DEEPSEEK_API_KEY`。

---

<a id="english"></a>
## English

**DSH Balance Bar** shows the current model provider's account balance, the cumulative session cost, and the current model's pricing rules below the composer in DSH Web/Desktop. Click the balance pill to open the details panel.

[简体中文](#简体中文) | [English](#english)

### What it does

- **Account balance** follows the current model provider.
  - `qianwenaiapi` (Alibaba Cloud / Qianwen AI Platform): reads the **voucher balance** shown on the Alibaba Cloud console [Benefits](https://home.console.aliyun.com/home/dashboard/Benefit) page plus **cash balance**, using the official `qianwen` CLI (`qianwen benefit coupon --all --status active --type voucher --format json` and `qianwen billing balance summary --format json`).
  - `deepseek-official`: queries `GET https://api.deepseek.com/user/balance` with `DEEPSEEK_API_KEY` from DSH's credential service.
- **Balance details**: source, signed-in account, voucher balance and nearest expiry, cash balance, credit limit, credit refund, unsettled amounts, platform snapshot time, and local refresh time.
- **Session cumulative cost**: estimated by pricing every model call with the provider and model that served it, summed in CNY.
  - `qianwenaiapi` uses Qianwen AI Platform prices; `deepseek-official` / `deepseek-account` use DeepSeek official prices.
  - In a mixed-provider session, earlier calls keep the prices of the provider that served them; later calls use the new provider.
  - Supports Qianwen input-length tiers, Qianwen busy/off-peak prices, context-cache discounts, and DeepSeek official weekday peak rules (Beijing time 09:00–12:00 and 14:00–18:00, excluding Chinese public holidays).
  - Calls with no recorded price are not priced. A partial estimate is marked with `*`; a fully unpriced session shows “Session unpriced”.
- **Current model pricing rule**: current model, price basis, input/cache-hit/output prices (CNY / 1M tokens), and peak/off-peak windows or tier rows.
- **Token usage**: session cache-hit ratio, uncached input, cache read, cache write (when non-zero), and output tokens, from DSH's `tokenUsage` projection.
- **Interaction**: click the pill to open/close the panel; opening forces a balance refresh. Click outside or press `Escape` to close. While the page is visible, the balance refreshes every 60 seconds. The “Session cumulative cost” heading uses a yuan icon, and the pricing-rule section uses a rule/list icon.
- **Error states**: missing CLI or login, missing API key, unavailable or failed balance queries, and stale snapshots are reported in the panel. A preselected model that has not been used for a call shows a note that the new pricing applies from the next call.

### Install

**Recommended in mainland China (Gitee mirror)**: <https://gitee.com/mukawa-lin/dsh-balance-bar>

GitHub: <https://github.com/Mukawao-O/dsh-balance-bar> (the Gitee repository mirrors it; install directly from GitHub when GitHub is reachable).

1. Open the **Plugins** page in DSH.
2. Click **Add plugin**.
3. Enter the Gitee repository address:
   ```text
   https://gitee.com/mukawa-lin/dsh-balance-bar.git
   ```
4. Install and enable it; refresh the DSH page if the old client code remains.

> The `.git` suffix on the Gitee address is required: DSH treats a Gitee URL without it as a tarball download and the install fails. The GitHub URL `https://github.com/Mukawao-O/dsh-balance-bar` works as-is.

If installation reports `git ls-remote failed` or `'git' is not recognized`, this computer has no Git, and DSH's Git install depends on the local `git` command. You can either:

- Install Git for Windows (select the option to add Git to PATH), fully quit and restart DSH, then retry the Gitee address above; or
- Skip Git and install from the tarball:
  ```text
  https://gitee.com/mukawa-lin/dsh-balance-bar/raw/main/dsh-balance-project-bar-1.0.0.tgz
  ```
  Enter this `.tgz` address in **Add plugin**. It downloads the packaged 1.0.0 version and does not need `git`; use a newer address when upgrading.

This plugin is **not published to npm**. Do not install it by a bare npm package name. The npm package `dsh-balance-bar` is a **different plugin** by another author (fegnze) and is unrelated to this project; `dsh-balance-project-bar` is only the package identifier in `package.json` and is not published to npm either.

The repository root is the DSH plugin package (`package.json`, `cordis.patch.yml`, and the client file are at the root). There is no build step and there are no extra npm dependencies. If an old copy is installed (for example `@local/deepseek-balance` or the earlier GitHub-installed `dsh-balance-bar`), remove it in the Plugins page before installing the new package so you do not end up with two balance pills.

### Add a non-official API (Alibaba Cloud / Qianwen AI Platform) and show the balance

The plugin recognizes two balance sources: `qianwenaiapi` (Alibaba Cloud Qianwen AI Platform) and `deepseek-official` (DeepSeek official API). For balance to appear, the custom provider's **Provider ID must be exactly `qianwenaiapi`**.

#### Step 1: install and sign in to the Qianwen CLI

Use the same Alibaba Cloud account as your API key:

```bash
npm install -g @qianwenai/qianwen-cli
qianwen auth login
qianwen auth status
```

You can also verify the balance data manually:

```bash
qianwen billing balance summary --format json
qianwen benefit coupon --all --status active --type voucher --format json
```

If the CLI is not in the default global npm path, set `QIANWEN_CLI_PATH` to the full path of `qianwen.js`. The plugin also searches common global npm paths (on Windows, for example, `%APPDATA%\npm\node_modules\@qianwenai\qianwen-cli\dist\bin\qianwen.js`).

#### Step 2: add the custom provider in DSH

1. Open **Settings → Models** in DSH.
2. Add a provider (a custom pi-ai provider).
3. Fill in:

| Field | Value |
|---|---|
| Provider ID | `qianwenaiapi` (must match exactly) |
| Base URL | For example `https://maas.qianwenaiapi.com/compatible-mode/v1`; use your platform's actual endpoint |
| API Key | Your Alibaba Cloud / Qianwen AI Platform API key; DSH stores it as a write-only credential, normally referenced as `QIANWENAIAPI_API_KEY` |
| Models | The model IDs you want to use, such as `deepseek-v4.1-flash-1214`, `deepseek-v4-pro`, `qwen-plus` |

4. Save the provider configuration.
5. Select a model from that provider in the composer's model picker.

#### Step 3: make the balance appear

After you select a `qianwenaiapi` model, the plugin reads DSH's `modelSelection` projection, switches the balance source immediately, and refreshes the query. A `Balance ¥...` pill appears below the composer; click it to open the details panel.

Troubleshooting:

1. **“Qianwen AI Platform login required / run `qianwen auth login`”**: run `qianwen auth login` again and finish the device authorization.
2. **“qianwen CLI not found”**: run `npm install -g @qianwenai/qianwen-cli`, or set `QIANWEN_CLI_PATH`.
3. **Balance shows 0 or is unexpected**: check the signed-in account row in the panel. The CLI management login must belong to the same Alibaba Cloud account as your API key. Run `qianwen auth status --format json` to inspect the CLI account.
4. **The number differs slightly from the Alibaba Cloud console Benefits page**: the console page has its own cache; the plugin reads the live `remainAmount` returned by the CLI, which is usually fresher. Refresh the page and compare again.
5. **Cost shows “unpriced” or has `*` after the amount**: the model is not in the `prices.js` price table, so the estimate is incomplete; add the model's prices to `prices.js` and reload the plugin.

> **Important limitation**: the plugin queries balances only for `qianwenaiapi` and `deepseek-official`. If your custom provider uses a different Provider ID, the balance panel reports “Balance query is not supported for the current provider” and cost may be unpriced. This is not a generic balance aggregator. To support another provider, add a query path to `queryBalance` in `index.js` and add the price source in `cost.js`.

### DeepSeek official API

1. Configure the DeepSeek API in **Settings → Models** and save `DEEPSEEK_API_KEY`.
2. Select a model under `deepseek-official` (for example `deepseek-flash` or `deepseek-v4-pro`).
3. The plugin reads DeepSeek's official `/user/balance` endpoint and estimates cost with DeepSeek official CNY prices.
4. `deepseek-account` supports cost estimation only; it does not support balance queries.
5. Balance queries are fixed to `https://api.deepseek.com` and the default `DEEPSEEK_API_KEY` reference. A custom `apiKeyEnv` or `baseURL` on `llm-deepseek` is not followed by the balance panel.

### Pricing and estimate notes

- Qianwen AI Platform prices: CNY list prices checked on 2026-12-16, including per-model tiers, busy/off-peak prices, and cache-hit discounts.
- DeepSeek official prices: checked on 2026-12-15, CNY list prices; peak is Beijing time Monday–Friday 09:00–12:00 and 14:00–18:00 (excluding Chinese public holidays), and other times are off-peak.
- Session cost is an **estimate, not an official bill**. It excludes limited-time discounts and Batch discounts. Image, video, and audio per-item/per-second/per-character billing is not covered.
- When thinking and non-thinking modes have separate prices, the estimate uses non-thinking prices. Cache writes are approximated at the input price.
- Cost estimates always use CNY. If a DeepSeek official balance is returned in USD, the balance is shown in USD while the cost estimate remains in CNY.
- The DeepSeek official holiday table currently covers 2026; other years use the Monday–Friday weekday rule.
- Estimates cover model calls with usage in the session log; auxiliary requests that are not written to the session log may not be counted.

### Data and privacy

- Balance queries run on the DSH Host side; the browser never receives CLI credentials or API keys.
- The Qianwen CLI stores its own login credentials. The DeepSeek API key is stored by DSH's credential service.
- You do not enter an API key into the plugin. It reads the current provider/model selection and DSH's session usage projection.

### Project layout

| File | Purpose |
|---|---|
| `index.js` | Host side: balance routes, `qianwen` CLI calls, DeepSeek balance query, pricing route |
| `cost.js` | Session cost projection, price lookup, and normalized pricing rules |
| `prices.js` | Qianwen AI Platform model prices in CNY per 1M tokens |
| `deepseek-official-prices.js` | DeepSeek official API prices in CNY per 1M tokens |
| `client.js` | DSH Web client: balance pill and details panel |
| `locale/zh.json`, `locale/en.json` | Plugin manager title and description |
| `cordis.patch.yml` | DSH bundle patch |
| `icon.svg` | Plugin icon |

### Requirements

- A Web/Desktop profile compatible with DeepSeek Harness `0.3.0-rc.2` (`engines.dsh: ^0.3.0-rc.2`).
- The global `qianwen` CLI must be installed and signed in to use `qianwenaiapi` balance.
- `DEEPSEEK_API_KEY` must be configured to use `deepseek-official` balance.
