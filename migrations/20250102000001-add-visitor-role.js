'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.ENUM('admin', 'doctor', 'nurse', 'visitor'),
      allowNull: false,
      defaultValue: 'nurse'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.ENUM('admin', 'doctor', 'nurse'),
      allowNull: false,
      defaultValue: 'nurse'
    });
  }
};
