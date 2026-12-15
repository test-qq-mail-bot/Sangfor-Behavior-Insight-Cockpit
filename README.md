# cus_insight 行为洞察驾驶舱

依据《自定义应用开发说明文档》（深信服行为感知系统 BA）实现，接口与目录结构对照示例应用 `cus_demo`。
应用 id：`cus_insight`（满足 `cus_` + 4~28 位小写字母约定）。当前版本：`20261215-V6`。

## 一、功能

| 模块 | 接口（app.xxx@cus_insight） | 数据来源 |
| --- | --- | --- |
| 概览 | `app.overview.summary` | flux_duration_action / domain_access / risk_term |
| 流量排行 | `app.rank.top_flux` | flux_duration_action、group_flux_midtable |
| 时长排行 | `app.rank.top_duration` | user_serv_duration |
| 应用时长分布 | `app.rank.duration_slice` | user_serv_duration（按 serv 汇总应用、用户数与流量） |
| 流速趋势（用户/组/通道） | `app.trend.flux_trend` / `app.trend.group_flux_trend` / `app.trend.channel_trend` | user_flux_trend、group_flux_trend、channel_midtable |
| 用户趋势 | `app.trend.user_trend` | user_access_trend |
| 域名访问 | `app.domain.access_rank` + `app.trend.web_access_trend` | domain_access、web_access_trend；含应用类型/具体应用反查 |
| HTTP 分析 | `app.domain.http_type` | http_flux_midtable |
| 上网行为 | `app.behavior.action_rank` + `app.behavior.action_trend` + `app.behavior.action_summary` | action_collect、action_trend、action_summary |
| 论坛热帖 | `app.behavior.bbs_rank` | web_bbs |
| 即时通讯 | `app.behavior.im_rank` | im |
| 终端类型 | `app.terminal.term_rank` + `app.trend.term_trend` | term_type + 按日展开 |
| 共享接入 | `app.terminal.share_rank` | share_access |
| 风险终端 | `app.terminal.risk_rank` + `app.trend.risk_trend` | risk_term（无数据回退 risk_report） |
| 网关杀毒 | `app.terminal.virus_rank` + `app.trend.virus_trend` | virus + 按日展开 |
| 风险报表 | `app.risk.risk_report` | risk_report；含涉及用户明细 |
| 人员画像 | `app.risk.user_profile` / `app.risk.user_detail` | risk_report + action_collect + domain_access + risk_term |
| 用户活跃 | `app.terminal.user_active` | user_active（1day，按天合并） |
| 数据导入 | `app.data.import` / `app.data.upload` / `app.data.tasks` | api.t_load@custom（文档 2.3） |
| 自动导入 | `procedure.import_data@cus_insight` | 扫描 `config/import/*.json`，由 `task.build_mdd` 调度 |
| 视图生成 | `app.data.view` | api.t_view@custom（文档 2.4） |
| SQL 调试 | `app.meta.query` | 只读 SELECT / EXPLAIN / DESC（文档 2.1.4、3.3） |
| 表结构 | `app.meta.schema` / `app.meta.tables` | desc / 文档 2.1.5 |
| 定时任务 | `crond.collect@cus_insight` → `procedure.collect@cus_insight` | 每日汇总前一天数据 |

### V6 能力说明

- `app.rank.top_duration` 默认排除 `serv=/` 的未识别应用记录，避免出现“有时长但零流量”的伪应用行。
- `app.rank.duration_slice` 已改为按具体应用汇总：应用、应用时长、使用用户数、流量。
- 域名访问新增“应用类型”和“具体应用”；风险报表新增“涉及用户”。
- 人员画像、共享接入、用户活跃的用户名可点击进入二级详情；共享接入和用户活跃详情展示该用户全部终端、IP、位置及次数/天数。
- 左侧导航切换时保留滚动位置。
- 行为类别、HTTP 协议、风险类型/内容、终端类型、应用类型/名称等原始英文值统一显示为“原始值（中文）”。
- 共享接入、用户活跃二级详情展示可读终端编码、IP、类型、位置及共享次数/活跃天数。

### V5 能力说明

- 行为类别、邮件类型、通讯工具、外发方式、HTTP 协议、风险类型与风险内容等枚举值，在表格、筛选选项、图表标签及 CSV 导出中统一显示为“原始值（中文）”，筛选与排序仍使用原始值。

### V4 能力说明

