/**
 * JWT 身份验证中间件
 * 作用：校验请求头中的 Authorization Token，验证用户身份
 * 未携带Token或Token无效时返回401错误
 */
const jwt = require('jsonwebtoken');

// JWT密钥，从环境变量读取
const JWT_SECRET = process.env.JWT_SECRET || 'hospital-api-learning-secret-key-2025';

/**
 * 认证中间件函数
 * 从请求头中提取 Bearer Token 并验证
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 401,
      message: '未授权：请先登录获取Token'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      code: 401,
      message: '未授权：Token无效或已过期，请重新登录'
    });
  }
}

module.exports = { authMiddleware, JWT_SECRET };
