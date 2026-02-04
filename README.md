# 儿童单词学习应用

一个跨平台的移动应用，帮助儿童进行单词背诵和记忆练习。

## 🎯 功能特性

### 核心功能
- ✅ **题库管理**
  - 创建、编辑、删除题库
  - 手动添加单词
  - Excel 批量导入（支持 .xlsx/.xls）
  - 单词包含：单词、释义、Unit、Lesson

- ✅ **智能题目生成**
  - **选择题**：
    - 根据释义选单词
    - 根据单词选释义
    - 智能干扰项选择（优先同 Unit/Lesson）
  - **填空题**：
    - AI 自动生成适合儿童的句子
    - 本地模板库降级方案
    - 每个单词生成独特句子

- ✅ **学习进度跟踪**
  - 记录答题历史
  - 计算熟练度等级（0-5）
  - 统计正确率
  - 错题分析

- ✅ **离线支持**
  - 本地 SQLite 数据库
  - 离线练习功能
  - 自动云端同步

## 📱 技术栈

### 后端
- **框架**: Node.js + Express
- **数据库**: PostgreSQL
- **缓存**: Redis（可选）
- **AI 服务**: OpenAI GPT-3.5 Turbo
- **文件处理**: Multer + XLSX

### 移动端
- **框架**: React Native
- **导航**: React Navigation
- **本地存储**: SQLite (react-native-sqlite-storage)
- **状态管理**: React Hooks
- **HTTP 客户端**: Axios

## 🚀 快速开始

### 前置要求

#### 后端
- Node.js >= 16.x
- PostgreSQL >= 13.x
- npm 或 yarn

#### 移动端
- Node.js >= 16.x
- React Native CLI
- Android Studio (Android 开发)
- Xcode (iOS 开发，仅 macOS)

### 后端安装

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填写数据库配置和 API keys

# 创建数据库
createdb vocabulary_app

# 运行数据库迁移
npm run migrate

# 启动开发服务器
npm run dev
```

服务器将在 `http://localhost:3000` 启动

### 移动端安装

```bash
# 进入移动端目录
cd mobile

# 安装依赖
npm install

# iOS 依赖（仅 macOS）
cd ios && pod install && cd ..

# 启动 Metro bundler
npm start

# 运行 Android
npm run android

# 运行 iOS（仅 macOS）
npm run ios
```

## 📋 环境变量配置

### 后端 `.env`

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vocabulary_app
DB_USER=postgres
DB_PASSWORD=your_password

# JWT 密钥
JWT_SECRET=your_jwt_secret_key_change_this_in_production

# OpenAI API（用于生成填空题句子）
OPENAI_API_KEY=sk-your-openai-api-key

# 文件上传配置
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_DIR=./uploads

# Redis（可选）
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 移动端配置

编辑 `mobile/src/services/api.js`：

```javascript
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3000/api'  // 开发环境
  : 'https://your-api.com/api';   // 生产环境
```

## 📊 数据库结构

### 核心表
- `users` - 用户表
- `word_banks` - 题库表
- `words` - 单词表
- `quiz_sessions` - 练习会话表
- `quiz_questions` - 题目记录表
- `learning_progress` - 学习进度表

## 🔌 API 接口

