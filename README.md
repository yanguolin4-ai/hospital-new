  # 1. 安装依赖
  npm install

  # 2. 复制环境变量文件，修改为自己的数据库信息
  cp .env.example .env

  # 3. 创建数据库，然后运行迁移和种子数据
  npm run db:migrate
  npm run db:seed

  # 4. 启动
  npm start
