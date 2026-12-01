import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/admin';

const adminApi = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// Interceptor to inject JWT token
adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('qissa_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const loginAdmin = async (credentials) => {
  const res = await adminApi.post('/auth/login', credentials);
  return res.data;
};

export const getMe = async () => {
  const res = await adminApi.get('/auth/me');
  return res.data.admin;
};

// Dashboard
export const getDashboardStats = async () => {
  const res = await adminApi.get('/dashboard');
  return res.data.data;
};

// Menu Management
export const getAdminMenuItems = async () => {
  const res = await adminApi.get('/menu');
  return res.data.data;
};

export const createMenuItem = async (data) => {
  const res = await adminApi.post('/menu', data);
  return res.data.data;
};

export const updateMenuItem = async (id, data) => {
  const res = await adminApi.put(`/menu/${id}`, data);
  return res.data.data;
};

export const deleteMenuItem = async (id) => {
  const res = await adminApi.delete(`/menu/${id}`);
  return res.data;
};

// Image Uploads & Automatic Arabic Translation
export const uploadDishImage = async (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('image', file);
  const res = await adminApi.post('/upload-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return res.data;
};

export const uploadMultipleDishImages = async (files, onUploadProgress) => {
  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append('images', file);
  });
  const res = await adminApi.post('/upload-images', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return res.data;
};

export const translateDishName = async (text) => {
  const res = await adminApi.post('/translate', { text });
  return res.data;
};

// Categories
export const getAdminCategories = async () => {
  const res = await adminApi.get('/categories');
  return res.data.data;
};

export const createCategory = async (data) => {
  const res = await adminApi.post('/categories', data);
  return res.data.data;
};

export const updateCategory = async (id, data) => {
  const res = await adminApi.put(`/categories/${id}`, data);
  return res.data.data;
};

export const deleteCategory = async (id) => {
  const res = await adminApi.delete(`/categories/${id}`);
  return res.data;
};

export const getCategoryDishes = async (categoryId) => {
  const res = await adminApi.get(`/categories/${categoryId}/dishes`);
  return res.data.data;
};

export const reorderCategories = async (items) => {
  const res = await adminApi.put('/categories/reorder', { items });
  return res.data;
};

// Tables & QR
export const getAdminTables = async () => {
  const res = await adminApi.get('/tables');
  return res.data.data;
};

export const createTable = async (data) => {
  const res = await adminApi.post('/tables', data);
  return res.data.data;
};

export const updateTable = async (id, data) => {
  const res = await adminApi.put(`/tables/${id}`, data);
  return res.data.data;
};

export const regenerateTableQR = async (id) => {
  const res = await adminApi.post(`/tables/${id}/regenerate-qr`);
  return res.data;
};

export const refreshTableQRImage = async (id) => {
  const res = await adminApi.post(`/tables/${id}/refresh-qr`);
  return res.data;
};

export const syncAllTableQRs = async () => {
  const res = await adminApi.post('/tables/sync-public-urls');
  return res.data;
};

export const deleteTable = async (id) => {
  const res = await adminApi.delete(`/tables/${id}`);
  return res.data;
};

// Specials
export const getAdminSpecials = async () => {
  const res = await adminApi.get('/specials');
  return res.data.data;
};

export const createSpecial = async (data) => {
  const res = await adminApi.post('/specials', data);
  return res.data.data;
};

export const updateSpecial = async (id, data) => {
  const res = await adminApi.put(`/specials/${id}`, data);
  return res.data.data;
};

export const deleteSpecial = async (id) => {
  const res = await adminApi.delete(`/specials/${id}`);
  return res.data;
};

// Settings
export const getAdminSettings = async () => {
  const res = await adminApi.get('/settings');
  return res.data.data;
};

export const updateAdminSettings = async (data) => {
  const res = await adminApi.put('/settings', data);
  return res.data.data;
};

// Ratings Management
export const getAdminRatingStats = async () => {
  const res = await adminApi.get('/ratings/stats');
  return res.data.data;
};

export const getAdminRatings = async (page = 1, limit = 20) => {
  const res = await adminApi.get(`/ratings?page=${page}&limit=${limit}`);
  return res.data;
};

export const updateAdminRatingSettings = async (data) => {
  const res = await adminApi.put('/ratings/settings', data);
  return res.data;
};

// ── Analytics & Reports ──────────────────────────────────────

