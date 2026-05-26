/**
 * 医院数据资料登录查询系统 - 后端服务入口
 * 使用 Express 框架搭建轻量级 RESTful API 服务
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { sequelize } = require('./models');

// 创建Express应用实例
const app = express();
const PORT = process.env.PORT || 3000;

// ============ 中间件配置 ============

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(morgan('dev'));

// 托管前端静态资源文件
app.use(express.static(path.join(__dirname, 'public')));

// 首页路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});

// 托管上传的病历文件
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ============ 路由挂载 ============

app.use('/api/auth', require('./routes/auth.route'));
app.use('/api/patients', require('./routes/records.route'));
app.use('/api/patients', require('./routes/patients.route'));
app.use('/api/doctors', require('./routes/doctors.route'));
app.use('/api/stats', require('./routes/stats.route'));
app.use('/api/appointments', require('./routes/appointments.route'));

// ============ 全局错误处理 ============

app.use((req, res) => {
  res.status(404).json({
    code: 404,
    message: '接口不存在'
  });
});

app.use((err, req, res, next) => {
  console.error('服务器错误：', err);
  res.status(500).json({
    code: 500,
    message: '服务器内部错误'
  });
});

// ============ 启动服务 ============

async function startServer() {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');

    // 同步数据库模型（开发环境）
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: true });
      console.log('✅ 数据库模型同步完成');
    }

    if (require.main === module) {
      app.listen(PORT, () => {
        console.log(`\n🏥 医院数据资料登录查询系统`);
        console.log(`✅ 服务已启动: http://localhost:${PORT}`);
        console.log(`📋 登录页面: http://localhost:${PORT}/login.html`);
        console.log(`📋 主页面: http://localhost:${PORT}/index.html`);
        console.log(`\n测试账号: admin / 123456\n`);
      });
    }
  } catch (error) {
    console.error('❌ 数据库连接失败:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
