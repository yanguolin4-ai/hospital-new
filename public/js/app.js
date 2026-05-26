/**
 * 前端业务逻辑代码
 * 处理页面交互、数据加载、图表渲染等
 */

// ============ 全局变量 ============
let currentPage = 1;
const pageSize = 10;

// ============ 页面初始化 ============

window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  if (!token) {
    window.location.href = '/login.html';
    return;
  }

  const userInfo = JSON.parse(user);
  document.getElementById('userName').textContent = userInfo.realName || userInfo.username;
  document.getElementById('userRole').textContent = userInfo.role;
  document.getElementById('userAvatarText').textContent = (userInfo.realName || userInfo.username).charAt(0);

  updateDefaultHeaders();
  updateTime();
  setInterval(updateTime, 60000);

  loadDashboard();
  loadPatients();
  loadDoctors();
  loadPatientSelect();

  applyRolePermissions(userInfo.role);
});

// ============ 时间显示 ============

function updateTime() {
  const now = new Date();
  const str = now.getFullYear() + '-' +
    String(now.getMonth() + 1).padStart(2, '0') + '-' +
    String(now.getDate()).padStart(2, '0') + ' ' +
    String(now.getHours()).padStart(2, '0') + ':' +
    String(now.getMinutes()).padStart(2, '0');
  document.getElementById('headerTime').textContent = str;
}

// ============ 首页 Dashboard ============

async function loadDashboard() {
  // 并行加载数据
  const [overviewResult, deptResult, patientsResult] = await Promise.all([
    api.get('/api/stats/overview'),
    api.get('/api/stats/department'),
    api.get('/api/patients?page=1&pageSize=5')
  ]);

  // KPI 卡片
  if (overviewResult && overviewResult.ok) {
    const o = overviewResult.data.data;
    document.getElementById('dashTotalPatients').textContent = o.totalPatients;
    document.getElementById('dashInHospital').textContent = o.inHospital;
    document.getElementById('dashTotalDoctors').textContent = o.totalDoctors;
    document.getElementById('dashTotalDepts').textContent = o.totalDepartments;
  }

  // 最近入院患者列表
  if (patientsResult && patientsResult.ok) {
    const { list } = patientsResult.data.data;
    const container = document.getElementById('dashRecentPatients');
    if (list.length === 0) {
      container.innerHTML = '<div style="text-align:center;padding:40px;color:#909399;">暂无数据</div>';
    } else {
      container.innerHTML = list.map(p => `
        <div style="display:flex;align-items:center;padding:12px 20px;border-bottom:1px solid #eef0f2;cursor:pointer;" onclick="switchTab('patients')">
          <div style="width:36px;height:36px;border-radius:50%;background:#E6F7FF;color:#4A90D9;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px;flex-shrink:0;">${p.name.charAt(0)}</div>
          <div style="margin-left:12px;flex:1;">
            <div style="font-size:14px;font-weight:500;color:#303133;">${p.name}</div>
            <div style="font-size:12px;color:#909399;">${p.department} · ${p.diagnosis}</div>
          </div>
          <span class="status-badge ${getStatusClass(p.status)}">${p.status}</span>
        </div>
      `).join('');
    }
  }

  // 科室概览
  if (deptResult && deptResult.ok) {
    const depts = deptResult.data.data;
    const colors = ['#4A90D9', '#67C23A', '#E6A23C', '#F56C6C', '#722ED1'];
    const container = document.getElementById('dashDeptOverview');
    container.innerHTML = depts.map((d, i) => `
      <div style="background:#fff;border:1px solid #eef0f2;border-radius:12px;padding:20px;text-align:center;transition:all 0.3s;cursor:pointer;" onclick="switchTab('stats')">
        <div style="width:48px;height:48px;border-radius:12px;background:${colors[i % 5]}15;color:${colors[i % 5]};display:inline-flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:12px;">
          <i class="fas fa-hospital"></i>
        </div>
        <div style="font-size:16px;font-weight:600;color:#303133;margin-bottom:4px;">${d.department}</div>
        <div style="font-size:13px;color:#909399;">患者 ${d.patientsCount} · 医生 ${d.doctorsCount}</div>
      </div>
    `).join('');
  }
}

