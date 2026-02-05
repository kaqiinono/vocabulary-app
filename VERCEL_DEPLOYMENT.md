# 🚀 Vercel 部署指南（无需信用卡）

## ✅ 为什么选择 Vercel？

- ✅ **完全免费，不需要信用卡**
- ✅ GitHub 登录即可
- ✅ 自动部署（推送代码自动更新）
- ✅ 全球 CDN，速度快
- ✅ 自动 HTTPS

## 📝 部署步骤

### 第1步：推送代码到 GitHub

```bash
cd /Users/meinuo/app/vocabulary-app

# 初始化 Git（如果还没做）
git init
git add .
git commit -m "Initial commit"

# 创建 GitHub 仓库后推送
git remote add origin https://github.com/你的用户名/vocabulary-app.git
git push -u origin main
```

### 第2步：注册 Vercel

1. 访问 https://vercel.com/
2. 点击 "Sign Up"
3. 选择 **"Continue with GitHub"**（无需信用卡）
4. 授权 Vercel 访问你的 GitHub

### 第3步：导入项目

1. 在 Vercel Dashboard，点击 **"Add New..."** → **"Project"**
2. 找到你的 `vocabulary-app` 仓库
3. 点击 **"Import"**

### 第4步：配置项目

**Framework Preset**: Other  
**Root Directory**: `./` (留空或选择根目录)  
**Build Command**: `cd backend && npm install`  
**Output Directory**: (留空)  
**Install Command**: `npm install`

### 第5步：添加环境变量

点击 **"Environment Variables"**，添加以下变量：

| Name | Value |
|------|-------|
| `NODE_ENV` | `production` |
| `PORT` | `3000` |
| `DB_HOST` | 你的 Neon 主机名 |
| `DB_PORT` | `5432` |
| `DB_NAME` | `vocabulary_app` |
| `DB_USER` | 你的 Neon 用户名 |
| `DB_PASSWORD` | 你的 Neon 密码 |
| `JWT_SECRET` | 你的随机密钥 |
| `MAX_FILE_SIZE` | `10485760` |
| `UPLOAD_DIR` | `./uploads` |
| `OPENAI_API_KEY` | (可选) |

**示例**（使用你的 Neon 数据库）：
```
DB_HOST=ep-cool-sun-12345.us-east-2.aws.neon.tech
DB_PORT=5432
DB_NAME=vocabulary_app
DB_USER=neondb_owner
DB_PASSWORD=你的密码
JWT_SECRET=MySecretKey123!@#RandomString
```

### 第6步：部署

1. 点击 **"Deploy"**
2. 等待部署完成（约 1-2 分钟）
3. 部署成功后，会得到一个 URL，类似：
   ```
   https://vocabulary-app-你的用户名.vercel.app
   ```

### 第7步：初始化数据库

部署成功后，需要运行数据库迁移。

**方法1：本地运行迁移**（推荐）
```bash
cd backend

# 配置本地 .env 连接到 Neon 数据库
cp .env.example .env
# 编辑 .env，填入 Neon 数据库信息

# 运行迁移
npm run migrate
```

**方法2：使用 Neon SQL Editor**
1. 登录 Neon 控制台
2. 点击 "SQL Editor"
3. 复制 `backend/src/database/migrate.js` 中的所有 SQL 语句
4. 手动执行

### 第8步：测试 API

访问你的 Vercel URL：
```
https://vocabulary-app-xxx.vercel.app/api/health
```

应该返回：
```json
{"status":"OK","timestamp":"..."}
```

### 第9步：配置移动端

编辑 `mobile/src/services/api.js`：

```javascript
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3000/api'
  : 'https://vocabulary-app-你的用户名.vercel.app/api';  // 改成你的 Vercel URL
```

## 🎉 完成！

现在你有了：
- ✅ 免费数据库（Neon 512MB）
- ✅ 免费后端托管（Vercel）
- ✅ 自动部署
- ✅ 全球 CDN
- ✅ 自动 HTTPS

## ⚠️ 注意事项

### Vercel 的限制

1. **Serverless 函数超时**: 10秒（免费版）
   - 解决方案：大部分 API 操作都在 10 秒内完成
   
2. **文件上传**: Vercel 不支持持久化存储
   - 解决方案：Excel 上传后立即处理，不保存文件
   - 或者使用外部存储（如 Cloudinary）

3. **冷启动**: 首次请求可能慢 2-3 秒
   - 解决方案：这是 Serverless 的正常现象

### 文件上传的处理

由于 Vercel 是 Serverless，上传的文件不会持久化。需要修改 Excel 导入逻辑：

**选项1：直接处理不保存**（推荐）
```javascript
// 在 wordBankController.js 中
// 处理完 Excel 后立即删除，不依赖文件系统
```

**选项2：使用云存储**
- Cloudinary（免费 10GB）
- AWS S3
- 阿里云 OSS

## 🔄 更新部署

每次修改代码后：
```bash
git add .
git commit -m "Update"
git push
```

Vercel 会自动检测并重新部署！

## 🆘 常见问题

**Q: API 返回 404？**  
A: 检查 `vercel.json` 配置是否正确

**Q: 数据库连接失败？**  
A: 检查 Vercel 环境变量是否配置正确

**Q: Excel 导入失败？**  
A: Vercel 不支持文件持久化，需要改成直接处理

**Q: 速度慢？**  
A: Serverless 冷启动需要 2-3 秒，这是正常的

## 💡 优化建议

1. **使用 Vercel 自定义域名**（可选）
2. **配置环境变量分组**（开发/生产）
3. **监控 Vercel Analytics**（了解使用情况）

---

**祝部署顺利！** 🎉