export const getAnalyticsOverview = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/overview?range=${range}`);
  return res.data.data;
};

export const getAnalyticsMenuViewsOverTime = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/menu-views-over-time?range=${range}`);
  return res.data.data;
};

export const getAnalyticsPopularDishes = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/popular-dishes?range=${range}`);
  return res.data.data;
};

export const getAnalyticsPopularCategories = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/popular-categories?range=${range}`);
  return res.data.data;
};

export const getAnalyticsQrScansByTable = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/qr-scans-by-table?range=${range}`);
  return res.data.data;
};

export const getAnalyticsSearchTrends = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/search-trends?range=${range}`);
  return res.data.data;
};

export const getAnalyticsAiUsage = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/ai-usage?range=${range}`);
  return res.data.data;
};

export const getAnalyticsEngagement = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/engagement?range=${range}`);
  return res.data.data;
};

// Detailed Reports
export const getAnalyticsReportPopularDishes = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/reports/popular-dishes?range=${range}`);
  return res.data.data;
};

export const getAnalyticsReportCategoryPerformance = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/reports/category-performance?range=${range}`);
  return res.data.data;
};

export const getAnalyticsReportTableQrScans = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/reports/table-qr-scans?range=${range}`);
  return res.data.data;
};

export const getAnalyticsReportSearchKeywords = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/reports/search-keywords?range=${range}`);
  return res.data.data;
};

export const getAnalyticsReportAiInteractions = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/reports/ai-interactions?range=${range}`);
  return res.data.data;
};

export const getAnalyticsReportCustomerEngagement = async (range = '30d') => {
  const res = await adminApi.get(`/analytics/reports/customer-engagement?range=${range}`);
  return res.data.data;
};

// ── AI Assistant Management ─────────────────────────────────────

export const getAiAssistantSettings = async () => {
  const res = await adminApi.get('/ai-assistant/settings');
  return res.data.data;
};

export const updateAiAssistantSettings = async (data) => {
  const res = await adminApi.put('/ai-assistant/settings', data);
  return res.data.data;
};

export const getAiAssistantQuickQuestions = async () => {
  const res = await adminApi.get('/ai-assistant/quick-questions');
  return res.data.data;
};

export const createAiAssistantQuickQuestion = async (data) => {
  const res = await adminApi.post('/ai-assistant/quick-questions', data);
  return res.data.data;
};

export const updateAiAssistantQuickQuestion = async (id, data) => {
  const res = await adminApi.put(`/ai-assistant/quick-questions/${id}`, data);
  return res.data.data;
};

export const deleteAiAssistantQuickQuestion = async (id) => {
  const res = await adminApi.delete(`/ai-assistant/quick-questions/${id}`);
  return res.data;
};

export const reorderAiAssistantQuickQuestions = async (ids) => {
  const res = await adminApi.put('/ai-assistant/quick-questions/reorder', { ids });
  return res.data.data;
};

export const getAiAssistantAnalytics = async (range = '30d') => {
  const res = await adminApi.get(`/ai-assistant/analytics?range=${range}`);
  return res.data.data;
};

// ── Customer Feedback Management ──────────────────────────────

export const getFeedbackStats = async () => {
  const res = await adminApi.get('/feedback/stats');
  return res.data.data;
};

export const getAdminFeedback = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const res = await adminApi.get(`/feedback?${queryString}`);
  return res.data;
};

export const getFeedbackById = async (id) => {
  const res = await adminApi.get(`/feedback/${id}`);
  return res.data.data;
};

export const updateFeedbackStatus = async (id, status, note) => {
  const res = await adminApi.put(`/feedback/${id}/status`, { status, note });
  return res.data.data;
};

export const addFeedbackNote = async (id, note) => {
  const res = await adminApi.post(`/feedback/${id}/notes`, { note });
  return res.data.data;
};

// ── Activity History Management ──────────────────────────────

export const getActivityStats = async () => {
  const res = await adminApi.get('/activity/stats');
  return res.data.data;
};

export const getAdminActivity = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const res = await adminApi.get(`/activity?${queryString}`);
  return res.data;
};

export const getActivityById = async (id) => {
  const res = await adminApi.get(`/activity/${id}`);
  return res.data.data;
};

export const exportActivityCSV = async () => {
  const res = await adminApi.get('/activity/export', {
    responseType: 'blob',
  });
  return res.data;
};

export const exportActivityPDF = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const res = await adminApi.get(`/activity/export/pdf?${queryString}`, {
    responseType: 'blob',
  });
  return res.data;
};

export default adminApi;
