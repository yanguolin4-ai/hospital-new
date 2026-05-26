'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('patients', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      gender: {
        type: Sequelize.STRING(10)
      },
      age: {
        type: Sequelize.INTEGER
      },
      phone: {
        type: Sequelize.STRING(20)
      },
      id_card: {
        type: Sequelize.STRING(18)
      },
      department: {
        type: Sequelize.STRING(50)
      },
      doctor: {
        type: Sequelize.STRING(50)
      },
      diagnosis: {
        type: Sequelize.STRING(200)
      },
      status: {
        type: Sequelize.ENUM('住院中', '已出院', '待手术', '重症监护', '门诊'),
        defaultValue: '门诊'
      },
      admission_date: {
        type: Sequelize.DATEONLY
      },
      discharge_date: {
        type: Sequelize.DATEONLY
      },
      bed_number: {
        type: Sequelize.STRING(20)
      },
      notes: {
        type: Sequelize.TEXT
      },
      emergency_contact: {
        type: Sequelize.STRING(50)
      },
      emergency_phone: {
        type: Sequelize.STRING(20)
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
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('patients');
  }
};
