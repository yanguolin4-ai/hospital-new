#!/bin/sh

echo "⏳ 等待数据库就绪..."

# 执行数据库迁移
echo "🔄 执行数据库迁移..."
npx sequelize-cli db:migrate

# 填充种子数据
echo "🌱 填充种子数据..."
npx sequelize-cli db:seed:all

echo "✅ 数据库初始化完成，启动应用..."
exec node server.js
