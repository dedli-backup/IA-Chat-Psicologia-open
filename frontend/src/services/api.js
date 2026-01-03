import axios from 'axios';

// Automatically determine the API URL based on current environment
const getApiUrl = () => {
  // If running in development (localhost), use localhost backend
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:5000/api';
  }
  
  // If running in production, use the same host but port 5000
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;
  return `${protocol}//${hostname}:5000/api`;
};

const API_URL = getApiUrl();

// Crear instancia de axios
const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token automáticamente
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para manejar errores
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('❌ Error en API:', error.response?.data || error.message);
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Solo redirigir si no estamos ya en la página de login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Servicios de autenticación
export const authService = {
  login: async (email, password) => {
    try {
      console.log('🔄 Enviando petición de login:', { email });
      const response = await apiClient.post('/auth/login', { email, password });
      console.log('✅ Respuesta del servidor:', response.data);
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        console.log('💾 Token y usuario guardados en localStorage');
      }
      
      return response.data;
    } catch (error) {
      console.error('❌ Error en authService.login:', error.response?.data || error.message);
      throw error;
    }
  },

  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        return JSON.parse(userStr);
      }
      return null;
    } catch (error) {
      console.error('❌ Error al obtener usuario desde localStorage:', error);
      return null;
    }
  },

  logout: () => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      console.log('🔄 Tokens removidos del localStorage');
    } catch (error) {
      console.error('❌ Error al limpiar localStorage:', error);
    }
  }
};

