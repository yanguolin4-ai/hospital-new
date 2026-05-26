'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Appointment extends Model {
    static associate(models) {
      // 关联医生
      Appointment.belongsTo(models.Doctor, { foreignKey: 'doctor_id', as: 'doctorInfo' });
    }

    toJSON() {
      const values = Object.assign({}, this.get());
      return values;
    }
  }

  Appointment.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    // 访客信息
    visitor_name: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    visitor_phone: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    visitor_id_card: {
      type: DataTypes.STRING(18)
    },
    gender: {
      type: DataTypes.ENUM('男', '女'),
      allowNull: false
    },
    age: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    // 预约信息
    department: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    doctor_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    doctor_name: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    appointment_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    time_slot: {
      type: DataTypes.ENUM('上午', '下午'),
      allowNull: false,
      defaultValue: '上午'
    },
    symptom: {
      type: DataTypes.TEXT
    },
    status: {
      type: DataTypes.ENUM('待就诊', '已就诊', '已取消', '爽约'),
      allowNull: false,
      defaultValue: '待就诊'
    },
    // 关联创建者（访客用户ID）
    user_id: {
      type: DataTypes.INTEGER
    },
    notes: {
      type: DataTypes.TEXT
    }
  }, {
    sequelize,
    modelName: 'Appointment',
    tableName: 'appointments',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Appointment;
};