// ============ 侧边栏与标签切换 ============

const tabTitles = {
  dashboard: '系统首页',
  patients: '患者查询',
  doctors: '医生查询',
  appointments: '预约挂号',
  stats: '数据统计',
  records: '病历管理',
  apiTest: '接口测试'
};

function switchTab(tabName) {
  // 切换导航高亮
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.tab === tabName);
  });

  // 切换内容区域
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.toggle('active', content.id === 'tab-' + tabName);
  });

  // 更新页面标题
  document.getElementById('pageTitle').textContent = tabTitles[tabName] || tabName;

  // 统计页面切换时加载图表
  if (tabName === 'stats') {
    setTimeout(loadStats, 100);
  } else if (tabName === 'records') {
    loadPatientSelect();
  } else if (tabName === 'dashboard') {
    loadDashboard();
  } else if (tabName === 'appointments') {
    loadAppointments();
    loadAppointmentStats();
  }

  // 移动端关闭侧边栏
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ============ 退出登录 ============

function handleLogout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login.html';
}

// ============ 患者查询模块 ============

async function loadPatients(page = 1) {
  currentPage = page;
  const tbody = document.getElementById('patientTableBody');

  const result = await api.get(`/api/patients?page=${page}&pageSize=${pageSize}`);

  if (!result || !result.ok) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color:var(--danger);padding:40px;">加载失败</td></tr>';
    return;
  }

  const { list, total, totalPages } = result.data.data;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color:var(--text-secondary);padding:40px;">暂无数据</td></tr>';
  } else {
    tbody.innerHTML = list.map(p => `
      <tr>
        <td>${p.id}</td>
        <td><strong>${p.name}</strong></td>
        <td>${p.gender}</td>
        <td>${p.age}</td>
        <td>${p.department}</td>
        <td>${p.diagnosis}</td>
        <td><span class="status-badge ${getStatusClass(p.status)}">${p.status}</span></td>
        <td><button class="action-btn primary" onclick="showPatientDetail(${p.id})"><i class="fas fa-eye"></i> 详情</button></td>
      </tr>
    `).join('');
  }

  renderPagination(total, totalPages);
}

function getStatusClass(status) {
  const map = {
    '住院中': 'hospitalized',
    '已出院': 'discharged',
    '待手术': 'pending',
    '重症监护': 'icu',
    '门诊': 'outpatient'
  };
  return map[status] || 'outpatient';
}

function renderPagination(total, totalPages) {
  const container = document.getElementById('patientPagination');
  if (total <= pageSize) {
    container.innerHTML = `<span class="page-info">共 ${total} 条记录</span>`;
    return;
  }

  let html = '';
  html += `<button ${currentPage <= 1 ? 'disabled' : ''} onclick="loadPatients(${currentPage - 1})"><i class="fas fa-chevron-left"></i></button>`;
  html += `<span class="page-info">第 ${currentPage}/${totalPages} 页，共 ${total} 条</span>`;
  html += `<button ${currentPage >= totalPages ? 'disabled' : ''} onclick="loadPatients(${currentPage + 1})"><i class="fas fa-chevron-right"></i></button>`;
  container.innerHTML = html;
}

async function searchPatients() {
  const name = document.getElementById('patientSearch').value.trim();
  const department = document.getElementById('patientDeptFilter').value;
  const tbody = document.getElementById('patientTableBody');

  let url = '/api/patients/search?';
  if (name) url += `name=${encodeURIComponent(name)}&`;
  if (department) url += `department=${encodeURIComponent(department)}`;

  const result = await api.get(url);

  if (!result || !result.ok) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color:var(--danger);padding:40px;">搜索失败</td></tr>';
    return;
  }

  const { list } = result.data.data;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color:var(--text-secondary);padding:40px;">未找到匹配的患者</td></tr>';
  } else {
    tbody.innerHTML = list.map(p => `
      <tr>
        <td>${p.id}</td>
        <td><strong>${p.name}</strong></td>
        <td>${p.gender}</td>
        <td>${p.age}</td>
        <td>${p.department}</td>
        <td>${p.diagnosis}</td>
        <td><span class="status-badge ${getStatusClass(p.status)}">${p.status}</span></td>
        <td><button class="action-btn primary" onclick="showPatientDetail(${p.id})"><i class="fas fa-eye"></i> 详情</button></td>
      </tr>
    `).join('');
  }

  document.getElementById('patientPagination').innerHTML = `<span class="page-info">搜索到 ${list.length} 条记录</span>`;
}

