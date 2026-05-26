/**
 * 数据统计相关接口路由
 * 包含：科室统计、医院整体概览
 */
const express = require('express');
const router = express.Router();
const { fn, col, Op } = require('sequelize');
const { authMiddleware } = require('../middleware/auth.middleware');
const { Patient, Doctor, Department } = require('../models');

// 所有统计接口都需要JWT认证
router.use(authMiddleware);

/**
 * GET /api/stats/department
 * 获取各科室的患者数量、医生数量统计
 */
router.get('/department', async (req, res) => {
  try {
    const departments = await Department.findAll();

    const stats = await Promise.all(departments.map(async (dept) => {
      const totalPatients = await Patient.count({
        where: { department: dept.name }
      });

      const inHospitalPatients = await Patient.count({
        where: {
          department: dept.name,
          status: { [Op.notIn]: ['已出院', '门诊'] }
        }
      });

      const totalDoctors = await Doctor.count({
        where: { department: dept.name }
      });

      return {
        department: dept.name,
        description: dept.description,
        totalPatients,
        inHospitalPatients,
        totalDoctors,
        patientsCount: totalPatients,
        doctorsCount: totalDoctors
      };
    }));

    res.json({
      code: 200,
      data: stats
    });
  } catch (error) {
    console.error('获取科室统计失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * GET /api/stats/overview
 * 获取医院整体数据概览
 */
router.get('/overview', async (req, res) => {
  try {
    // 整体数据
    const totalPatients = await Patient.count();
    const totalDoctors = await Doctor.count();
    const totalDepartments = await Department.count();

    // 在院患者数
    const inHospital = await Patient.count({
      where: {
        status: { [Op.notIn]: ['已出院', '门诊'] }
      }
    });

    // 患者状态分布
    const statusStats = await Patient.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true
    });
    const statusDistribution = {};
    statusStats.forEach(s => {
      statusDistribution[s.status] = parseInt(s.count);
    });

    // 性别分布
    const genderStats = await Patient.findAll({
      attributes: ['gender', [fn('COUNT', col('id')), 'count']],
      group: ['gender'],
      raw: true
    });
    const genderDistribution = {};
    genderStats.forEach(g => {
      genderDistribution[g.gender] = parseInt(g.count);
    });

    // 年龄分布
    const ageGroups = {
      '0-10岁': 0,
      '11-30岁': 0,
      '31-50岁': 0,
      '51-70岁': 0,
      '70岁以上': 0
    };

    const patients = await Patient.findAll({
      attributes: ['age'],
      raw: true
    });

    patients.forEach(p => {
      if (p.age <= 10) ageGroups['0-10岁']++;
      else if (p.age <= 30) ageGroups['11-30岁']++;
      else if (p.age <= 50) ageGroups['31-50岁']++;
      else if (p.age <= 70) ageGroups['51-70岁']++;
      else ageGroups['70岁以上']++;
    });

    // 科室列表
    const departments = await Department.findAll({
      attributes: ['name'],
      raw: true
    });

    res.json({
      code: 200,
      data: {
        totalPatients,
        totalDoctors,
        totalDepartments,
        inHospital,
        statusDistribution,
        genderDistribution,
        ageDistribution: ageGroups,
        departments: departments.map(d => d.name)
      }
    });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

module.exports = router;
