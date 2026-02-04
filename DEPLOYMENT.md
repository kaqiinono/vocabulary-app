# 部署指南 - CockroachDB + Render

## 📋 准备工作

### 1. 注册账号（全部免费）
- [CockroachDB](https://cockroachlabs.cloud/) - 数据库
- [Render](https://render.com/) - 后端托管
- [GitHub](https://github.com/) - 代码托管

## 🗄️ 第一步：创建 CockroachDB 数据库

### 1.1 注册并创建集群
1. 访问 https://cockroachlabs.cloud/
2. 点击 "Sign Up" 注册（可以用 GitHub 登录）
3. 创建新集群：
   - 选择 **"Serverless"**
   - 选择 **"Free"** 方案（5GB 存储）
   - 地区选择离你近的（如 AWS Tokyo）
   - 点击 "Create cluster"

### 1.2 获取连接信息
创建完成后，会显示连接字符串，类似这样：
```
postgresql://username:password@free-tier.gcp-us-central1.cockroachlabs.cloud:26257/defaultdb?sslmode=verify-full
```

**重要**：保存这个连接字符串！后面需要用到。

### 1.3 创建数据库
1. 在 CockroachDB 控制台，点击 "SQL Shell"
2. 运行以下命令创建数据库：
```sql
CREATE DATABASE vocabulary_app;
```

## 🚀 第二步：部署到 Render

### 2.1 准备代码
1. 在 GitHub 创建新仓库
2. 将项目代码推送到 GitHub：
```bash
cd /Users/meinuo/app/vocabulary-app
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/你的用户名/vocabulary-app.git
git push -u origin main
```

### 2.2 在 Render 创建 Web Service
1. 访问 https://render.com/
2. 点击 "Sign Up" 注册（建议用 GitHub 登录）
3. 点击 "New +" → "Web Service"
4. 连接你的 GitHub 仓库
5. 选择 `vocabulary-app` 仓库

### 2.3 配置 Web Service
填写以下信息：

**Basic Info:**
- **Name**: `vocabulary-api`
- **Region**: 选择离你近的区域
- **Branch**: `main`
- **Root Directory**: `backend`
- **Runtime**: `Node`

**Build & Deploy:**
- **Build Command**: `npm install`
- **Start Command**: `npm start`

**Environment Variables** (点击 "Add Environment Variable")：
```
PORT = 3000
NODE_ENV = production

# 数据库连接（使用 CockroachDB 的连接字符串）
DB_HOST = free-tier.gcp-us-central1.cockroachlabs.cloud
DB_PORT = 26257
DB_NAME = vocabulary_app
DB_USER = 你的用户名
DB_PASSWORD = 你的密码

# JWT 密钥（随机生成一个）
JWT_SECRET = 你的随机密钥_请改成复杂的字符串

# OpenAI API（可选，用于生成填空题）
OPENAI_API_KEY = sk-你的key（没有可以先不填）

# 其他配置
MAX_FILE_SIZE = 10485760
UPLOAD_DIR = ./uploads
```

**Plan:**
- 选择 **"Free"** 方案

6. 点击 "Create Web Service"

### 2.4 初始化数据库
部署成功后，需要运行数据库迁移：

1. 在 Render 控制台，找到你的服务
2. 点击 "Shell" 标签
3. 运行迁移命令：
```bash
npm run migrate
```

## ✅ 第三步：测试 API

部署完成后，Render 会给你一个 URL，类似：
```
https://vocabulary-api.onrender.com
```

### 测试健康检查
```bash
curl https://vocabulary-api.onrender.com/api/health
```

应该返回：
```json
{"status":"OK","timestamp":"2024-02-04..."}
```

### 测试注册
```bash
curl -X POST https://vocabulary-api.onrender.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123","email":"test@example.com"}'
```

## 📱 第四步：配置移动端

编辑 `mobile/src/services/api.js`：

```javascript
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3000/api'  // 开发环境
  : 'https://vocabulary-api.onrender.com/api';  // 生产环境，改成你的 Render URL
```

## ⚡ 重要提示

### 免费服务限制
1. **Render 免费服务会休眠**
   - 15分钟无请求会自动休眠
   - 首次唤醒需要 30-60 秒
   - 解决方案：可以用 UptimeRobot 定时 ping（免费）

2. **CockroachDB 限制**
   - 免费 5GB 存储
   - 每月 50M RU（请求单位）
   - 对你的应用来说完全够用

### 数据库连接
由于 CockroachDB 要求 SSL 连接，需要修改连接配置。

编辑 `backend/src/database/db.js`，改为：

```javascript
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false  // CockroachDB 需要 SSL
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

## 🎉 完成！

现在你有了：
- ✅ 5GB 免费数据库（CockroachDB）
- ✅ 免费后端托管（Render）
- ✅ 自动部署（推送代码自动更新）
- ✅ HTTPS 加密（Render 自动提供）

## 📊 监控和管理

### CockroachDB 控制台
- 查看数据库使用情况
- 运行 SQL 查询
- 监控性能

### Render 控制台
- 查看日志
- 重启服务
- 查看资源使用

## 🔧 常见问题

**Q: 首次访问很慢？**
A: Render 免费服务会休眠，首次唤醒需要 30-60 秒

**Q: 如何查看日志？**
A: 在 Render 控制台的 "Logs" 标签

**Q: 数据库连接失败？**
A: 检查环境变量是否正确，特别是 SSL 配置

**Q: 如何更新代码？**
A: 直接 push 到 GitHub，Render 会自动重新部署

## 💡 下一步优化

1. 使用 UptimeRobot 防止服务休眠
2. 配置自定义域名
3. 添加 Redis 缓存（Render 也有免费 Redis）
