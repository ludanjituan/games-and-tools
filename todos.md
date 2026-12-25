# TODOs

- [ ] 分数真实性校验：当前仅数据库上限与 RLS，尚未做服务端重放/签名防作弊
- [ ] PC/APK 等大文件改放对象存储（R2 / OSS / COS），避免进 Git
- [ ] 大屏模式下 iframe 内部比例适配（当前 100vw × 100vh，可能拉伸或留黑边）
- [ ] `src/pages/games/[slug].astro` 过滤条件为 `category !== 'tools'`，新增其他 category 时需同步调整路由
- [ ] 计算器：科学记数法显示已用 `<sup>` 渲染，可再检查表达式行输入 `10^12` 时的上标渲染边界情况
- [ ] 补充更多游戏/工具时，统一 `games.json` 字段（`category`、`version`、`updated`、`changelog`）

# Verifying

# Solved

- [x] 2026-12-19 · `src/components/GameDetail.astro` 的 `<link rel="icon">` 在 `<meta charset>` 前面，应调换顺序
- [x] 2026-12-19 · `formatNumber` 里 `abs < 1e-12` 会先把极小值显示成 `0`，与科学记数法阈值 `1e-9` 冲突；如需显示 `1×10^-13` 应调整阈值
- [x] 2026-12-19 · 首页目前游戏和工具混在同一个 grid，可按 `category` 分组展示（游戏 / 工具）
- [x] 2026-12-19 · 首页搜索是 URL 参数 + JS 隐藏卡片，刷新后状态可保留但体验一般，可考虑即时过滤 + 高亮
- [x] 2026-12-19 · 大屏模式退出不可靠：焦点在 iframe 内时 Esc 不会冒泡到父页面，需确保“退出大屏”按钮可见可用，或向 iframe 发送消息监听 Esc
- [x] 2026-12-19 · 角度按钮文案统一：初始为“角度：RAD”，切换后目前变成 `DEG` / `RAD`，应保持“角度：DEG” / “角度：RAD”
- [x] 2026-12-19 · 确认 Cloudflare Workers 自动部署令牌是否正常：此前构建设置提示令牌可能被删除或撤销，需 push 一次验证是否自动触发构建
- [x] 2026-12-25 · 账号系统与云端最高分（Supabase 注册/登录 + RLS），本地最高分同步到云端
- [x] 2026-12-25 · 排行榜（`/leaderboard/`）与基础分数校验（数据库上限 + RLS）
