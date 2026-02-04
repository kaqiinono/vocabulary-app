#!/bin/bash

# 快速启动脚本

echo "🎓 儿童单词学习应用 - 快速启动"
echo "================================"
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未安装 Node.js，请先安装：https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"
echo ""

# 启动后端
echo "📦 启动后端服务器..."
cd backend

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📥 安装后端依赖..."
    npm install
fi

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "⚠️  未找到 .env 文件"
    echo "请复制 .env.example 并配置数据库信息："
    echo "  cp .env.example .env"
    echo "  然后编辑 .env 文件"
    exit 1
fi

echo "🚀 启动后端服务器（端口 3000）..."
npm run dev &
BACKEND_PID=$!

echo ""
echo "================================"
echo "✅ 后端已启动！"
echo ""
echo "📡 API 地址: http://localhost:3000"
echo "🔍 健康检查: http://localhost:3000/api/health"
echo ""
echo "按 Ctrl+C 停止服务器"
echo "================================"

# 等待用户中断
wait $BACKEND_PID
