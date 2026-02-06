# InsightForge - 舆情助手 Demo

个人版 Web 舆情智能整理与报告生成网站的 MVP Demo。

## 功能

- **项目管理**：创建、查看、删除游戏项目
- **版本管理**：为项目添加版本，查看版本列表
- **舆情素材**：人工粘贴文本导入，选择平台，模拟 AI 分析（情绪、分类、摘要、风险）
- **素材库**：按版本/平台/情绪/话题筛选，关键词搜索
- **报告生成**：数据图表（情绪、话题、平台分布）、AI 总结、关键案例、导出 PDF

## 技术栈

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- React Router v7
- Recharts（图表）
- 本地存储（localStorage）
- DeepSeek API（舆情分析，可选）

## DeepSeek 分析配置

使用 DeepSeek 进行舆情分析需配置 API Key：

1. 在项目根目录创建 `.env.local`
2. 添加：`VITE_DEEPSEEK_API_KEY=你的API密钥`
3. 重启开发服务器（`npm run dev`）

未配置时使用本地模拟分析。

## 运行

```bash
cd insight-forge
npm install
npm run dev
```

访问 http://localhost:5173

## 构建

```bash
npm run build
npm run preview
```

构建产物在 `dist/` 目录，用 `npm run preview` 可在本地预览生产版本（默认 http://localhost:4173）。

---

## 做成网站 / 部署

Demo 构建后是一套**纯静态文件**（HTML/CSS/JS），可以按下面任一方式上线。

### 方式一：本地或自己的服务器

1. 构建：
   ```bash
   npm run build
   ```
2. 把 **整个 `dist` 目录** 里的文件放到你的 Web 根目录（如 Nginx/Apache 的 `www`、或任意静态托管目录）。
3. 确保服务器对**所有路径**都回退到 `index.html`（SPA 需要），例如 Nginx：
   ```nginx
   location / {
     try_files $uri $uri/ /index.html;
   }
   ```

### 方式二：Vercel（推荐，免费）

1. 把代码推到 GitHub，在 [vercel.com](https://vercel.com) 用 GitHub 登录并「Import」该仓库。
2. 根目录选 `insight-forge`（或你放前端的目录），**Build Command** 填 `npm run build`，**Output Directory** 填 `dist`。
3. 部署后会自动得到 `https://xxx.vercel.app`，可绑定自己的域名。

### 方式三：Netlify

1. 代码在 GitHub 后，到 [netlify.com](https://netlify.com) 用 GitHub 登录，New site → Import 仓库。
2. Build command: `npm run build`，Publish directory: `dist`。
3. 部署完成后会得到 `https://xxx.netlify.app`。

### 方式四：GitHub Pages

1. 在仓库 **Settings → Pages** 里，Source 选 **GitHub Actions**。
2. 本项目已包含 `.github/workflows/deploy.yml`，推送代码到 `main` 分支后会自动构建并发布。
3. 若仓库根目录是父文件夹（例如 `PRD2.0`），需把该 workflow 移到仓库根的 `.github/workflows/`，并在 job 里为 `run: npm ci` / `npm run build` 加上 `working-directory: insight-forge`，以及将 `path: dist` 改为 `path: insight-forge/dist`。
4. 若站点放在子路径（如 `https://xxx.github.io/insight-forge/`），需设置 `vite.config.ts` 的 `base`（见下方「部署到子路径」）。

### 部署到子路径（如 GitHub Pages 的 `/repo-name/`）

若网站不在根路径，例如 `https://xxx.github.io/insight-forge/`，需要指定 base：

在 `vite.config.ts` 中：

```ts
export default defineConfig({
  base: '/insight-forge/',  // 改成你的子路径，末尾要有 /
  plugins: [react(), tailwindcss()],
})
```

然后重新 `npm run build` 再部署。

---

**环境变量**：线上使用 DeepSeek 分析时，在对应平台（Vercel/Netlify 等）的项目设置里添加 `VITE_DEEPSEEK_API_KEY`，不要提交到 Git。
