# ORSC 教练访谈工作台 V2.0

ORSC / Co-Active 取向的系统教练访谈工作台 —— 教练档案、预沟通中心、三视图可视化、Markdown 报告导出。

线上版：https://orsc-coach.pplx.app

---

## 本地运行

### 前置要求

- Node.js **v18 或更高**（推荐 v20+ LTS）
- macOS / Linux / Windows 都支持

### 启动步骤

```bash
# 1. 解压源码后进入目录
cd orsc-coach

# 2. 安装依赖（约 1 分钟）
npm install

# 3. 启动开发服务器
npm run dev
```

启动后浏览器访问：**http://localhost:5000**

按 `Ctrl+C` 停止。修改代码会自动热重载。

### 数据存储

SQLite 数据库自动创建在项目根目录的 `data.db`。备份 = 复制这个文件。

### 生产构建

```bash
npm run build      # 产物在 dist/
npm start          # NODE_ENV=production node dist/index.cjs
```

---

## 主要功能

| 模块 | 路径 | 说明 |
|---|---|---|
| 所有访谈 | `/` | 访谈列表、新建访谈 |
| 教练档案 | `/settings` | 姓名、流派 chips、专长、知识地图、风格、盲区 |
| 准备 | `/session/:id/prepare` | 受访者基本信息 + 本次侧重点 |
| 预沟通中心 | `/session/:id/precomm` | 7 字段问卷 + 多轮材料库（5 种类型） |
| 脚本 | `/session/:id/script` | 访谈脚本设计 |
| 访谈 | `/session/:id/interview` | 实时记录访谈 |
| 可视化 | `/session/:id/visualize` | Venn / 流程分叉 / 关系系统 三视图 |
| 整合 | `/session/:id/summary` | 系统观察、洞察、承诺、Markdown 导出 |

---

## 技术栈

- **前端**：React 18 + Vite + Tailwind CSS + shadcn/ui + wouter
- **后端**：Express + better-sqlite3 + Drizzle ORM
- **同端口**：Express 在 5000 端口同时服务前后端，无需启动两个服务

---

## 常见问题

**Q：端口 5000 被占用？**

```bash
lsof -ti:5000 | xargs kill -9
```

或修改 `server/index.ts` 里的端口号。

**Q：`better-sqlite3` 安装失败？**

macOS 需要 Xcode Command Line Tools：

```bash
xcode-select --install
```

**Q：从老版本升级，数据会丢吗？**

不会。启动时会自动给老 `data.db` 加 V2 新字段（coach_profile 表 + sessions 11 个新列）。
