/**
 * 患者病历文件相关接口路由
 * 包含：上传病历、查看病历列表、删除病历
 */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const { Patient, Record } = require('../models');

// multer 配置：磁盘存储
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `patient-${req.params.id}-${Date.now()}${ext}`);
  }
});

// 文件过滤：只允许 PDF 和图片
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件类型，仅允许 PDF、JPG、PNG、DOC 格式'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// 所有病历接口都需要登录
router.use(authMiddleware);

/**
 * POST /api/patients/:id/records
 * 上传病历文件（admin 和 doctor 可操作）
 */
router.post('/:id/records', roleMiddleware(['admin', 'doctor']), async (req, res) => {
  try {
    const patientId = parseInt(req.params.id);
    const patient = await Patient.findByPk(patientId);

    if (!patient) {
      return res.status(404).json({
        code: 404,
        message: '患者不存在'
      });
    }

    upload.single('file')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          code: 400,
          message: err.message || '文件上传失败'
        });
      }

      if (!req.file) {
        return res.status(400).json({
          code: 400,
          message: '请选择要上传的文件'
        });
      }

      const record = await Record.create({
        patient_id: patientId,
        filename: req.file.filename,
        original_name: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        description: req.body.description || '',
        uploaded_by: req.user.username
      });

      res.json({
        code: 200,
        message: '上传成功',
        data: record
      });
    });
  } catch (error) {
    console.error('上传病历失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * GET /api/patients/:id/records
 * 查看某患者的所有病历
 */
router.get('/:id/records', async (req, res) => {
  try {
    const patientId = parseInt(req.params.id);

    const list = await Record.findAll({
      where: { patient_id: patientId },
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
    console.error('获取病历列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * DELETE /api/patients/:id/records/:recordId
 * 删除病历（仅 admin）
 */
router.delete('/:id/records/:recordId', roleMiddleware(['admin']), async (req, res) => {
  try {
    const recordId = parseInt(req.params.recordId);
    const record = await Record.findByPk(recordId);

    if (!record) {
      return res.status(404).json({
        code: 404,
        message: '病历不存在'
      });
    }

    // 删除磁盘上的文件
    const filePath = path.join(__dirname, '..', 'uploads', record.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await record.destroy();

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除病历失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

module.exports = router;
