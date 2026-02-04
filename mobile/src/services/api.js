import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Configure API base URL
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3000/api'  // Development
  : 'https://your-production-api.com/api';  // Production

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
      // Navigate to login (you'll need to implement this)
    }
    return Promise.reject(error);
  }
);

// ==================== Auth API ====================

export const authAPI = {
  register: async (username, password, email) => {
    const response = await api.post('/auth/register', { username, password, email });
    return response.data;
  },

  login: async (username, password) => {
    const response = await api.post('/auth/login', { username, password });
    if (response.data.token) {
      await AsyncStorage.setItem('authToken', response.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  logout: async () => {
    await AsyncStorage.removeItem('authToken');
    await AsyncStorage.removeItem('user');
  },

  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.data;
  },
};

// ==================== Word Bank API ====================

export const wordBankAPI = {
  createBank: async (bankName, description) => {
    const response = await api.post('/word-banks', { bankName, description });
    return response.data;
  },

  getBanks: async () => {
    const response = await api.get('/word-banks');
    return response.data;
  },

  getBank: async (bankId) => {
    const response = await api.get(`/word-banks/${bankId}`);
    return response.data;
  },

  deleteBank: async (bankId) => {
    const response = await api.delete(`/word-banks/${bankId}`);
    return response.data;
  },

  addWords: async (bankId, words) => {
    const response = await api.post(`/word-banks/${bankId}/words`, { words });
    return response.data;
  },

  importExcel: async (bankId, fileUri) => {
    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      name: 'words.xlsx',
    });

    const response = await api.post(`/word-banks/${bankId}/import`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  updateWord: async (wordId, wordData) => {
    const response = await api.put(`/words/${wordId}`, wordData);
    return response.data;
  },

  deleteWord: async (wordId) => {
    const response = await api.delete(`/words/${wordId}`);
    return response.data;
  },
};

// ==================== Quiz API ====================

export const quizAPI = {
  generateQuiz: async (params) => {
    const response = await api.post('/quiz/generate', params);
    return response.data;
  },

  submitAnswer: async (questionId, userAnswer) => {
    const response = await api.post('/quiz/answer', { questionId, userAnswer });
    return response.data;
  },

  completeSession: async (sessionId) => {
    const response = await api.post(`/quiz/sessions/${sessionId}/complete`);
    return response.data;
  },

  getHistory: async () => {
    const response = await api.get('/quiz/history');
    return response.data;
  },
};

export default api;
