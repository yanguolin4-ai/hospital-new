FROM node:18-alpine

WORKDIR /app

# 安装依赖（包括 sequelize-cli）
COPY package*.json ./
RUN npm install --production && npm install sequelize-cli

# 复制源代码
COPY . .

# 创建上传目录
RUN mkdir -p uploads

# 设置入口脚本权限
RUN chmod +x docker-entrypoint.sh

EXPOSE 3000

CMD ["./docker-entrypoint.sh"]
