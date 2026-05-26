'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('departments', [
      {
        id: 1,
        name: '内科',
        description: '负责心血管、呼吸、消化、内分泌等系统疾病的诊治',
        location: '住院楼3层',
        phone: '010-88880001',
        head_doctor: '张伟'
      },
      {
        id: 2,
        name: '外科',
        description: '负责普外科、骨科、泌尿外科等手术治疗',
        location: '住院楼2层',
        phone: '010-88880002',
        head_doctor: '王明'
      },
      {
        id: 3,
        name: '儿科',
        description: '负责新生儿及儿童各类疾病的诊治',
        location: '住院楼4层',
        phone: '010-88880003',
        head_doctor: '刘芳'
      },
      {
        id: 4,
        name: '妇科',
        description: '负责妇科疾病、产科、生殖健康等诊疗',
        location: '住院楼5层',
        phone: '010-88880004',
        head_doctor: '赵敏'
      },
      {
        id: 5,
        name: '急诊科',
        description: '负责急危重症的24小时紧急救治',
        location: '急诊楼1层',
        phone: '010-88880005',
        head_doctor: '陈刚'
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('departments', null, {});
  }
};
