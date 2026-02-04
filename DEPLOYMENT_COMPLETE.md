# 🚀 完整部署指南 - 从开发到上线

## 📋 目录
1. [后端部署](#后端部署)
2. [移动端打包](#移动端打包)
3. [发布到应用商店](#发布到应用商店)
4. [持续集成部署](#持续集成部署)

---

## 一、后端部署

### 方案对比

| 方案 | 优点 | 缺点 | 适用场景 |
|------|------|------|----------|
| **Render (推荐)** | 完全免费、自动部署、零配置 | 会休眠 | 个人项目、测试 |
| **Railway** | 简单、$5额度 | 额度有限 | 小型项目 |
| **Vercel** | 全球CDN、速度快 | 主要面向前端 | Serverless API |
| **自建服务器** | 完全控制、性能好 | 需要维护 | 生产环境 |
| **阿里云/腾讯云** | 国内速度快、稳定 | 需付费 | 正式商用 |

### 1️⃣ Render 部署（推荐入门）

#### 优点
- ✅ 完全免费（5GB 数据库）
- ✅ 自动 HTTPS
- ✅ 自动部署（推送代码即可）
- ✅ 零配置

#### 缺点
- ⚠️ 15分钟无访问会休眠
- ⚠️ 首次唤醒需要30-60秒

#### 部署步骤

**第一步：准备代码**
```bash
# 进入项目目录
cd /Users/meinuo/app/vocabulary-app

# 初始化 Git
git init
git add .
git commit -m "Initial commit"

# 推送到 GitHub
git remote add origin https://github.com/你的用户名/vocabulary-app.git
git push -u origin main
```

**第二步：CockroachDB 数据库**
1. 访问 https://cockroachlabs.cloud/
2. 注册并创建免费集群（5GB）
3. 创建数据库：
   ```sql
   CREATE DATABASE vocabulary_app;
   ```
4. 保存连接字符串（后面要用）

**第三步：Render 部署**
1. 访问 https://render.com/
2. 用 GitHub 登录
3. 点击 "New +" → "Web Service"
4. 选择你的仓库
5. 配置：
   - **Name**: `vocabulary-api`
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

6. 添加环境变量：
   ```
   NODE_ENV=production
   PORT=3000
   DB_HOST=你的.cockroachlabs.cloud
   DB_PORT=26257
   DB_NAME=vocabulary_app
   DB_USER=你的用户名
   DB_PASSWORD=你的密码
   JWT_SECRET=随机复杂字符串
   OPENAI_API_KEY=sk-你的key（可选）
   MAX_FILE_SIZE=10485760
   UPLOAD_DIR=./uploads
   ```

7. 点击 "Create Web Service"

**第四步：初始化数据库**
```bash
# 在 Render Shell 中运行
npm run migrate
```

**完成！** 你的 API 地址：`https://你的应用名.onrender.com/api`

#### 防止休眠方案

使用 **UptimeRobot** 定时 ping（免费）：
1. 注册 https://uptimerobot.com/
2. 添加监控：
   - URL: `https://你的应用名.onrender.com/api/health`
   - 间隔: 5分钟
3. 这样服务永远不会休眠！

---

### 2️⃣ 自建服务器部署（推荐生产）

#### 适用场景
- 正式上线的应用
- 需要稳定性
- 用户量较大

#### 服务器选择

**国外**：
- AWS EC2: $3-5/月（t3.micro）
- DigitalOcean: $4/月
- Vultr: $5/月

**国内**：
- 阿里云: ¥60-100/月
- 腾讯云: ¥60-100/月
- 华为云: ¥60-100/月

#### 完整部署流程

**步骤1：购买服务器**
- 系统：Ubuntu 22.04 LTS
- 配置：1核2G（入门够用）

**步骤2：初始化服务器**
```bash
# SSH 连接服务器
ssh root@你的服务器IP

# 更新系统
apt update && apt upgrade -y

# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# 安装 PostgreSQL
apt install -y postgresql postgresql-contrib

# 安装 PM2（进程管理器）
npm install -g pm2

# 安装 Nginx（反向代理）
apt install -y nginx

# 安装 Certbot（SSL证书）
apt install -y certbot python3-certbot-nginx
```

**步骤3：配置数据库**
```bash
# 进入 PostgreSQL
sudo -u postgres psql

# 创建数据库和用户
CREATE DATABASE vocabulary_app;
CREATE USER vocab_user WITH ENCRYPTED PASSWORD '你的密码';
GRANT ALL PRIVILEGES ON DATABASE vocabulary_app TO vocab_user;
\q
```

**步骤4：部署代码**
```bash
# 克隆代码
cd /var/www
git clone https://github.com/你的用户名/vocabulary-app.git
cd vocabulary-app/backend

# 安装依赖
npm install --production

# 配置环境变量
nano .env
```

`.env` 内容：
```env
PORT=3000
NODE_ENV=production
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vocabulary_app
DB_USER=vocab_user
DB_PASSWORD=你的密码
JWT_SECRET=你的随机密钥
OPENAI_API_KEY=sk-你的key
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
```

```bash
# 运行数据库迁移
npm run migrate

# 用 PM2 启动应用
pm2 start src/index.js --name vocabulary-api
pm2 save
pm2 startup
```

**步骤5：配置 Nginx**
```bash
nano /etc/nginx/sites-available/vocabulary-api
```

内容：
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;  # 改成你的域名

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

```bash
# 启用配置
ln -s /etc/nginx/sites-available/vocabulary-api /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

**步骤6：配置 SSL（HTTPS）**
```bash
# 自动获取并配置 SSL 证书
certbot --nginx -d api.yourdomain.com

# 设置自动续期
certbot renew --dry-run
```

**完成！** API 地址：`https://api.yourdomain.com/api`

---

### 3️⃣ Docker 部署（推荐团队）

#### 优点
- 一致的环境
- 易于迁移
- 便于扩展

#### 使用 Docker Compose 一键部署

项目已包含 `docker-compose.yml`：

```bash
# 在服务器上
git clone https://github.com/你的用户名/vocabulary-app.git
cd vocabulary-app

# 配置环境变量
cp backend/.env.example backend/.env
# 编辑 .env 文件

# 启动所有服务（数据库+后端）
docker-compose up -d

# 查看日志
docker-compose logs -f

# 运行数据库迁移
docker-compose exec backend npm run migrate
```

**完成！** API 运行在 `http://服务器IP:3000/api`

---

### 4️⃣ Serverless 部署（推荐无服务器）

#### Vercel（适合 API）

**优点**：
- 全球 CDN
- 自动扩展
- 完全免费

**准备 Vercel 配置**：

创建 `vercel.json`：
```json
{
  "version": 2,
  "builds": [
    {
      "src": "backend/src/index.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "backend/src/index.js"
    }
  ]
}
```

**部署**：
```bash
npm install -g vercel
vercel
```

---

## 二、移动端打包

### Android APK 打包

#### 方法1：开发版 APK（测试用）

```bash
cd mobile

# 1. 安装依赖
npm install

# 2. 生成 APK
cd android
./gradlew assembleRelease

# 3. APK 位置
# android/app/build/outputs/apk/release/app-release.apk
```

#### 方法2：签名版 APK（发布用）

**步骤1：生成签名密钥**
```bash
cd android/app

keytool -genkeypair -v -storetype PKCS12 \
  -keystore vocabulary-app.keystore \
  -alias vocabulary-key \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

# 记住你设置的密码！
```

**步骤2：配置签名**

编辑 `android/gradle.properties`：
```properties
MYAPP_RELEASE_STORE_FILE=vocabulary-app.keystore
MYAPP_RELEASE_KEY_ALIAS=vocabulary-key
MYAPP_RELEASE_STORE_PASSWORD=你的密码
MYAPP_RELEASE_KEY_PASSWORD=你的密码
```

编辑 `android/app/build.gradle`：
```gradle
android {
    ...
    signingConfigs {
        release {
            storeFile file(MYAPP_RELEASE_STORE_FILE)
            storePassword MYAPP_RELEASE_STORE_PASSWORD
            keyAlias MYAPP_RELEASE_KEY_ALIAS
            keyPassword MYAPP_RELEASE_KEY_PASSWORD
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            ...
        }
    }
}
```

**步骤3：打包**
```bash
cd android
./gradlew assembleRelease

# 签名的 APK
# android/app/build/outputs/apk/release/app-release.apk
```

#### 方法3：Android App Bundle（Google Play）

```bash
cd android
./gradlew bundleRelease

# AAB 文件位置
# android/app/build/outputs/bundle/release/app-release.aab
```

---

### iOS IPA 打包

#### 前提条件
- Mac 电脑
- Xcode 安装
- Apple 开发者账号（$99/年）

#### 步骤

**1. 配置证书**
- 访问 https://developer.apple.com/
- 创建 App ID
- 创建证书和配置文件

**2. 在 Xcode 中配置**
```bash
cd mobile/ios
open VocabularyApp.xcworkspace
```

- 选择项目
- Signing & Capabilities
- 选择你的 Team
- 配置 Bundle Identifier

**3. 打包**
- Product → Archive
- 等待打包完成
- Distribute App
- 选择发布方式：
  - App Store（正式发布）
  - Ad Hoc（内测）
  - Development（开发测试）

---

## 三、发布到应用商店

### Google Play Store（Android）

**步骤1：准备材料**
- ✅ 签名的 AAB 文件
- ✅ 应用图标（512x512）
- ✅ 功能截图（至少2张）
- ✅ 应用描述
- ✅ 隐私政策链接

**步骤2：发布流程**
1. 注册 Google Play Console（一次性 $25）
2. 创建应用
3. 填写商店详情
4. 上传 AAB
5. 设置内容分级
6. 设置定价（免费/付费）
7. 提交审核

**审核时间**：通常 1-3 天

---

### Apple App Store（iOS）

**步骤1：准备材料**
- ✅ IPA 文件
- ✅ 应用图标（1024x1024）
- ✅ 各尺寸截图
- ✅ 应用描述
- ✅ 隐私政策

**步骤2：发布流程**
1. 注册 Apple Developer（$99/年）
2. 在 App Store Connect 创建应用
3. 填写应用信息
4. 用 Xcode 上传 IPA
5. 提交审核

**审核时间**：通常 1-7 天（较严格）

---

## 四、持续集成/持续部署（CI/CD）

### GitHub Actions 自动部署

创建 `.github/workflows/deploy.yml`：

```yaml
name: Deploy Backend

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd backend
          npm ci
      
      - name: Run tests
        run: |
          cd backend
          npm test
      
      - name: Deploy to Render
        run: |
          # Render 会自动检测推送并部署
          echo "Deployed!"
```

### 自动化 Android 打包

```yaml
name: Build Android APK

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
      
      - name: Setup Java
        uses: actions/setup-java@v2
        with:
          distribution: 'adopt'
          java-version: '11'
      
      - name: Install dependencies
        run: |
          cd mobile
          npm ci
      
      - name: Build APK
        run: |
          cd mobile/android
          ./gradlew assembleRelease
      
      - name: Upload APK
        uses: actions/upload-artifact@v2
        with:
          name: app-release
          path: mobile/android/app/build/outputs/apk/release/app-release.apk
```

---

## 五、监控和维护

### 日志监控
- **Render**: 内置日志查看
- **自建服务器**: `pm2 logs`
- **错误追踪**: Sentry（免费额度）

### 性能监控
```bash
# 查看 PM2 状态
pm2 status

# 查看资源使用
pm2 monit

# 重启服务
pm2 restart vocabulary-api
```

### 数据库备份
```bash
# PostgreSQL 备份
pg_dump vocabulary_app > backup.sql

# 恢复
psql vocabulary_app < backup.sql

# CockroachDB 自动备份（免费版不支持）
```

---

## 六、成本预估

### 免费方案（个人/测试）
- 数据库: CockroachDB 免费 5GB
- 后端: Render 免费
- 总成本: **$0/月**

### 付费方案（小型商用）
- 服务器: DigitalOcean $4/月
- 数据库: 自建（包含在服务器）
- 域名: $10/年
- 总成本: **约 $5/月**

### 完整方案（正式商用）
- 服务器: AWS/阿里云 ¥100/月
- 数据库: 托管数据库 ¥50/月
- CDN: ¥20/月
- Google Play: $25（一次性）
- Apple Developer: $99/年
- 总成本: **约 ¥170/月 + 初始投入**

---

## 🎯 推荐方案总结

| 阶段 | 推荐方案 | 成本 |
|------|----------|------|
| **开发测试** | Render + CockroachDB | 免费 |
| **个人使用** | Render + CockroachDB | 免费 |
| **小规模运营** | DigitalOcean + PostgreSQL | $5/月 |
| **正式商用** | 阿里云 + RDS | ¥150-200/月 |

---

有任何问题随时问我！🚀
