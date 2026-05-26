/**
 * 预约挂号相关接口路由
 * 访客：创建预约、查看自己的预约、取消预约
 * Admin：查看所有预约、管理预约状态、删除预约
 */
const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { body, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const { Appointment, Doctor } = require('../models');

// 所有预约接口都需要登录
router.use(authMiddleware);

/**
 * GET /api/appointments
 * 获取预约列表
 * 访客只能看自己的，admin 看所有
 */
router.get('/', async (req, res) => {
  try {
    const { status, department, date, page = 1, pageSize = 10 } = req.query;
    const where = {};

    // 访客只能看自己的预约
    if (req.user.role === 'visitor') {
      where.user_id = req.user.id;
    }

    if (status) where.status = status;
    if (department) where.department = department;
    if (date) where.appointment_date = date;

    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    const { rows: list, count: total } = await Appointment.findAndCountAll({
      where,
      include: [{
        model: Doctor,
        as: 'doctorInfo',
        attributes: ['title', 'specialty'],
        required: false
      }],
      order: [['appointment_date', 'DESC'], ['created_at', 'DESC']],
      offset,
      limit: parseInt(pageSize)
    });

    res.json({
      code: 200,
      data: {
        list,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / parseInt(pageSize))
      }
    });
  } catch (error) {
    console.error('获取预约列表失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

/**
 * GET /api/appointments/today
 * 获取今日预约
 */
router.get('/today', async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const where = { appointment_date: today };

    if (req.user.role === 'visitor') {
      where.user_id = req.user.id;
    }

    const list = await Appointment.findAll({
      where,
      include: [{
        model: Doctor,
        as: 'doctorInfo',
        attributes: ['title', 'specialty'],
        required: false
      }],
      order: [['time_slot', 'ASC']]
    });

    res.json({
      code: 200,
      data: { list, total: list.length }
    });
  } catch (error) {
    console.error('获取今日预约失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

/**
 * GET /api/appointments/statistics
 * 预约统计（仅 admin）
 */
router.get('/statistics', roleMiddleware(['admin']), async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    // 总预约数
    const total = await Appointment.count();

    // 今日预约
    const todayCount = await Appointment.count({
      where: { appointment_date: today }
    });

    // 各状态统计
    const statusStats = await Appointment.findAll({
      attributes: ['status', [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']],
      group: ['status'],
      raw: true
    });

    const statusDistribution = {};
    statusStats.forEach(s => {
      statusDistribution[s.status] = parseInt(s.count);
    });

    // 各科室预约统计
    const deptStats = await Appointment.findAll({
      attributes: ['department', [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']],
      group: ['department'],
      raw: true
    });

    const deptDistribution = {};
    deptStats.forEach(d => {
      deptDistribution[d.department] = parseInt(d.count);
    });

    res.json({
      code: 200,
      data: {
        total,
        todayCount,
        statusDistribution,
        deptDistribution
      }
    });
  } catch (error) {
    console.error('获取预约统计失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

/**
 * GET /api/appointments/:id
 * 获取单个预约详情
 */
router.get('/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id, {
      include: [{
        model: Doctor,
        as: 'doctorInfo',
        attributes: ['title', 'specialty', 'phone'],
        required: false
      }]
    });

    if (!appointment) {
      return res.status(404).json({ code: 404, message: '预约不存在' });
    }

    // 访客只能看自己的
    if (req.user.role === 'visitor' && appointment.user_id !== req.user.id) {
      return res.status(403).json({ code: 403, message: '权限不足' });
    }

    res.json({ code: 200, data: appointment });
  } catch (error) {
    console.error('获取预约详情失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

/**
 * POST /api/appointments
 * 创建预约（访客和 admin 可操作）
 */
router.post('/', [
  body('visitor_name').notEmpty().withMessage('姓名不能为空'),
  body('visitor_phone').notEmpty().withMessage('手机号不能为空'),
  body('gender').notEmpty().withMessage('性别不能为空'),
  body('age').notEmpty().withMessage('年龄不能为空').isInt({ min: 1, max: 150 }).withMessage('年龄格式不正确'),
  body('department').notEmpty().withMessage('科室不能为空'),
  body('doctor_id').notEmpty().withMessage('请选择医生'),
  body('appointment_date').notEmpty().withMessage('预约日期不能为空'),
  body('time_slot').notEmpty().withMessage('请选择时段')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 400,
        message: '参数校验失败',
        errors: errors.array()
      });
    }

    const {
      visitor_name, visitor_phone, visitor_id_card,
      gender, age, department, doctor_id,
      appointment_date, time_slot, symptom
    } = req.body;

    // 验证医生存在
    const doctor = await Doctor.findByPk(doctor_id);
    if (!doctor) {
      return res.status(400).json({ code: 400, message: '所选医生不存在' });
    }

    // 检查是否预约了同一医生同一日期同一时段
    const exists = await Appointment.findOne({
      where: {
        user_id: req.user.id,
        doctor_id,
        appointment_date,
        time_slot,
        status: { [Op.notIn]: ['已取消'] }
      }
    });
    if (exists) {
      return res.status(400).json({ code: 400, message: '您已预约该医生同一时段，请勿重复预约' });
    }

    // 检查该医生该时段是否已满（限制每个时段最多15个预约）
    const slotCount = await Appointment.count({
      where: {
        doctor_id,
        appointment_date,
        time_slot,
        status: { [Op.notIn]: ['已取消'] }
      }
    });
    if (slotCount >= 15) {
      return res.status(400).json({ code: 400, message: '该医生该时段预约已满，请选择其他时段' });
    }

    const appointment = await Appointment.create({
      visitor_name,
      visitor_phone,
      visitor_id_card: visitor_id_card || null,
      gender,
      age,
      department,
      doctor_id,
      doctor_name: doctor.name,
      appointment_date,
      time_slot,
      symptom: symptom || null,
      user_id: req.user.id,
      status: '待就诊'
    });

    res.json({
      code: 200,
      message: '预约成功',
      data: appointment
    });
  } catch (error) {
    console.error('创建预约失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

/**
 * PUT /api/appointments/:id
 * 更新预约信息（仅限待就诊状态，admin 可改状态）
 */
router.put('/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);

    if (!appointment) {
      return res.status(404).json({ code: 404, message: '预约不存在' });
    }

    // 访客只能改自己的且只能取消
    if (req.user.role === 'visitor') {
      if (appointment.user_id !== req.user.id) {
        return res.status(403).json({ code: 403, message: '权限不足' });
      }
      if (req.body.status && req.body.status !== '已取消') {
        return res.status(403).json({ code: 403, message: '访客只能取消预约' });
      }
      if (appointment.status !== '待就诊') {
        return res.status(400).json({ code: 400, message: '只能取消待就诊状态的预约' });
      }
      await appointment.update({ status: '已取消' });
    } else {
      // admin 可以修改所有字段
      const allowedFields = ['status', 'notes', 'appointment_date', 'time_slot'];
      const updates = {};
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      });
      await appointment.update(updates);
    }

    res.json({
      code: 200,
      message: '更新成功',
      data: appointment
    });
  } catch (error) {
    console.error('更新预约失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

/**
 * DELETE /api/appointments/:id
 * 删除预约（仅 admin）
 */
router.delete('/:id', roleMiddleware(['admin']), async (req, res) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);

    if (!appointment) {
      return res.status(404).json({ code: 404, message: '预约不存在' });
    }

    await appointment.destroy();

    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('删除预约失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

module.exports = router;
