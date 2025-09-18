import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

const apiService = {
  generateScript: async (formData) => {
    return api.post('/scripts/generate', formData);
  },

  regenerateScene: async (scriptId, sceneNumber, customPrompt) => {
    return api.post(`/scripts/regenerate/${scriptId}`, {
      sceneNumber,
      customPrompt
    });
  },

  editScript: async (scriptId, scenes) => {
    return api.put(`/scripts/${scriptId}/edit`, { scenes });
  },

  getScript: async (scriptId) => {
    return api.get(`/scripts/${scriptId}`);
  },

  uploadImage: async (formData) => {
    return api.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },

  uploadLogo: async (formData) => {
    return api.post('/upload/logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },

  uploadGuidelines: async (formData) => {
    return api.post('/upload/brand-guidelines', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },

  deleteUpload: async (fileName) => {
    return api.delete(`/upload/${fileName}`);
  },

  triggerVideoGeneration: async (data) => {
    return api.post('/webhook/trigger', data);
  },

  retryVideoGeneration: async (jobId) => {
    return api.post(`/webhook/retry/${jobId}`);
  },

  getJobStatus: async (jobId) => {
    return api.get(`/status/job/${jobId}`);
  },

  pollJobStatus: async (jobId) => {
    return api.get(`/status/job/${jobId}/poll`);
  },

  getDownloadLink: async (jobId) => {
    return api.get(`/status/download/${jobId}`);
  },

  listJobs: async (params = {}) => {
    return api.get('/status/jobs', { params });
  },

  getHealth: async () => {
    return api.get('/health');
  }
};

export default apiService;