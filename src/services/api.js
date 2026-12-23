const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('safeguard_admin_token') || 'dev-admin-token';
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.message || (typeof errorData.error === 'string' ? errorData.error : errorData.error?.message) || `API Error: ${response.status} ${response.statusText}`;
    throw new Error(message);
  }

  const json = await response.json();
  return json.data !== undefined ? json.data : json;
}

// Authentication
export const authApi = {
  login: async (credentials) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (data?.accessToken) {
      localStorage.setItem('safeguard_admin_token', data.accessToken);
    }
    return data;
  },
  logout: async () => {
    localStorage.removeItem('safeguard_admin_token');
    return request('/auth/logout', { method: 'POST' });
  },
  me: async () => {
    return request('/auth/me');
  },
};

// Dashboard API
export const dashboardApi = {
  getOverview: async () => {
    return request('/dashboard/overview');
  },
  getRecentViolations: async (limit = 4) => {
    return request(`/dashboard/recent-violations?limit=${limit}`);
  },
  getCameraStatus: async (limit = 5) => {
    return request(`/dashboard/camera-status?limit=${limit}`);
  },
};

// Employees API
export const employeeApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const data = await request(`/employees${query ? `?${query}` : ''}`);
    return Array.isArray(data) ? data : data.items || [];
  },
  getById: async (id) => {
    return request(`/employees/${id}`);
  },
  create: async (employee) => {
    return request('/employees', {
      method: 'POST',
      body: JSON.stringify(employee),
    });
  },
  update: async (id, data) => {
    return request(`/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  delete: async (id) => {
    return request(`/employees/${id}`, { method: 'DELETE' });
  },
  enrollFace: async (id, base64Image) => {
    return request(`/face/employees/${id}/face`, {
      method: 'POST',
      body: JSON.stringify({ image_base64: base64Image }),
    });
  },
};

// Cameras API
export const cameraApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const data = await request(`/cameras${query ? `?${query}` : ''}`);
    return Array.isArray(data) ? data : data.items || [];
  },
  getById: async (id) => {
    return request(`/cameras/${id}`);
  },
  create: async (camera) => {
    return request('/cameras', {
      method: 'POST',
      body: JSON.stringify(camera),
    });
  },
  update: async (id, data) => {
    return request(`/cameras/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  delete: async (id) => {
    return request(`/cameras/${id}`, { method: 'DELETE' });
  },
};

// Monitoring Sessions API
export const sessionApi = {
  start: async (cameraId) => {
    return request('/sessions/start', {
      method: 'POST',
      body: JSON.stringify({ camera_id: cameraId, mode: 'live' }),
    });
  },
  stop: async (sessionId) => {
    return request(`/sessions/${sessionId}/stop`, { method: 'POST' });
  },
};

// Violations API
export const violationApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const data = await request(`/violations${query ? `?${query}` : ''}`);
    return Array.isArray(data) ? data : data.items || [];
  },
  resolve: async (id) => {
    return request(`/violations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Resolved' }),
    });
  },
  delete: async (id) => {
    return request(`/violations/${id}`, { method: 'DELETE' });
  },
};

// Reports API
export const reportApi = {
  getOverview: async () => {
    return request('/reports');
  },
  exportPdf: async () => {
    return request('/reports/export/pdf');
  },
  exportExcel: async () => {
    return request('/reports/export/excel');
  },
};

// Notifications API
export const notificationApi = {
  getAll: async () => {
    const data = await request('/notifications');
    return Array.isArray(data) ? data : data.items || [];
  },
};

// Departments API
export const departmentApi = {
  getAll: async () => {
    const data = await request('/departments');
    return Array.isArray(data) ? data : data.items || [];
  },
  getById: async (id) => {
    return request(`/departments/${id}`);
  },
  create: async (department) => {
    return request('/departments', {
      method: 'POST',
      body: JSON.stringify(department),
    });
  },
  update: async (id, data) => {
    return request(`/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  delete: async (id) => {
    return request(`/departments/${id}`, { method: 'DELETE' });
  },
};

// Zones API
export const zoneApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const data = await request(`/zones${query ? `?${query}` : ''}`);
    return Array.isArray(data) ? data : data.items || [];
  },
  getById: async (id) => {
    return request(`/zones/${id}`);
  },
  getZonePpe: async (zoneId) => {
    const data = await request(`/zones/${zoneId}/ppe`);
    return Array.isArray(data) ? data : data.items || [];
  },
  create: async (zone) => {
    return request('/zones', {
      method: 'POST',
      body: JSON.stringify(zone),
    });
  },
  update: async (id, data) => {
    return request(`/zones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  delete: async (id) => {
    return request(`/zones/${id}`, { method: 'DELETE' });
  },
};

// PPE Master & Zone PPE Requirements API
export const ppeApi = {
  getAll: async () => {
    const data = await request('/ppe');
    return Array.isArray(data) ? data : data.items || [];
  },
  create: async (item) => {
    return request('/ppe', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },
  delete: async (id) => {
    return request(`/ppe/${id}`, { method: 'DELETE' });
  },
  updateZoneRequirements: async (zoneId, ppeItemIds) => {
    return request(`/ppe/zones/${zoneId}/requirements`, {
      method: 'PUT',
      body: JSON.stringify({
        ppe_item_ids: ppeItemIds.map((id) => ({
          ppe_item_id: typeof id === 'string' ? id : id.ppe_item_id,
          mandatory: true,
        })),
      }),
    });
  },
};

