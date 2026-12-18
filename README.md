# 卤蛋集团工具游戏集合站

卤蛋集团工具游戏集合站，Astro 纯静态，部署在 Cloudflare Pages。

## 本地运行

npm install
npm run dev

## 添加游戏

1. 把 HTML5 游戏包放到 `public/games/<slug>/index.html`
2. 封面放到 `public/covers/<slug>.png`
3. 编辑 `src/data/games.json` 新增一条记录

## 部署

推送到 `main`，Cloudflare Pages 自动构建。构建命令 `npm run build`，输出目录 `dist`。

## License

MIT © 卤蛋集团
