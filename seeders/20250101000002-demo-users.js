'use strict';
const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const passwordHash = bcrypt.hashSync('123456', 10);

    await queryInterface.bulkInsert('users', [
      {
        id: 1,
        username: 'admin',
        password: passwordHash,
        real_name: '系统管理员',
        role: 'admin',
        department: '信息科'
      },
      {
        id: 2,
        username: 'doctor_zhang',
        password: passwordHash,
        real_name: '张伟',
        role: 'doctor',
        department: '内科'
      },
      {
        id: 3,
        username: 'nurse_li',
        password: passwordHash,
        real_name: '李芳',
        role: 'nurse',
        department: '外科'
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', null, {});
  }
};
