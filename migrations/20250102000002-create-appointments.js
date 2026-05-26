'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('appointments', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      visitor_name: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      visitor_phone: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      visitor_id_card: {
        type: Sequelize.STRING(18)
      },
      gender: {
        type: Sequelize.ENUM('男', '女'),
        allowNull: false
      },
      age: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      department: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      doctor_id: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      doctor_name: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      appointment_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      time_slot: {
        type: Sequelize.ENUM('上午', '下午'),
        allowNull: false,
        defaultValue: '上午'
      },
      symptom: {
        type: Sequelize.TEXT
      },
      status: {
        type: Sequelize.ENUM('待就诊', '已就诊', '已取消', '爽约'),
        allowNull: false,
        defaultValue: '待就诊'
      },
      user_id: {
        type: Sequelize.INTEGER
      },
      notes: {
        type: Sequelize.TEXT
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });

    // 添加索引
    await queryInterface.addIndex('appointments', ['user_id']);
    await queryInterface.addIndex('appointments', ['doctor_id']);
    await queryInterface.addIndex('appointments', ['appointment_date']);
    await queryInterface.addIndex('appointments', ['status']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('appointments');
  }
};
