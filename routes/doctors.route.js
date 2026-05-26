/**
 * 医生数据相关接口路由
 * 包含：获取医生列表、查询单个医生
 */
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const { Doctor } = require('../models');

// 所有医生接口都需要JWT认证
router.use(authMiddleware);

/**
 * GET /api/doctors
 * 获取医生列表，支持按科室筛选
 * 查询参数：department(科室名称)
 */
router.get('/', async (req, res) => {
  try {
    const { department, status } = req.query;
    const where = {};

    if (department) {
      where.department = department;
    }

    if (status) {
      where.status = status;
    }

    const list = await Doctor.findAll({
      where,
      order: [['id', 'ASC']]
    });

    res.json({
      code: 200,
      data: {
        list,
        total: list.length
      }
    });
  } catch (error) {
    console.error('获取医生列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * GET /api/doctors/:id
 * 根据ID查询单个医生详情
 */
router.get('/:id', async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        code: 404,
        message: '医生不存在'
      });
    }

    res.json({
      code: 200,
      data: doctor
    });
  } catch (error) {
    console.error('获取医生详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

module.exports = router;
