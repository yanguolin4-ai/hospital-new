'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Patient extends Model {
    static associate(models) {
      Patient.hasMany(models.Record, {
        foreignKey: 'patient_id',
        as: 'records'
      });
    }
  }

  Patient.init({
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
    phone: {
      type: DataTypes.STRING(20)
    },
    id_card: {
      type: DataTypes.STRING(18)
    },
    department: {
      type: DataTypes.STRING(50)
    },
    doctor: {
      type: DataTypes.STRING(50)
    },
    diagnosis: {
      type: DataTypes.STRING(200)
    },
    status: {
      type: DataTypes.ENUM('住院中', '已出院', '待手术', '重症监护', '门诊'),
      defaultValue: '门诊'
    },
    admission_date: {
      type: DataTypes.DATEONLY
    },
    discharge_date: {
      type: DataTypes.DATEONLY
    },
    bed_number: {
      type: DataTypes.STRING(20)
    },
    notes: {
      type: DataTypes.TEXT
    },
    emergency_contact: {
      type: DataTypes.STRING(50)
    },
    emergency_phone: {
      type: DataTypes.STRING(20)
    }
  }, {
    sequelize,
    modelName: 'Patient',
    tableName: 'patients',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Patient;
};