async function showPatientDetail(id) {
  const result = await api.get(`/api/patients/${id}`);
  if (!result || !result.ok) return;

  const p = result.data.data;
  const card = document.getElementById('patientDetailCard');
  const body = document.getElementById('patientDetailBody');

  body.innerHTML = `
    <div class="detail-list">
      <div class="detail-item">
        <span class="detail-label">姓名</span>
        <span class="detail-value">${p.name}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">性别</span>
        <span class="detail-value">${p.gender}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">年龄</span>
        <span class="detail-value">${p.age} 岁</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">电话</span>
        <span class="detail-value">${p.phone}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">身份证号</span>
        <span class="detail-value">${p.idCard}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">科室</span>
        <span class="detail-value">${p.department}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">主治医生</span>
        <span class="detail-value">${p.doctor}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">诊断</span>
        <span class="detail-value">${p.diagnosis}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">状态</span>
        <span class="detail-value"><span class="status-badge ${getStatusClass(p.status)}">${p.status}</span></span>
      </div>
      <div class="detail-item">
        <span class="detail-label">床位</span>
        <span class="detail-value">${p.bedNumber}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">入院日期</span>
        <span class="detail-value">${p.admissionDate}</span>
      </div>
      ${p.dischargeDate ? `<div class="detail-item"><span class="detail-label">出院日期</span><span class="detail-value">${p.dischargeDate}</span></div>` : ''}
    </div>
    ${p.notes ? `<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border-color);"><span class="detail-label">备注</span><p style="margin-top:4px;color:var(--text-regular);">${p.notes}</p></div>` : ''}
  `;

  card.classList.remove('d-none');
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function hidePatientDetail() {
  document.getElementById('patientDetailCard').classList.add('d-none');
}

// ============ 医生查询模块 ============

async function loadDoctors() {
  const department = document.getElementById('doctorDeptFilter').value;
  let url = '/api/doctors';
  if (department) url += `?department=${encodeURIComponent(department)}`;

  const result = await api.get(url);
  const container = document.getElementById('doctorList');

  if (!result || !result.ok) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>加载失败</p></div>';
    return;
  }

  const { list } = result.data.data;

  if (list.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-user-md"></i><p>暂无医生数据</p></div>';
    return;
  }

  container.innerHTML = list.map(d => `
    <div class="doctor-card" onclick="showDoctorDetail(${d.id})">
      <div class="doctor-card-header">
        <div class="doctor-avatar">${d.name.charAt(0)}</div>
        <div class="doctor-info">
          <div class="doctor-name">${d.name}</div>
          <div class="doctor-title">${d.title}</div>
        </div>
      </div>
      <div class="doctor-meta">
        <span><i class="fas fa-hospital"></i> ${d.department}</span>
        <span><i class="fas fa-stethoscope"></i> ${d.specialty}</span>
      </div>
    </div>
  `).join('');
}

async function showDoctorDetail(id) {
  const result = await api.get(`/api/doctors/${id}`);
  if (!result || !result.ok) return;

  const d = result.data.data;
  document.getElementById('doctorModalTitle').textContent = `${d.name} - ${d.title}`;

  const dayNames = { monday: '周一', tuesday: '周二', wednesday: '周三', thursday: '周四', friday: '周五', saturday: '周六', sunday: '周日' };
  const scheduleHtml = Object.entries(d.schedule).map(([day, time]) => {
    return `<div class="detail-item"><span class="detail-label">${dayNames[day]}</span><span class="detail-value">${time}</span></div>`;
  }).join('');

  document.getElementById('doctorModalBody').innerHTML = `
    <div class="detail-list">
      <div class="detail-item">
        <span class="detail-label">姓名</span>
        <span class="detail-value">${d.name}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">性别</span>
        <span class="detail-value">${d.gender}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">年龄</span>
        <span class="detail-value">${d.age} 岁</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">电话</span>
        <span class="detail-value">${d.phone}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">科室</span>
        <span class="detail-value">${d.department}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">职称</span>
        <span class="detail-value">${d.title}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">专长</span>
        <span class="detail-value">${d.specialty}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">邮箱</span>
        <span class="detail-value">${d.email || '-'}</span>
      </div>
    </div>
    <div style="margin-top:20px;">
      <h4 style="font-size:14px;font-weight:600;color:var(--text-primary);margin-bottom:12px;">排班信息</h4>
      <div class="detail-list">${scheduleHtml}</div>
    </div>
    ${d.introduction ? `<div style="margin-top:20px;"><h4 style="font-size:14px;font-weight:600;color:var(--text-primary);margin-bottom:8px;">个人简介</h4><p style="color:var(--text-regular);line-height:1.8;">${d.introduction}</p></div>` : ''}
  `;

  document.getElementById('doctorModal').classList.add('show');
}

function closeDoctorModal() {
  document.getElementById('doctorModal').classList.remove('show');
}

// 点击遮罩关闭
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('show');
  }
});

// ============ 数据统计模块 ============

let deptBarChartInstance = null;
let statusPieChartInstance = null;
let ageChartInstance = null;
let genderChartInstance = null;

async function loadStats() {
  const [overviewResult, deptResult] = await Promise.all([
    api.get('/api/stats/overview'),
    api.get('/api/stats/department')
  ]);

  if (overviewResult && overviewResult.ok) {
    const overview = overviewResult.data.data;

    renderPieChart('statusPieChart', 'statusPieChartInstance',
      Object.keys(overview.statusDistribution),
      Object.values(overview.statusDistribution),
      ['#1890FF', '#52C41A', '#FA8C16', '#F5222D', '#8C8C8C']
    );

    renderBarChart('ageChart', 'ageChartInstance',
      Object.keys(overview.ageDistribution),
      Object.values(overview.ageDistribution),
      ['#4A90D9', '#6DB3F8', '#67C23A', '#E6A23C', '#F56C6C']
    );

    renderPieChart('genderChart', 'genderChartInstance',
      Object.keys(overview.genderDistribution),
      Object.values(overview.genderDistribution),
      ['#4A90D9', '#F56C6C']
    );
  }

  if (deptResult && deptResult.ok) {
    renderDeptBarChart(deptResult.data.data);
  }
}

function renderDeptBarChart(deptData) {
  const ctx = document.getElementById('deptBarChart');
  if (!ctx) return;

  if (deptBarChartInstance) deptBarChartInstance.destroy();

  deptBarChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: deptData.map(d => d.department),
      datasets: [
        {
          label: '患者数量',
          data: deptData.map(d => d.patientsCount),
          backgroundColor: 'rgba(74, 144, 217, 0.7)',
          borderColor: '#4A90D9',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: '医生数量',
          data: deptData.map(d => d.doctorsCount),
          backgroundColor: 'rgba(103, 194, 58, 0.7)',
          borderColor: '#67C23A',
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });
}

function renderPieChart(canvasId, instanceName, labels, data, colors) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  if (window[instanceName]) window[instanceName].destroy();

  window[instanceName] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors || ['#4A90D9', '#67C23A', '#E6A23C', '#F56C6C', '#909399']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderBarChart(canvasId, instanceName, labels, data, colors) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  if (window[instanceName]) window[instanceName].destroy();

  window[instanceName] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: '人数',
        data,
        backgroundColor: colors,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });
}

// ============ 接口测试模块 ============

function updateDefaultHeaders() {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
  document.getElementById('apiHeaders').value = JSON.stringify(headers, null, 2);
}

function fillApiTest(method, url, body = '') {
  // 设置方法按钮高亮
  document.querySelectorAll('.method-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.method === method);
  });
  document.getElementById('apiMethod').value = method;
  document.getElementById('apiUrl').value = url;
  if (body) {
    document.getElementById('apiBody').value = body;
  }
  toggleBodyGroup();
  document.getElementById('apiResponse').textContent = '// 点击"发送请求"查看响应结果';
  document.getElementById('apiStatusCode').textContent = '状态码: -';
  document.getElementById('apiStatusCode').className = 'response-status';
  document.getElementById('apiTime').textContent = '耗时: -';
}

function selectMethod(btn) {
  document.querySelectorAll('.method-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('apiMethod').value = btn.dataset.method;
  toggleBodyGroup();
}

function toggleBodyGroup() {
  const method = document.getElementById('apiMethod').value;
  document.getElementById('apiBodyGroup').style.display = (method === 'POST' || method === 'PUT') ? 'block' : 'none';
}

async function sendApiRequest() {
  const method = document.getElementById('apiMethod').value;
  const url = document.getElementById('apiUrl').value.trim();
  const headersText = document.getElementById('apiHeaders').value.trim();
  const bodyText = document.getElementById('apiBody').value.trim();
  const sendBtn = document.getElementById('apiSendBtn');

  if (!url) {
    alert('请输入接口路径');
    return;
  }

  let headers;
  try {
    headers = JSON.parse(headersText || '{}');
  } catch (e) {
    alert('请求头格式错误，请输入有效的JSON');
    return;
  }

  const fetchOptions = { method, headers };

  if (method === 'POST' || method === 'PUT') {
    if (bodyText) {
      try {
        JSON.parse(bodyText);
        fetchOptions.body = bodyText;
      } catch (e) {
        alert('请求体JSON格式错误');
        return;
      }
    }
  }

  sendBtn.disabled = true;
  sendBtn.innerHTML = '<span class="loading-spinner"></span> 发送中...';

  const startTime = Date.now();

  try {
    const response = await fetch(url, fetchOptions);
    const elapsed = Date.now() - startTime;
    const data = await response.json();

    const statusCodeEl = document.getElementById('apiStatusCode');
    statusCodeEl.textContent = `状态码: ${response.status}`;
    statusCodeEl.className = response.ok ? 'response-status success' : 'response-status error';

    document.getElementById('apiTime').textContent = `耗时: ${elapsed}ms`;
    document.getElementById('apiResponse').textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    document.getElementById('apiStatusCode').textContent = '状态码: Error';
    document.getElementById('apiStatusCode').className = 'response-status error';
    document.getElementById('apiTime').textContent = `耗时: ${Date.now() - startTime}ms`;
    document.getElementById('apiResponse').textContent = `请求失败: ${error.message}`;
  } finally {
    sendBtn.disabled = false;
    sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> 发送请求';
  }
}

// ============ 角色权限控制 ============

function applyRolePermissions(role) {
  const isVisitor = role === 'visitor';
  const isDoctor = role === 'doctor';

  // 隐藏 data-role="no-visitor" 的元素（访客不可见）
  if (isVisitor) {
    document.querySelectorAll('[data-role="no-visitor"]').forEach(el => {
      el.style.display = 'none';
    });

    // 隐藏导出按钮
    document.querySelectorAll('.btn-success').forEach(el => {
      if (el.textContent.includes('导出')) el.style.display = 'none';
    });

    // 隐藏病历上传区域
    const uploadArea = document.querySelector('.upload-area');
    if (uploadArea) uploadArea.style.display = 'none';

    // 隐藏上传按钮
    document.querySelectorAll('.btn-primary').forEach(el => {
      if (el.textContent.includes('上传')) el.closest('.form-inline')?.style.setProperty('display', 'none');
    });

    // 隐藏病历管理中的删除按钮
    document.querySelectorAll('.action-btn.danger').forEach(el => {
      el.style.display = 'none';
    });

    // 在顶部显示只读标识
    const headerRight = document.querySelector('.header-right');
    if (headerRight) {
      const badge = document.createElement('span');
      badge.style.cssText = 'background:#FFF7E6;color:#E6A23C;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:500;';
      badge.textContent = '只读模式';
      headerRight.prepend(badge);
    }
  }

  // 隐藏 data-role="no-doctor" 的元素（医生不可见）
  if (isDoctor) {
    document.querySelectorAll('[data-role="no-doctor"]').forEach(el => {
      el.style.display = 'none';
    });
  }
}

// ============ CSV导出模块 ============

async function exportPatients() {
  try {
    const response = await api.download('/api/patients/export');
    if (!response.ok) {
      alert('导出失败');
      return;
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patients-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    alert('导出失败: ' + error.message);
  }
}

// ============ 预约挂号模块 ============

let appointmentPage = 1;
const appointmentPageSize = 10;

// 科室-医生联动：选择科室后加载医生列表
async function loadDeptDoctors() {
  const dept = document.getElementById('apptDept').value;
  const select = document.getElementById('apptDoctor');

  if (!dept) {
    select.innerHTML = '<option value="">请先选择科室</option>';
    return;
  }

  const result = await api.get(`/api/doctors?department=${encodeURIComponent(dept)}`);
  if (!result || !result.ok) {
    select.innerHTML = '<option value="">加载失败</option>';
    return;
  }

  const { list } = result.data.data;
  if (list.length === 0) {
    select.innerHTML = '<option value="">该科室暂无医生</option>';
    return;
  }

  select.innerHTML = '<option value="">请选择医生</option>' +
    list.map(d => `<option value="${d.id}">${d.name}（${d.title}）</option>`).join('');
}

// 设置日期选择器最小值为今天
document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('apptDate');
  if (dateInput) {
    const today = new Date().toISOString().slice(0, 10);
    dateInput.min = today;
    dateInput.value = today;
  }
});

// 创建预约
async function createAppointment(event) {
  event.preventDefault();

  const data = {
    visitor_name: document.getElementById('apptName').value.trim(),
    visitor_phone: document.getElementById('apptPhone').value.trim(),
    visitor_id_card: document.getElementById('apptIdCard').value.trim(),
    gender: document.getElementById('apptGender').value,
    age: parseInt(document.getElementById('apptAge').value),
    department: document.getElementById('apptDept').value,
    doctor_id: parseInt(document.getElementById('apptDoctor').value),
    appointment_date: document.getElementById('apptDate').value,
    time_slot: document.getElementById('apptTimeSlot').value,
    symptom: document.getElementById('apptSymptom').value.trim()
  };

  // 前端校验
  if (!data.visitor_name || !data.visitor_phone || !data.gender || !data.age ||
      !data.department || !data.doctor_id || !data.appointment_date || !data.time_slot) {
    alert('请填写所有必填项');
    return false;
  }

  if (!/^1[3-9]\d{9}$/.test(data.visitor_phone)) {
    alert('请输入正确的手机号');
    return false;
  }

  const result = await api.post('/api/appointments', data);

  if (result && result.ok) {
    alert('预约成功！');
    // 重置表单
    document.getElementById('appointmentForm').reset();
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('apptDate').value = today;
    document.getElementById('apptDoctor').innerHTML = '<option value="">请先选择科室</option>';
    // 刷新列表
    loadAppointments();
    loadAppointmentStats();
  } else {
    alert('预约失败：' + (result?.data?.message || '未知错误'));
  }

  return false;
}

// 加载预约列表
async function loadAppointments(page = 1) {
  appointmentPage = page;
  const status = document.getElementById('apptStatusFilter').value;
  const tbody = document.getElementById('appointmentTableBody');

  let url = `/api/appointments?page=${page}&pageSize=${appointmentPageSize}`;
  if (status) url += `&status=${encodeURIComponent(status)}`;

  const result = await api.get(url);

  if (!result || !result.ok) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color:var(--danger);padding:40px;">加载失败</td></tr>';
    return;
  }

  const { list, total, totalPages } = result.data.data;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color:var(--text-secondary);padding:40px;">暂无预约记录</td></tr>';
    document.getElementById('appointmentPagination').innerHTML = '';
    return;
  }

  tbody.innerHTML = list.map(a => `
    <tr>
      <td style="font-family:var(--font-mono);color:var(--text-secondary);">#${a.id}</td>
      <td>
        <strong>${a.visitor_name}</strong>
        <div style="font-size:12px;color:var(--text-secondary);">${a.visitor_phone}</div>
      </td>
      <td>${a.department}</td>
      <td>${a.doctor_name}</td>
      <td>${a.appointment_date}</td>
      <td>${a.time_slot === '上午' ? '上午 (8:00-12:00)' : '下午 (14:00-17:30)'}</td>
      <td><span class="status-badge ${getAppointmentStatusClass(a.status)}">${a.status}</span></td>
      <td>
        ${a.status === '待就诊' ? `
          <button class="action-btn primary" onclick="showAppointmentDetail(${a.id})" style="margin-right:4px;">
            <i class="fas fa-eye"></i> 详情
          </button>
          <button class="action-btn danger" onclick="cancelAppointment(${a.id})">
            <i class="fas fa-times"></i> 取消
          </button>
        ` : `
          <button class="action-btn primary" onclick="showAppointmentDetail(${a.id})">
            <i class="fas fa-eye"></i> 详情
          </button>
        `}
      </td>
    </tr>
  `).join('');

  // 渲染分页
  const pagination = document.getElementById('appointmentPagination');
  if (total <= appointmentPageSize) {
    pagination.innerHTML = `<span class="page-info">共 ${total} 条记录</span>`;
  } else {
    pagination.innerHTML = `
      <button ${page <= 1 ? 'disabled' : ''} onclick="loadAppointments(${page - 1})"><i class="fas fa-chevron-left"></i></button>
      <span class="page-info">第 ${page}/${totalPages} 页，共 ${total} 条</span>
      <button ${page >= totalPages ? 'disabled' : ''} onclick="loadAppointments(${page + 1})"><i class="fas fa-chevron-right"></i></button>
    `;
  }
}

// 预约状态样式
function getAppointmentStatusClass(status) {
  const map = {
    '待就诊': 'hospitalized',
    '已就诊': 'discharged',
    '已取消': 'outpatient',
    '爽约': 'icu'
  };
  return map[status] || 'outpatient';
}

// 加载预约统计（admin 可见）
async function loadAppointmentStats() {
  const user = JSON.parse(localStorage.getItem('user'));
  const statsEl = document.getElementById('appointmentStats');

  if (user.role !== 'admin') {
    statsEl.style.display = 'none';
    return;
  }

  statsEl.style.display = '';
  const result = await api.get('/api/appointments/statistics');
  if (!result || !result.ok) return;

  const data = result.data.data;
  document.getElementById('apptTotal').textContent = data.total;
  document.getElementById('apptToday').textContent = data.todayCount;
  document.getElementById('apptPending').textContent = data.statusDistribution['待就诊'] || 0;
  document.getElementById('apptDone').textContent = data.statusDistribution['已就诊'] || 0;
}

// 取消预约
async function cancelAppointment(id) {
  if (!confirm('确定要取消这个预约吗？')) return;

  const result = await api.put(`/api/appointments/${id}`, { status: '已取消' });

  if (result && result.ok) {
    alert('已取消预约');
    loadAppointments(appointmentPage);
    loadAppointmentStats();
  } else {
    alert('取消失败：' + (result?.data?.message || '未知错误'));
  }
}

// 查看预约详情
async function showAppointmentDetail(id) {
  const result = await api.get(`/api/appointments/${id}`);
  if (!result || !result.ok) return;

  const a = result.data.data;

  // 创建模态框
  let modal = document.getElementById('appointmentDetailModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'appointmentDetailModal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3 id="apptDetailTitle">预约详情</h3>
          <button class="modal-close" onclick="document.getElementById('appointmentDetailModal').classList.remove('show')">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body" id="apptDetailBody"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('show');
    });
  }

  document.getElementById('apptDetailTitle').textContent = `预约详情 #${a.id}`;
  document.getElementById('apptDetailBody').innerHTML = `
    <div class="detail-list">
      <div class="detail-item">
        <span class="detail-label">姓名</span>
        <span class="detail-value">${a.visitor_name}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">手机号</span>
        <span class="detail-value">${a.visitor_phone}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">身份证号</span>
        <span class="detail-value">${a.visitor_id_card || '-'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">性别</span>
        <span class="detail-value">${a.gender}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">年龄</span>
        <span class="detail-value">${a.age} 岁</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">科室</span>
        <span class="detail-value">${a.department}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">医生</span>
        <span class="detail-value">${a.doctor_name} ${a.doctorInfo ? `（${a.doctorInfo.title}）` : ''}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">预约日期</span>
        <span class="detail-value">${a.appointment_date}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">时段</span>
        <span class="detail-value">${a.time_slot === '上午' ? '上午 (8:00-12:00)' : '下午 (14:00-17:30)'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">状态</span>
        <span class="detail-value"><span class="status-badge ${getAppointmentStatusClass(a.status)}">${a.status}</span></span>
      </div>
      <div class="detail-item">
        <span class="detail-label">创建时间</span>
        <span class="detail-value">${new Date(a.created_at).toLocaleString()}</span>
      </div>
    </div>
    ${a.symptom ? `<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border-color);"><span class="detail-label">症状描述</span><p style="margin-top:4px;color:var(--text-regular);">${a.symptom}</p></div>` : ''}
    ${a.notes ? `<div style="margin-top:12px;"><span class="detail-label">备注</span><p style="margin-top:4px;color:var(--text-regular);">${a.notes}</p></div>` : ''}
  `;

  modal.classList.add('show');
}

// ============ 病历管理模块 ============

async function loadPatientSelect() {
  const result = await api.get('/api/patients?page=1&pageSize=100');
  const select = document.getElementById('recordPatientSelect');

  if (!result || !result.ok) return;

  const { list } = result.data.data;
  select.innerHTML = '<option value="">请选择患者...</option>' +
    list.map(p => `<option value="${p.id}">${p.name}（${p.department}）</option>`).join('');
}

async function loadRecords() {
  const patientId = document.getElementById('recordPatientSelect').value;
  const tbody = document.getElementById('recordTableBody');

  if (!patientId) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="color:var(--text-secondary);padding:40px;">请选择患者查看病历</td></tr>';
    return;
  }

  const result = await api.get(`/api/patients/${patientId}/records`);

  if (!result || !result.ok) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="color:var(--danger);padding:40px;">加载失败</td></tr>';
    return;
  }

  const { list } = result.data.data;

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="color:var(--text-secondary);padding:40px;">暂无病历文件</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(r => `
    <tr>
      <td>${r.id}</td>
      <td>${r.originalName}</td>
      <td>${r.description || '-'}</td>
      <td>${formatFileSize(r.size)}</td>
      <td>${new Date(r.uploadDate).toLocaleString()}</td>
      <td>${r.uploadedBy}</td>
      <td>
        <a href="/uploads/${r.filename}" target="_blank" class="action-btn primary" style="text-decoration:none;margin-right:4px;">
          <i class="fas fa-eye"></i> 查看
        </a>
        <button class="action-btn danger" onclick="deleteRecord(${patientId}, ${r.id})">
          <i class="fas fa-trash"></i> 删除
        </button>
      </td>
    </tr>
  `).join('');
}

async function uploadRecord() {
  const patientId = document.getElementById('recordPatientSelect').value;
  const fileInput = document.getElementById('recordFileInput');
  const description = document.getElementById('recordDescription').value;

  if (!patientId) {
    alert('请先选择患者');
    return;
  }

  if (!fileInput.files.length) {
    alert('请选择要上传的文件');
    return;
  }

  const formData = new FormData();
  formData.append('file', fileInput.files[0]);
  formData.append('description', description);

  try {
    const result = await api.upload(`/api/patients/${patientId}/records`, formData);

    if (result.code === 200) {
      alert('上传成功');
      fileInput.value = '';
      document.getElementById('recordDescription').value = '';
      loadRecords();
    } else {
      alert('上传失败: ' + result.message);
    }
  } catch (error) {
    alert('上传失败: ' + error.message);
  }
}

async function deleteRecord(patientId, recordId) {
  if (!confirm('确定要删除这个病历文件吗？')) return;

  const result = await api.delete(`/api/patients/${patientId}/records/${recordId}`);

  if (result && result.ok) {
    alert('删除成功');
    loadRecords();
  } else {
    alert('删除失败: ' + (result?.data?.message || '未知错误'));
  }
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
