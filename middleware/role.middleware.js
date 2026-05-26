/**
 * 角色权限控制中间件
 * 配合 authMiddleware 使用，authMiddleware 先解析 token 把用户信息挂到 req.user
 */

function roleMiddleware(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        code: 403,
        message: '权限不足：无法识别用户角色'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        code: 403,
        message: `权限不足：需要 ${allowedRoles.join('/')} 角色`
      });
    }

    next();
  };
}

module.exports = { roleMiddleware };
