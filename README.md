# 卤蛋集团工具游戏集合站

卤蛋集团制作的游戏与工具集合站，基于 Astro 构建为静态站点，通过 Cloudflare Workers 托管。

## 本地运行

```bash
npm install
npm run dev
```

## 添加游戏

1. 将 HTML5 游戏包放到 `public/games/<slug>/index.html`
2. 封面放到 `public/covers/<slug>.svg` 或 `.png`
3. 编辑 `src/data/games.json`，新增游戏条目，并按需补充 `version`、`updated` 和 `changelog`

## 部署

推送到 `master` 分支后，Cloudflare Workers 会自动执行构建并部署。构建命令为 `npm run build`，静态资源目录为 `dist`，配置见 `wrangler.jsonc`。

## License

MIT © 2026 卤蛋集团