- 排行页统一支持按天/周/月切换，以及用户、组、位置、线路、应用、终端、动作、风险等级等条件筛选下钻。
- 上网行为支持 6 个细分维度（行为类别、邮件类型、通讯工具、搜索关键字、外发方式、文件类型），并提供行为趋势图与行为汇总（类别/用户维度）。
- 即时通讯支持按通讯工具、按用户与会话明细查看；论坛热帖展示原帖链接与帖子 ID。
- 终端类型、风险终端、网关杀毒提供按日趋势；风险终端展示风险等级并支持筛选。
- 数据导入支持本地 JSON/JSONL 上传、校验预览与导入；`config/import/` 自动导入目录由 `task.build_mdd` 定时处理，成功移入 `done/`，失败移入 `failed/`。
- 视图生成页展示 `regedit.conf`、DSL 文件清单与自动导入暂存目录状态。
- 所有数据表格统一支持导出 CSV。

接口实现遵循示例应用约定：

- `bin/app/**.php` 用 `ldb_mapreduce_invoke("register", ..., $constructor)` 注册，`main($object, $params)` 内通过
  `ldb_output_arr(array("success" => true, "data" => ...))` 输出；失败设置 `$object->lasterr` 并返回 -1。
- 前端统一 `POST /launch.php?s=<token>`，请求体包含 `app_args.name`、`opr`、`filter.date`、`query_id`、`app_id`。

其他能力：

- 应用 id 反查：`api.core.result.reverse.app`（文档 2.2.1）
- 用户显示名反查：`api.core.result.reverse.user`（文档 2.2.2；省略第三个参数返回 `用户名(显示名)` 展示串）
- SQL 语法遵循文档 2.1.4：`limit` TOPN、`group by`/`having`、`/* COLLECT: */`、`/* ORDER:int64_desc */`、
  `i()`/`b()`/`distinct_count`/`top_detail`/`ts_h` 等 UDF
- 大结果集可改用 `mdd=true` + `api.slice_utils@custom`（`badash_sql()` 已预留 `mdd` 参数；当前接口结果集较小，
  统一使用默认 JSON 输出）

## 二、目录结构

```
cus_insight/
├── version.js
├── config/
│   ├── package.chs.js / package.eng.js
│   └── status.default.chs.js / status.default.eng.js
├── bin/
│   ├── regedit.conf            注册表：task.crond、task.build_mdd
│   ├── lib/
│   │   ├── common.php          参数校验、日期区间、SQL 封装、筛选条件、int64set、JSON 清洗
│   │   ├── endpoint.php        接口注册 helper（对照 cus_demo 写法）
│   │   ├── reverse.php         应用/用户反查封装
│   │   ├── import.php          数据导入公共执行逻辑（api.t_load@custom）
│   │   └── tables.php          中间表元数据与白名单
│   ├── crond/collect.php       定时任务入口（拉起 procedure）
│   ├── procedure/collect.php   定时采集过程
│   ├── procedure/import_data.php 自动导入过程（config/import/*.json）
│   └── app/
│       ├── overview/ rank/ trend/ domain/ behavior/ terminal/ risk/
│       ├── data/import.php     api.t_load@custom
│       ├── data/upload.php     本地 JSON 上传校验与导入
│       ├── data/tasks.php      任务与 DSL 状态
│       ├── data/view.php       api.t_view@custom
│       ├── meta/schema.php     desc
│       ├── meta/query.php      只读 SQL 调试工作台
│       ├── meta/tables.php     表清单
│       └── dsl/import.js       调度自动导入过程的启动 DSL
└── web/ui/
    ├── index.html              前端入口
    ├── build.conf              构建配置（copy）
    ├── css/app.css
    ├── js/chart.js             纯 Canvas 图表（无第三方依赖，支持悬停十字线与数值 Tooltip）
    ├── js/app.js               单页多模块看板（侧边分组导航、实时本地时钟、中文提示）
    └── img/logo.png、app_bg.jpg、preview-1~3.png
```

## 三、安装与打包

1. 将 `cus_insight` 目录压缩为 `cus_insight.zip`（压缩包名即应用 id，包内顶层目录为 `cus_insight/`）。
2. 在行为感知系统“自定义应用”页面上传，或放入 `store/cus_insight` 后重启对应服务。
3. 页面由平台以 `?token=...` 打开，前端自动请求 `/launch.php?s=<token>`；如需自建调试入口，
   可在加载前设置 `window.CUS_LAUNCH_URL` 覆盖请求地址。

## 四、接口参数

前端请求体（平台约定）：

```json
{
  "app_args": { "name": "app.overview.summary@cus_insight", "options": {} },
  "opr": "default",
  "filter": { "date": { "start": "2026-10-14", "end": "2026-10-20" } },
  "limit": 10,
  "query_id": "Query_...",
  "app_id": "cus_insight"
}
```

通用参数：

