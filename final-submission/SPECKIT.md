# Agent Networking · 决赛提交 Speckit（单一事实源正本）

> **版本**：v0.5.0（2026-12-08） · **截止**：2026-12-10 24:00 作品提交 / 2026-12-13 14:00–18:00 上海 AI Hacker House 路演
> **规则**：本文件是说明书、路演 PPT、视频脚本与提交表单的唯一口径基准。未核实信息一律标 `[待填]`，下游材料不得脑补。
> **本目录所有路径均相对仓库根目录 `final-submission/`。**

---

## 1. 已核实工程事实（Verified Facts）

| 维度 | 实测 / 代码核实事实 | 核验来源 |
|---|---|---|
| 当前版本与信息架构 | **v0.5.0**：四标签外壳（`Pixel City` / `My Agent` / `Economy` / `Venue Systems`）+ 双独立哈希页（`#/twin` 个人数字孪生、`#/platform` 双语用户平台） | `src/ui/App.tsx`, `src/ui/main.tsx`, `manifest.json` |
| 后端装配范围 | 9 个 SQLite 迁移（`0001`–`0009`）；Node 22 `node:sqlite` + `node:crypto`；运行时重依赖仅 React 19、lucide-react | `src/server/index.ts`, `migrations/`, `package.json` |
| 自动化测试结果 | **`npm test` 17 文件 / 135 用例 100% 通过（0 失败，478ms）** | 2026-12-08 实测执行 |
| 隐私与公平硬边界 | 五类敏感属性（性取向/政治/宗教/健康/财务）禁止推断，命中即 `▓` 脱敏写 `blocked` 审计；医院 `MEDICAL_DIAGNOSIS_ALLOWED = false`；教育标签 `manualOnly`；占星物理隔离于六维主评分；DDL 与单测锁死 VIP 无浪漫匹配加分路径 | `src/server/twin/`, `src/contracts/venue.ts`, `tests/privacy.test.ts`, `tests/economy.test.ts` |
| 商业与支付闭环 | 21 幂等数字资产 + 3 种子商户场馆 + 终身 VIP（免费 4 / VIP 6 功能开关）+ `Waffo X Pancake` 可替换支付端口（默认沙箱 HMAC-SHA256 验签 + 原子履约/退款冲正；三环境变量切正式收银台） | `ENGINEERING.md`, `tests/economy.test.ts` |
| 容错与端云分工 | 核心算法 100% 本地端侧零 Token 运行；v0.3.0 可控归档高延迟自由闲聊模拟栈；`RuntimeEndpointManager` Cookie 跨端口存活探测 8 秒自愈，15 项单测 | `ENGINEERING.md`, `tests/runtime-endpoint.test.ts` |
| E2E 实测指标 | Mode B 聊天导入产 17 属性、4 次 `blocked` 拦截、10 处 `▓` 脱敏（原词 0 残留、重启完好）；经济模块 27 项真实 HTTP 断言全通 | `ENGINEERING.md` 运行时验收记录 |
| 公开代码仓库与真实演进线 | 仓库创建于 `2026-12-03`：初赛 MVP（12-03 `e81e96a`，0.4/0.6 两维打分，14 用例）→ 辅导会反馈（`Meeting_record.md`）+ 实时库 `1,473` 场 Owen Patel 对话漂移诊断（12-04 `b0841c1`：89.5% 重复、仅 7 场严格轮流、同一句咖啡问 683 次、9 段关系刷满 level 4）→ 中期知识图书馆 + 五维 DKG 防刷分（12-05 `c49d506`，91 用例）→ 推翻重构 TASK 1–7 模块化决赛版 `v0.5.0`（12-08，17 文件 / 135 用例） | GitHub commits、`Meeting_record.md`、`issue_analysis/long_conversation_analysis.md` |

---

## 2. 团队待补清单（[待填] 槽位，交稿前必清零）

1. **团队信息**：队名、产品负责人姓名、成员姓名与分工（1 项具体贡献）。
2. **用户访谈证据**：3 位真实目标用户画像/代号与原话摘录（替换说明书第 2 节占位）。
3. **连续运行数据**：真实挂机天数、累计动作数、人工否决次数（填入说明书第 7 节 +4 加分项）。
4. **关键真实截图（3 组）**：
   - 截图 A：`Pixel City` + `My Agent` 四标签主工作台与六维匹配证据卡（说明书第 3 节）
   - 截图 B：`#/twin` 敏感拦截 `blocked` 审计流与验证徽章（第 4 节 证·回执）
   - 截图 C：`Economy` 订单 HMAC 验签事件时间线与总账流水 / Waffo 定价跳转页（第 4 节 & Waffo 选填加分）
5. **决赛提交四件套链接**：
   - 新账号验证通过的 Floatboat 决赛版分享口令
   - 飞书在线说明书链接（“互联网上获得链接的人可查看”，无痕窗口实测）
   - 3 分钟以内露系统时间演示视频链接（免登可看）
   - 12 月 12 日中午前备好同版现场备用录屏

---

## 3. 本目录交付物对齐地图

| 交付物 | 文件 | 合规口径 |
|---|---|---|
| 在线作品说明书（飞书模板一全 7 节 + 迭代说明） | `agent-networking-final-manual.md` | §1 ≤300 字、§2 ≤400 字、§3 ≤500 字；迭代说明 400–800 字，独立计数不占正文 2 页 |
| 3 分钟评审视频分镜与台词 | `agent-networking-video-storyboard.md` | 总长 2:45（165s），全程露系统时间；附源码校验的三类敏感拦截脱敏文本与 12-12 备用录屏复用办法 |
| Demo Day 5 页路演 PPT | `agent-networking-demoday-deck.html` | 单文件零外链离线 HTML；5 页节奏 15s/25s/35s/2m40s/1m05s=5:00；`←→` 翻页、`N/S` 提词计时、`O` 总览、`?` 帮助、`T` 明暗主题、`F` 全屏、支持 PDF 打印 |