const api = {
  // Auth endpoints
  login: async (email, password) => {
    console.log('🔐 Iniciando login con:', { email });
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (userData) => {
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  // User management endpoints
  getUsers: async (params = {}) => {
    const response = await apiClient.get('/users', { params });
    return response.data;
  },

  createUser: async (userData) => {
    const response = await apiClient.post('/users', userData);
    return response.data;
  },

  updateUser: async (id, userData) => {
    const response = await apiClient.put(`/users/${id}`, userData);
    return response.data;
  },

  deleteUser: async (id) => {
    const response = await apiClient.delete(`/users/${id}`);
    return response.data;
  },

  getUser: async (id) => {
    const response = await apiClient.get(`/users/${id}`);
    return response.data;
  },

  getUserTypes: async () => {
    const response = await apiClient.get('/users/tipos/disponibles');
    return response.data;
  },

  // Dependencias endpoints
  getDependencias: async (params = {}) => {
    const response = await apiClient.get('/dependencias', { params });
    return response.data;
  },

  createDependencia: async (dependenciaData) => {
    const response = await apiClient.post('/dependencias', dependenciaData);
    return response.data;
  },

  updateDependencia: async (id, dependenciaData) => {
    const response = await apiClient.put(`/dependencias/${id}`, dependenciaData);
    return response.data;
  },

  deleteDependencia: async (id) => {
    const response = await apiClient.delete(`/dependencias/${id}`);
    return response.data;
  },

  getDependencia: async (id) => {
    const response = await apiClient.get(`/dependencias/${id}`);
    return response.data;
  },

  getDependenciaTypes: async () => {
    const response = await apiClient.get('/dependencias/tipos/disponibles');
    return response.data;
  },

  // Agentes IA endpoints
  getAgentes: async () => {
    const response = await apiClient.get('/agentes');
    return response.data;
  },

  getAvailableModels: async () => {
    const response = await apiClient.get('/agentes/models');
    return response.data;
  },

  createAgente: async (agenteData) => {
    const response = await apiClient.post('/agentes', agenteData);
    return response.data;
  },

  uploadAgente: async (formData) => {
    const response = await apiClient.post('/agentes', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  updateAgente: async (id, agenteData) => {
    const response = await apiClient.put(`/agentes/${id}`, agenteData);
    return response.data;
  },

  updateAgenteWithFiles: async (id, formData) => {
    const response = await apiClient.put(`/agentes/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  deleteAgente: async (id) => {
    const response = await apiClient.delete(`/agentes/${id}`);
    return response.data;
  },

  assignAgenteToDependencias: async (agenteId, dependenciaIds) => {
    const response = await apiClient.post(`/agentes/${agenteId}/asignar`, {
      dependencia_ids: dependenciaIds
    });
    return response.data;
  },

  // Chat endpoints
  sendMessage: async (conversacion_id, message, files) => {
    if (files && files.length > 0) {
      // Use FormData when there are files
      const formData = new FormData();
      formData.append('message', message);
      formData.append('conversacion_id', conversacion_id);
      
      files.forEach((file, index) => {
        formData.append(`files`, file);
      });

      const response = await apiClient.post('/chat/send', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } else {
      // Use JSON when there are no files
      const response = await apiClient.post('/chat/send', {
        message,
        conversacion_id
      });
      return response.data;
    }
  },

  getConversaciones: async (params = {}) => {
    const response = await apiClient.get('/conversaciones', { params });
    return response.data;
  },

  getConversacion: async (conversacionId) => {
    const response = await apiClient.get(`/conversaciones/${conversacionId}`);
    return response.data;
  },

  createConversacion: async (conversacionData) => {
    const response = await apiClient.post('/conversaciones', conversacionData);
    return response.data;
  },

  deleteConversacion: async (conversacionId) => {
    const response = await apiClient.delete(`/conversaciones/${conversacionId}`);
    return response.data;
  },

  // Token usage endpoints
  getTokenUsage: async () => {
    const response = await apiClient.get('/tokens/usage');
    return response.data;
  },

  getTokenUsageStats: async (params = {}) => {
    const response = await apiClient.get('/tokens/usage/stats', { params });
    return response.data;
  },

  getAllUsersTokenUsage: async () => {
    const response = await apiClient.get('/users/all/token-usage');
    return response.data;
  },

  updateUserTokenLimits: async (userId, limits) => {
    const response = await apiClient.put(`/users/${userId}/token-limits`, limits);
    return response.data;
  },

  // Admin chat viewing endpoints
  getUserConversaciones: async (userId, params = {}) => {
    const response = await apiClient.get(`/admin/users/${userId}/conversaciones`, { params });
    return response.data;
  },

  getUserConversacion: async (userId, conversacionId) => {
    const response = await apiClient.get(`/admin/users/${userId}/conversaciones/${conversacionId}`);
    return response.data;
  },

  // Password reset endpoints (Sistema anterior - compatibilidad)
  requestPasswordReset: async (email, motivo) => {
    const response = await apiClient.post('/password-reset/request', { email, motivo });
    return response.data;
  },

  // Password reset endpoints (Nuevo sistema automático)
  sendResetEmail: async (email) => {
    const response = await apiClient.post('/password-reset/send-email', { email });
    return response.data;
  },

  verifyResetToken: async (token) => {
    const response = await apiClient.get(`/password-reset/verify-token/${token}`);
    return response.data;
  },

  changePassword: async (token, new_password, confirm_password) => {
    const response = await apiClient.post('/password-reset/change-password', {
      token,
      new_password,
      confirm_password
    });
    return response.data;
  },

  // Admin endpoints (Sistema anterior)
  getPendingResetRequests: async () => {
    const response = await apiClient.get('/password-reset/pending');
    return response.data;
  },

  getAllResetRequests: async (params = {}) => {
    const response = await apiClient.get('/password-reset/all', { params });
    return response.data;
  },

  processResetRequest: async (id, accion, nueva_password, respuesta_admin) => {
    const response = await apiClient.post(`/password-reset/process/${id}`, {
      accion,
      nueva_password,
      respuesta_admin
    });
    return response.data;
  },

  getResetRequestStats: async () => {
    const response = await apiClient.get('/password-reset/stats');
    return response.data;
  }
};

// Named service exports for component imports
export const userService = {
  getUsers: api.getUsers,
  createUser: api.createUser,
  updateUser: api.updateUser,
  deleteUser: api.deleteUser,
  getUser: api.getUser,
  getUserById: api.getUser,  // Alias para compatibilidad con EditUser.jsx
  getUserTypes: api.getUserTypes,
  getTiposUsuario: api.getUserTypes  // Alias para compatibilidad
};

export const dependenciaService = {
  getDependencias: api.getDependencias,
  createDependencia: api.createDependencia,
  updateDependencia: api.updateDependencia,
  deleteDependencia: api.deleteDependencia,
  getDependencia: api.getDependencia,
  getDependenciaById: api.getDependencia,  // Alias para compatibilidad con EditDependencia.jsx
  getDependenciaTypes: api.getDependenciaTypes,
  getTiposDependencia: api.getDependenciaTypes  // Alias para compatibilidad con EditDependencia.jsx
};

export const agentService = {
  getAgentes: api.getAgentes,
  getAvailableModels: api.getAvailableModels,
  createAgente: api.createAgente,
  uploadAgente: api.uploadAgente,
  updateAgente: api.updateAgente,
  updateAgenteWithFiles: api.updateAgenteWithFiles,
  deleteAgente: api.deleteAgente,
  assignAgenteToDependencias: api.assignAgenteToDependencias
};

export const chatService = {
  sendMessage: api.sendMessage,
  getAgentesDisponibles: api.getAgentes  // Alias para compatibilidad con Chat.jsx
};

export const conversacionService = {
  getConversaciones: api.getConversaciones,
  getConversacion: api.getConversacion,
  createConversacion: api.createConversacion,
  deleteConversacion: api.deleteConversacion,
  getUserConversaciones: api.getUserConversaciones,
  getUserConversacion: api.getUserConversacion
};

export const tokenService = {
  getTokenUsage: api.getTokenUsage,
  getTokenUsageStats: api.getTokenUsageStats,
  getAllUsersTokenUsage: api.getAllUsersTokenUsage,
  updateUserTokenLimits: api.updateUserTokenLimits
};

export const passwordResetService = {
  requestPasswordReset: api.requestPasswordReset,
  sendResetEmail: api.sendResetEmail,
  verifyResetToken: api.verifyResetToken,
  changePassword: api.changePassword,
  getPendingResetRequests: api.getPendingResetRequests,
  getAllResetRequests: api.getAllResetRequests,
  processResetRequest: api.processResetRequest,
  getResetRequestStats: api.getResetRequestStats
};

export default api;
