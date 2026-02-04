# 🚀 部署检查清单

## ✅ 部署前准备

- [ ] 已注册 CockroachDB 账号
- [ ] 已注册 Render 账号  
- [ ] 已注册 GitHub 账号
- [ ] 已创建 GitHub 仓库

## 📝 第一步：CockroachDB 数据库

1. [ ] 访问 https://cockroachlabs.cloud/
2. [ ] 创建 Serverless 集群（选择 Free 方案）
3. [ ] 保存连接字符串
4. [ ] 在 SQL Shell 中创建数据库：
   ```sql
   CREATE DATABASE vocabulary_app;
   ```

## 📤 第二步：推送代码到 GitHub

```bash
cd /Users/meinuo/app/vocabulary-app
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/你的用户名/vocabulary-app.git
git push -u origin main
```

## 🌐 第三步：Render 部署

1. [ ] 访问 https://render.com/
2. [ ] 用 GitHub 登录
3. [ ] 点击 "New +" → "Web Service"
4. [ ] 选择你的 `vocabulary-app` 仓库
5. [ ] 填写配置：
   - Name: `vocabulary-api`
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`

6. [ ] 添加环境变量（从 CockroachDB 复制）：
   ```
   DB_HOST=你的主机名.cockroachlabs.cloud
   DB_PORT=26257
   DB_NAME=vocabulary_app
   DB_USER=你的用户名
   DB_PASSWORD=你的密码
   JWT_SECRET=随机生成一个复杂字符串
   ```

7. [ ] 点击 "Create Web Service"

## 🔧 第四步：初始化数据库

1. [ ] 等待部署完成
2. [ ] 在 Render 控制台点击 "Shell"
3. [ ] 运行：`npm run migrate`

## 📱 第五步：配置移动端

编辑 `mobile/src/services/api.js`，把 API 地址改成 Render 给你的 URL：
```javascript
const API_BASE_URL = 'https://你的应用名.onrender.com/api';
```

## ✅ 测试

访问：https://你的应用名.onrender.com/api/health

应该看到：`{"status":"OK",...}`

## 🎉 完成！

你现在拥有：
- ✅ 5GB 免费数据库
- ✅ 免费 API 托管
- ✅ 自动 HTTPS
- ✅ 自动部署

---

**需要帮助？** 查看 DEPLOYMENT.md 获取详细说明