| 参数 | 说明 | 默认 |
| --- | --- | --- |
| filter.date.start / end | 起止日期，支持 `YYYY-MM-DD` 或 `YYYYMMDD` | 6 天前 / 今天 |
| limit | 排行条数 1~500 | 10 |

通用筛选参数（各接口按字段支持）：`user`（文本模糊）、`group`、`site`、`line`、`app`、`terminal`（整数精确）、
`action`（整数精确）、`is_webapp`（整数精确）、`categories`、`risk_level`、`risk_type`、`virus_type`。

扩展参数：

- `app.rank.top_flux`：`dim=user|group`、`period=1day|1week|1month`
- `app.rank.duration_slice`：`user/site/line/app/terminal` 过滤，按应用汇总
- `app.risk.user_detail`：`user`（精确用户路径），返回风险、行为、域名和风险终端四类明细
- `app.trend.flux_trend`、`app.trend.group_flux_trend`：`period=5min|1hour|4hour`
- `app.trend.channel_trend`：`period=5min`，同时返回通道流量排行
- `app.trend.web_access_trend`、`app.behavior.action_trend`：`period=1hour|4hour`
- `app.behavior.action_rank`：`dim=categories|emailtype|chatype|keyword|sendtype|filetype`、`period=1day|1week|1month`
- `app.behavior.action_summary`：`dim=categories|user`、`period=1day|1week|1month`
- `app.behavior.im_rank`：`dim=chatype|user|session`
- `app.behavior.bbs_rank`：`period=1day|1week|1month`
- `app.domain.http_type`：`group=httptype|filetype`
- `app.terminal.term_rank`、`app.terminal.share_rank`、`app.terminal.risk_rank`、`app.terminal.virus_rank`：
  `period=1day|1week|1month`
- `app.data.import`：`table`、`path`、`date`、`app`
- `app.data.upload`：`table`、`content`（JSON 文本或数组）、`date`、`app`、`preview=true|false`
- `app.data.view`：文档 2.4.2 全部参数（`table`、`view`、`key`、`value`、`filter`、`period` 等）
- `app.meta.query`：`mode=query|explain|desc`、`sql`（仅允许 SELECT/EXPLAIN/DESC）、`table`、`period`
- `app.meta.schema`：`table`、`period`

## 五、自动导入目录

- 目录：`<store>/cus_insight/config/import/`
- 文件名：`<table>.json`（使用服务器当天日期）或 `<table>@YYYYMMDD.json`；`table` 支持点号多级路径。
- 调度：`bin/regedit.conf` 的 `task.build_mdd` 指向 `/app/dsl/import.js`，由 DSL 拉起
  `procedure.import_data@cus_insight`。
- 处理结果：成功移动到 `done/`，失败移动到 `failed/`，单次最多处理 20 个文件。

## 六、文档未明确处的处理

1. 目录结构与接口写法以 `示例应用/开发包/cus_demo.zip` 为准，不采用文档第 6 页图片推断的布局。
2. `bin/app/dsl/import.js` 为自动导入调度 DSL；`bv.js` 需通过页面“视图生成”调用
   `api.t_view@custom` 生成后，再按文档 `1.2.2.3` 加入 `task.build_mdd`（`import` / `bv`）配置。
3. `version.js`、`status.default.*.js` 内容按示例应用格式给出，`status.default` 默认不启用。
4. mdd 中的二进制字段通过 `extractor.base@cus_insight` 的 `get_int64set` 提取后再聚合，
   再在外层用 `i()` 输出；`int64set` 多位置字段提供 `badash_int64set_pos()` 按位置提取。
5. SQL 查询根路径按示例应用方式通过 `api.core.function` 的 `ldb_get_logdata_path()` 计算
   （Linux 为 `log_data/aclog/`，Windows 为 `log_data/dc/devid_00000000/`），不使用空路径。
6. 本轮补齐文档中的查询表、趋势、筛选、导入与 SQL 工具能力；C++ 底层定制项
   （新增自定义 filter/extractor/aggregator、从原始 dat 生成视图的专用 C++ 组件）未新增，
   现有 `extension/php_cus_demo.dll` 仅提供 `get_int64set` 提取能力。

## 七、安全说明

- SQL 查询的表名走 `bin/lib/tables.php` 白名单，避免拼接任意表名；SQL 工作台仅允许只读语句，
  拦截分号多语句与写入/危险关键字。
- 数据导入的表名按文档允许 `:` 分隔的多级路径，并做字符过滤；`path` 仅管理员可见；上传文件限制 8MB。
- 日期、limit、枚举参数均做格式校验与范围限制。
- 视图生成面向管理员：`filter` 需按文档 2.4.2 的语法原样传入平台接口，请勿把该能力暴露给不可信用户。
- 前端所有输出使用 `textContent`，避免 XSS。
