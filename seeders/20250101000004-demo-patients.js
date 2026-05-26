'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('patients', [
      {
        id: 1, name: '王建国', gender: '男', age: 65, phone: '13800138001',
        id_card: '110101195901011234', department: '内科', doctor: '张伟',
        diagnosis: '高血压3级', status: '住院中', admission_date: '2025-04-20',
        bed_number: 'A-301', notes: '需每日监测血压，注意低盐饮食'
      },
      {
        id: 2, name: '李秀英', gender: '女', age: 58, phone: '13900139002',
        id_card: '320102196701021234', department: '内科', doctor: '张伟',
        diagnosis: '2型糖尿病', status: '住院中', admission_date: '2025-04-18',
        bed_number: 'A-305', notes: '空腹血糖偏高，需控制饮食并注射胰岛素'
      },
      {
        id: 3, name: '赵志强', gender: '男', age: 42, phone: '13700137003',
        id_card: '440301198301031234', department: '外科', doctor: '王明',
        diagnosis: '急性阑尾炎', status: '已出院', admission_date: '2025-04-10',
        discharge_date: '2025-04-15', bed_number: 'B-201', notes: '术后恢复良好，已出院随访'
      },
      {
        id: 4, name: '陈小花', gender: '女', age: 8, phone: '13600136004',
        id_card: '500103201701041234', department: '儿科', doctor: '刘芳',
        diagnosis: '支气管肺炎', status: '住院中', admission_date: '2025-04-22',
        bed_number: 'C-102', notes: '儿童患者，需注意用药剂量，家长陪护'
      },
      {
        id: 5, name: '孙丽华', gender: '女', age: 35, phone: '13500135005',
        id_card: '310101199001051234', department: '妇科', doctor: '赵敏',
        diagnosis: '子宫肌瘤', status: '待手术', admission_date: '2025-04-23',
        bed_number: 'D-401', notes: '拟行腹腔镜下子宫肌瘤剔除术，术前准备中'
      },
      {
        id: 6, name: '周大伟', gender: '男', age: 72, phone: '13400134006',
        id_card: '110101195301061234', department: '急诊科', doctor: '陈刚',
        diagnosis: '急性心肌梗死', status: '重症监护', admission_date: '2025-04-24',
        bed_number: 'E-ICU-03', notes: '病情危重，需持续心电监护，已行急诊PCI术'
      },
      {
        id: 7, name: '吴晓明', gender: '男', age: 50, phone: '13300133007',
        id_card: '330101197501071234', department: '外科', doctor: '王明',
        diagnosis: '胆囊结石', status: '已出院', admission_date: '2025-04-08',
        discharge_date: '2025-04-12', bed_number: 'B-208', notes: '腹腔镜胆囊切除术后恢复良好'
      },
      {
        id: 8, name: '郑美玲', gender: '女', age: 28, phone: '13200132008',
        id_card: '420101199701081234', department: '妇科', doctor: '赵敏',
        diagnosis: '宫外孕', status: '住院中', admission_date: '2025-04-21',
        bed_number: 'D-305', notes: '保守治疗中，密切观察HCG变化'
      },
      {
        id: 9, name: '黄志强', gender: '男', age: 45, phone: '13100131009',
        id_card: '440101198001091234', department: '内科', doctor: '张伟',
        diagnosis: '慢性胃炎', status: '门诊', admission_date: '2025-04-24',
        bed_number: '-', notes: '门诊随访，规律服药，忌辛辣刺激食物'
      },
      {
        id: 10, name: '刘小宝', gender: '男', age: 3, phone: '13000130010',
        id_card: '110101202201101234', department: '儿科', doctor: '刘芳',
        diagnosis: '手足口病', status: '住院中', admission_date: '2025-04-23',
        bed_number: 'C-108', notes: '隔离治疗，注意口腔护理，监测体温'
      },
      {
        id: 11, name: '张秀兰', gender: '女', age: 68, phone: '15800158011',
        id_card: '110101195701111234', department: '内科', doctor: '杨丽',
        diagnosis: '冠心病', status: '住院中', admission_date: '2025-04-25',
        bed_number: 'A-312', notes: '冠状动脉支架植入术后，需长期服用抗血小板药物'
      },
      {
        id: 12, name: '刘德华', gender: '男', age: 55, phone: '15900159012',
        id_card: '440301197001121234', department: '外科', doctor: '周强',
        diagnosis: '腰椎间盘突出', status: '待手术', admission_date: '2025-04-26',
        bed_number: 'B-215', notes: '拟行腰椎微创手术，术前检查已完成'
      },
      {
        id: 13, name: '王芳', gender: '女', age: 42, phone: '15700157013',
        id_card: '320101198301131234', department: '妇科', doctor: '赵敏',
        diagnosis: '卵巢囊肿', status: '住院中', admission_date: '2025-04-24',
        bed_number: 'D-308', notes: '腹腔镜手术后恢复中，明日可出院'
      },
      {
        id: 14, name: '陈伟', gender: '男', age: 3, phone: '15600156014',
        id_card: '500103202201141234', department: '儿科', doctor: '刘芳',
        diagnosis: '哮喘急性发作', status: '住院中', admission_date: '2025-04-25',
        bed_number: 'C-105', notes: '雾化治疗中，避免接触过敏原'
      },
      {
        id: 15, name: '赵丽颖', gender: '女', age: 31, phone: '15500155015',
        id_card: '130101199401151234', department: '内科', doctor: '张伟',
        diagnosis: '甲状腺功能亢进', status: '门诊', admission_date: '2025-04-26',
        bed_number: '-', notes: '口服甲巯咪唑治疗，定期复查甲功'
      },
      {
        id: 16, name: '孙建国', gender: '男', age: 78, phone: '15400154016',
        id_card: '110101194701161234', department: '急诊科', doctor: '陈刚',
        diagnosis: '脑出血', status: '重症监护', admission_date: '2025-04-26',
        bed_number: 'E-ICU-05', notes: '急诊入院，神志不清，需严密监测生命体征'
      },
      {
        id: 17, name: '周杰伦', gender: '男', age: 29, phone: '15300153017',
        id_card: '350101199601171234', department: '外科', doctor: '王明',
        diagnosis: '疝气', status: '已出院', admission_date: '2025-04-15',
        discharge_date: '2025-04-18', bed_number: 'B-210', notes: '腹股沟疝修补术后恢复良好'
      },
      {
        id: 18, name: '吴倩', gender: '女', age: 25, phone: '15200152018',
        id_card: '420101200001181234', department: '妇科', doctor: '赵敏',
        diagnosis: '子宫内膜异位症', status: '住院中', admission_date: '2025-04-23',
        bed_number: 'D-302', notes: '药物治疗中，疼痛有所缓解'
      },
      {
        id: 19, name: '郑强', gender: '男', age: 8, phone: '15100151019',
        id_card: '110101201701191234', department: '儿科', doctor: '刘芳',
        diagnosis: '肺炎', status: '已出院', admission_date: '2025-04-18',
        discharge_date: '2025-04-22', bed_number: 'C-103', notes: '抗生素治疗后好转，已出院'
      },
      {
        id: 20, name: '黄晓明', gender: '男', age: 62, phone: '15000150020',
        id_card: '370101196301201234', department: '内科', doctor: '杨丽',
        diagnosis: '慢性阻塞性肺疾病', status: '住院中', admission_date: '2025-04-22',
        bed_number: 'A-308', notes: '氧疗 + 雾化吸入治疗，戒烟宣教'
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('patients', null, {});
  }
};