### 认证
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/profile` - 获取用户信息

### 题库管理
- `POST /api/word-banks` - 创建题库
- `GET /api/word-banks` - 获取题库列表
- `GET /api/word-banks/:id` - 获取题库详情
- `DELETE /api/word-banks/:id` - 删除题库

### 单词管理
- `POST /api/word-banks/:id/words` - 添加单词
- `POST /api/word-banks/:id/import` - Excel 导入
- `PUT /api/words/:id` - 更新单词
- `DELETE /api/words/:id` - 删除单词

### 练习
- `POST /api/quiz/generate` - 生成题目
- `POST /api/quiz/answer` - 提交答案
- `POST /api/quiz/sessions/:id/complete` - 完成练习
- `GET /api/quiz/history` - 获取历史记录

## 📝 Excel 导入格式

Excel 文件必须包含以下列（中文列名）：

| 单词 | 释义 | unit | lesson |
|------|------|------|--------|
| apple | 苹果 | Unit1 | Lesson1 |
| banana | 香蕉 | Unit1 | Lesson1 |
| cat | 猫 | Unit1 | Lesson2 |

**注意事项**：
- 列名必须准确（单词、释义、unit、lesson）
- 单词和释义为必填项
- unit 和 lesson 可选，用于分组
- 支持 .xlsx 和 .xls 格式

## 🎮 使用流程

### 1. 创建题库
- 登录应用
- 点击"+"创建新题库
- 输入题库名称和描述

### 2. 添加单词
**方式一：手动添加**
- 进入题库详情
- 点击"添加单词"
- 输入单词信息

**方式二：Excel 导入**
- 进入题库详情
- 点击"导入 Excel"
- 选择符合格式的 Excel 文件
- 查看导入结果

### 3. 开始练习
- 选择题库
- 选择要练习的单词
- 选择题目类型（选择题/填空题）
- 开始答题

### 4. 查看进度
- 查看答题历史
- 查看单词熟练度
- 分析错题

## 🔧 高级配置

### 填空题生成策略

应用支持两种填空题生成方式：

**1. AI 生成（推荐）**
```javascript
// 需要配置 OPENAI_API_KEY
// 优点：句子质量高、多样性好
// 缺点：需要网络、有 API 调用成本
```

**2. 本地模板库（降级方案）**
```javascript
// 无需 API key
// 优点：完全离线、无成本
// 缺点：句子模式相对固定
```

应用会自动在两种方式间切换：
- 有网络 + 配置了 API key → 使用 AI 生成
- 离线或 API 失败 → 降级到模板库

### 性能优化

**后端优化**：
- 使用 Redis 缓存热点数据
- 数据库查询添加索引
- 批量生成题目并缓存

**移动端优化**：
- 本地缓存题库和题目
- 离线优先策略
- 增量同步减少数据传输

## 🐛 常见问题

### 后端无法启动
- 检查 PostgreSQL 是否运行
- 确认 `.env` 配置正确
- 运行 `npm run migrate` 创建表

### Excel 导入失败
- 检查列名是否准确（单词、释义、unit、lesson）
- 确认文件格式为 .xlsx 或 .xls
- 查看错误提示中的具体行号

### 填空题无法生成
- 检查 `OPENAI_API_KEY` 是否配置
- 查看 API 余额是否充足
- 降级使用本地模板库

### 移动端连接失败
- 确认后端服务正常运行
- Android 模拟器使用 `http://10.0.2.2:3000`
- iOS 模拟器使用 `http://localhost:3000`
- 真机需要使用局域网 IP

## 📦 生产部署

### 后端部署

**使用 PM2**:
```bash
npm install -g pm2
pm2 start src/index.js --name vocabulary-api
pm2 save
pm2 startup
```

**使用 Docker**:
```bash
docker build -t vocabulary-api .
docker run -p 3000:3000 --env-file .env vocabulary-api
```

### 移动端发布

**Android APK**:
```bash
cd android
./gradlew assembleRelease
# APK 位置: android/app/build/outputs/apk/release/app-release.apk
```

**iOS App Store**:
```bash
# 使用 Xcode 打开 ios/VocabularyApp.xcworkspace
# Product -> Archive -> Distribute App
```

## 🔒 安全建议

- ✅ 使用强 JWT 密钥
- ✅ HTTPS 加密传输
- ✅ 密码 bcrypt 加密存储
- ✅ API 请求限流
- ✅ 输入数据验证
- ✅ SQL 注入防护（使用参数化查询）

## 🛣️ 开发路线图

### v1.0 - MVP ✅
- [x] 用户认证
- [x] 题库管理
- [x] Excel 导入
- [x] 选择题生成
- [x] 填空题生成
- [x] 基础进度跟踪

### v1.1 - 计划中
- [ ] 间隔重复算法 (Spaced Repetition)
- [ ] 学习报告与图表
- [ ] 错题本功能
- [ ] 单词发音功能

### v2.0 - 未来
- [ ] 语音识别练习
- [ ] 游戏化学习模式
- [ ] 家长监控面板
- [ ] 多语言支持

## 📄 许可证

MIT License

## 👥 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 支持

如有问题，请提交 Issue 或联系开发团队。

---

**祝孩子们学习愉快！🎓✨**
