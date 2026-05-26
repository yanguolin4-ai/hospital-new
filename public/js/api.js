/**
 * 前端接口调用封装模块
 * 统一处理 Token、请求头、错误处理、401跳转、Token自动刷新
 */

// API基础路径
const API_BASE = '';

// Token 刷新状态（防止并发刷新）
let isRefreshing = false;
let refreshQueue = [];

/**
 * 解析 JWT Token 的 payload（不验证签名）
 */
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch (e) {
    return null;
  }
}

/**
 * 检查 Token 是否即将过期（5分钟内）
 */
function isTokenExpiringSoon(token) {
  const payload = parseJwt(token);
  if (!payload || !payload.exp) return true;
  const now = Math.floor(Date.now() / 1000);
  return payload.exp - now < 300; // 5分钟内过期
}

/**
 * 刷新 Token
 */
async function refreshToken() {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();
    if (response.ok && data.code === 200) {
      localStorage.setItem('token', data.data.token);
      return data.data.token;
    }
    return null;
  } catch (e) {
    return null;
  }
}

/**
 * 统一的请求封装函数
 */
async function request(url, options = {}) {
  let token = localStorage.getItem('token');

  if (!token) {
    window.location.href = '/login.html';
    return null;
  }

  // 检查 token 是否即将过期，提前刷新
  if (isTokenExpiringSoon(token)) {
    if (!isRefreshing) {
      isRefreshing = true;
      const newToken = await refreshToken();
      isRefreshing = false;
      if (newToken) {
        token = newToken;
        // 处理等待队列
        refreshQueue.forEach(cb => cb(newToken));
        refreshQueue = [];
      }
    } else {
      // 正在刷新中，等待刷新完成
      token = await new Promise(resolve => {
        refreshQueue.push(resolve);
      });
    }
  }

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers
    });

    // 如果返回 401，尝试刷新一次 token 再重试
    if (response.status === 401) {
      const newToken = await refreshToken();
      if (newToken) {
        token = newToken;
        headers['Authorization'] = `Bearer ${token}`;
        const retryResponse = await fetch(`${API_BASE}${url}`, {
          ...options,
          headers
        });
        const retryData = await retryResponse.json();
        return {
          ok: retryResponse.ok,
          status: retryResponse.status,
          data: retryData
        };
      }
      // 刷新失败，跳转登录
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      alert('登录已过期，请重新登录');
      window.location.href = '/login.html';
      return null;
    }

    const data = await response.json();
    return {
      ok: response.ok,
      status: response.status,
      data
    };
  } catch (error) {
    console.error('请求失败:', error);
    return {
      ok: false,
      status: 0,
      data: { message: '网络错误，请检查网络连接' }
    };
  }
}

/**
 * 封装常用HTTP方法
 */
const api = {
  get: (url) => request(url, { method: 'GET' }),

  post: (url, body) => request(url, {
    method: 'POST',
    body: JSON.stringify(body)
  }),

  put: (url, body) => request(url, {
    method: 'PUT',
    body: JSON.stringify(body)
  }),

  delete: (url) => request(url, { method: 'DELETE' }),

  upload: (url, formData) => {
    const token = localStorage.getItem('token');
    return fetch(url, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    }).then(r => r.json());
  },

  download: (url) => {
    const token = localStorage.getItem('token');
    return fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
  }
};
