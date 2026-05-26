/**
 * 患者数据相关接口路由
 * 包含：获取患者列表、查询单个患者、搜索患者
 */
const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const { Patient } = require('../models');

// 所有患者接口都需要JWT认证
router.use(authMiddleware);

/**
 * GET /api/patients
 * 获取患者列表，支持分页
 * 查询参数：page(页码，默认1)、pageSize(每页条数，默认10)
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const offset = (page - 1) * pageSize;

    const { rows: list, count: total } = await Patient.findAndCountAll({
      offset,
      limit: pageSize,
      order: [['created_at', 'DESC']]
    });

    res.json({
      code: 200,
      data: {
        list,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('获取患者列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * GET /api/patients/search
 * 根据姓名或科室搜索患者
 * 查询参数：name(姓名模糊匹配)、department(科室精确匹配)
 */
router.get('/search', async (req, res) => {
  try {
    const { name, department } = req.query;
    const where = {};

    if (name) {
      where.name = { [Op.like]: `%${name}%` };
    }

    if (department) {
      where.department = department;
    }

    const list = await Patient.findAll({
      where,
      order: [['created_at', 'DESC']]
    });

    res.json({
      code: 200,
      data: {
        list,
        total: list.length
      }
    });
  } catch (error) {
    console.error('搜索患者失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * GET /api/patients/export
 * 导出患者列表为 CSV 文件
 */
router.get('/export', async (req, res) => {
  try {
    const patients = await Patient.findAll({
      order: [['id', 'ASC']]
    });

    const headers = ['ID', '姓名', '性别', '年龄', '电话', '身份证号', '科室', '主治医生', '诊断', '状态', '入院日期', '床位号', '备注'];
    const csvRows = [headers.join(',')];

    patients.forEach(p => {
      const row = [
        p.id,
        `"${p.name}"`,
        p.gender,
        p.age,
        p.phone,
        p.id_card,
        `"${p.department}"`,
        `"${p.doctor}"`,
        `"${p.diagnosis}"`,
        `"${p.status}"`,
        p.admission_date || '',
        p.bed_number || '',
        `"${(p.notes || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = '﻿' + csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="patients-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csvContent);
  } catch (error) {
    console.error('导出患者数据失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * GET /api/patients/:id
 * 根据ID查询单个患者详情
 */
router.get('/:id', async (req, res) => {
  try {
    const patient = await Patient.findByPk(req.params.id);

    if (!patient) {
      return res.status(404).json({
        code: 404,
        message: '患者不存在'
      });
    }

    res.json({
      code: 200,
      data: patient
    });
  } catch (error) {
    console.error('获取患者详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * POST /api/patients
 * 创建新患者（仅 admin 可操作）
 */
router.post('/', roleMiddleware(['admin']), async (req, res) => {
  try {
    const { name, department, age, gender, phone, id_card, doctor, diagnosis, status, admission_date, bed_number, notes } = req.body;

    if (!name || !department) {
      return res.status(400).json({
        code: 400,
        message: '姓名和科室不能为空'
      });
    }

    const newPatient = await Patient.create({
      name,
      department,
      age: age || null,
      gender: gender || null,
      phone: phone || null,
      id_card: id_card || null,
      doctor: doctor || null,
      diagnosis: diagnosis || null,
      status: status || '门诊',
      admission_date: admission_date || null,
      bed_number: bed_number || null,
      notes: notes || null
    });

    res.json({
      code: 200,
      message: '创建成功',
      data: newPatient
    });
  } catch (error) {
    console.error('创建患者失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * DELETE /api/patients/:id
 * 删除患者（仅 admin 可操作）
 */
router.delete('/:id', roleMiddleware(['admin']), async (req, res) => {
  try {
    const patient = await Patient.findByPk(req.params.id);

    if (!patient) {
      return res.status(404).json({
        code: 404,
        message: '患者不存在'
      });
    }

    await patient.destroy();

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除患者失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

module.exports = router;
