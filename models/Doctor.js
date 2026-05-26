'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Doctor extends Model {
    static associate(models) {
      // 定义关联关系
    }
  }

  Doctor.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    gender: {
      type: DataTypes.STRING(10)
    },
    age: {
      type: DataTypes.INTEGER
    },
    department: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    title: {
      type: DataTypes.STRING(50)
    },
    specialty: {
      type: DataTypes.STRING(200)
    },
    phone: {
      type: DataTypes.STRING(20)
    },
    email: {
      type: DataTypes.STRING(100)
    },
    schedule: {
      type: DataTypes.JSON
    },
    bio: {
      type: DataTypes.TEXT
    },
    avatar: {
      type: DataTypes.STRING(255)
    },
    status: {
      type: DataTypes.ENUM('在职', '休假', '离职'),
      defaultValue: '在职'
    }
  }, {
    sequelize,
    modelName: 'Doctor',
    tableName: 'doctors',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  return Doctor;
};
