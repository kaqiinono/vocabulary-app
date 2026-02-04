# 🚀 常用部署命令速查表

## 后端部署

### Render 部署
```bash
# 1. 推送到 GitHub
git add .
git commit -m "Update"
git push

# Render 会自动部署
```

### 自建服务器部署
```bash
# SSH 连接
ssh root@你的服务器IP

# 更新代码
cd /var/www/vocabulary-app
git pull

# 重启服务
cd backend
npm install
pm2 restart vocabulary-api

# 查看日志
pm2 logs vocabulary-api
```

### Docker 部署
```bash
# 启动
docker-compose up -d

# 重启
docker-compose restart

# 查看日志
docker-compose logs -f backend

# 停止
docker-compose down
```

---

## 移动端打包

### Android APK
```bash
cd mobile/android

# 开发版 APK
./gradlew assembleDebug

# 发布版 APK
./gradlew assembleRelease

# App Bundle (Google Play)
./gradlew bundleRelease
```

### iOS IPA
```bash
cd mobile/ios

# 打开 Xcode
open VocabularyApp.xcworkspace

# 然后在 Xcode 中：
# Product → Archive → Distribute App
```

---

## 数据库管理

### 本地 PostgreSQL
```bash
# 连接数据库
psql -U postgres -d vocabulary_app

# 备份
pg_dump vocabulary_app > backup_$(date +%Y%m%d).sql

# 恢复
psql vocabulary_app < backup.sql

# 运行迁移
npm run migrate
```

### CockroachDB
```bash
# 通过 Web UI 访问
# https://cockroachlabs.cloud/

# 或使用 SQL Shell
cockroach sql --url "postgresql://..."
```

---

## 环境管理

### 查看环境变量
```bash
# Render
# 在 Dashboard → Environment 中查看

# 本地
cat backend/.env

# 服务器
pm2 env vocabulary-api
```

### 更新环境变量
```bash
# Render
# Dashboard → Environment → 编辑后自动重启

# 服务器
nano /var/www/vocabulary-app/backend/.env
pm2 restart vocabulary-api
```

---

## 监控命令

### PM2 监控
```bash
# 查看所有进程
pm2 list

# 查看详细信息
pm2 show vocabulary-api

# 实时监控
pm2 monit

# 查看日志
pm2 logs vocabulary-api --lines 100
```

### 系统资源
```bash
# 磁盘使用
df -h

# 内存使用
free -h

# 进程监控
htop
```

### Nginx 日志
```bash
# 访问日志
tail -f /var/log/nginx/access.log

# 错误日志
tail -f /var/log/nginx/error.log

# 重启 Nginx
systemctl restart nginx
```

---

## 故障排查

### 服务无法启动
```bash
# 查看 PM2 日志
pm2 logs vocabulary-api

# 查看端口占用
lsof -i :3000

# 杀死进程
kill -9 PID

# 重启
pm2 restart vocabulary-api
```

### 数据库连接失败
```bash
# 测试连接
psql -h localhost -U vocab_user -d vocabulary_app

# 检查 PostgreSQL 状态
systemctl status postgresql

# 重启 PostgreSQL
systemctl restart postgresql
```

### Nginx 配置错误
```bash
# 测试配置
nginx -t

# 重新加载配置
nginx -s reload

# 查看错误日志
tail -f /var/log/nginx/error.log
```

---

## 性能优化

### 启用 Gzip 压缩
```nginx
# 在 nginx 配置中添加
gzip on;
gzip_types text/plain text/css application/json application/javascript;
gzip_min_length 1000;
```

### PM2 集群模式
```bash
# 使用所有 CPU 核心
pm2 start src/index.js -i max --name vocabulary-api
```

### 数据库优化
```sql
-- 添加索引
CREATE INDEX idx_words_bank_id ON words(bank_id);
CREATE INDEX idx_quiz_sessions_user_id ON quiz_sessions(user_id);

-- 查看慢查询
SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;
```

---

## 备份脚本

### 自动备份脚本
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"

# 备份数据库
pg_dump vocabulary_app > $BACKUP_DIR/db_$DATE.sql

# 备份上传文件
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz /var/www/vocabulary-app/backend/uploads

# 删除 7 天前的备份
find $BACKUP_DIR -mtime +7 -delete

echo "Backup completed: $DATE"
```

### 设置定时备份
```bash
# 编辑 crontab
crontab -e

# 每天凌晨 2 点备份
0 2 * * * /path/to/backup.sh
```

---

## 版本发布流程

### 1. 打标签
```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

### 2. 后端部署
```bash
# 推送到主分支
git push origin main

# Render 自动部署
```

### 3. 移动端发布
```bash
# Android
cd mobile/android
./gradlew bundleRelease

# iOS
cd mobile/ios
# 使用 Xcode Archive
```

---

## 快速参考

| 任务 | 命令 |
|------|------|
| 更新代码 | `git pull` |
| 重启后端 | `pm2 restart vocabulary-api` |
| 查看日志 | `pm2 logs` |
| 打包 Android | `./gradlew assembleRelease` |
| 备份数据库 | `pg_dump vocabulary_app > backup.sql` |
| 测试 API | `curl https://你的域名/api/health` |

---

**保存这个文档，随时查阅！** 📌
