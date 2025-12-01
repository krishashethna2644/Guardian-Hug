import axios from 'axios';
import { ENV } from '../config/env.js';

const API_BASE_URL = ENV.API_BASE_URL;

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: false,
    timeout: ENV.API_TIMEOUT,
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const userId = sessionStorage.getItem('userId');
        const userRole = sessionStorage.getItem('userRole');
        if (userId) {
            config.headers['X-User-Id'] = userId;
        }
        if (userRole) {
            config.headers['X-User-Role'] = userRole;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error);
        console.error('Response data:', error.response?.data);
        console.error('Validation errors:', error.response?.data?.errors);
        console.error('Response status:', error.response?.status);
        console.error('Request payload:', error.config?.data);
        
        if (error.response?.status === 401) {
            sessionStorage.removeItem('userId');
            sessionStorage.removeItem('userRole');
            sessionStorage.removeItem('twoFAEnabled');
            sessionStorage.removeItem('userEmail');
            sessionStorage.removeItem('userFullName');
        }
        
        // Enhanced error message
        let errorMessage = 'An error occurred';
        
        if (error.response?.data) {
            if (typeof error.response.data === 'string') {
                errorMessage = error.response.data;
            } else if (error.response.data.message) {
                errorMessage = error.response.data.message;
            } else if (error.response.data.title) {
                errorMessage = error.response.data.title;
            } else {
                errorMessage = `Server error: ${error.response.status}`;
            }
        } else if (error.message) {
            errorMessage = error.message;
        }
        
        // For 401 errors, show specific message
        if (error.response?.status === 401) {
            errorMessage = error.response.data || 'Invalid email, password, or role';
        }
        
        // Sanitize error message to prevent XSS
        errorMessage = errorMessage.replace(/<[^>]*>/g, '');
        
        return Promise.reject(errorMessage);
    }
);

// Auth API
export const authAPI = {
    login: (credentials) => api.post('/v1/users/login', credentials),
    adminLogin: (credentials) => api.post('/v1/users/login', credentials),
    register: (userData) => api.post('/v1/users/register', userData),
    logout: () => Promise.resolve(),
    requestOTP: (data) => api.post('/v1/passwordreset/request-otp', data),
    verifyOTP: (data) => api.post('/v1/passwordreset/verify-otp', data),
    setPassword: (data) => api.post('/v1/passwordreset/set-password', data),
    verifyLoginOTP: (data) => api.post('/v1/users/verify-login-otp', data),
};

// Users API
export const usersAPI = {
    getAll: () => api.get('/admin/users'),
    getNonAdmins: () => api.get('/admin/users/role/Owner').then(owners => 
        api.get('/admin/users/role/Beneficiary').then(beneficiaries => ({
            data: [...(owners.data || []), ...(beneficiaries.data || [])]
        }))
    ),
    getByRole: (role) => api.get(`/admin/users/role/${role}`),
    getProfile: (id) => usersAPI.getAll().then(response => {
        const users = response.data || [];
        const user = users.find(u => u.Id === id || u.id === id);
        return { data: user };
    }),
    updateProfile: (id, userData) => api.put(`/Owner/${id}/profile`, userData),
    changePassword: (id, passwordData) => api.put(`/users/${id}/password`, passwordData),
    toggle2FA: (id, enable) => api.post(`/v1/users/${id}/2fa?enable=${enable}`),
};

// Assets API
export const assetsAPI = {
    getByOwner: (ownerId) => api.get(`/Owner/${ownerId}/assets`),
    create: (ownerId, assetData) => api.post(`/Owner/${ownerId}/assets`, assetData),
    update: (id, assetData) => api.put(`/Owner/assets/${id}`, assetData, {
        headers: { 'X-User-Id': sessionStorage.getItem('userId') }
    }),
    delete: (id) => api.delete(`/Owner/assets/${id}`),
    uploadDocument: (ownerId, assetId, formData) => api.post(`/Owner/${ownerId}/assets/${assetId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
};

// Beneficiaries API
export const beneficiariesAPI = {
    getByOwner: (ownerId) => api.get(`/Owner/${ownerId}/beneficiaries`),
    create: (beneficiaryData) => api.post(`/Owner/${beneficiaryData.OwnerId}/beneficiaries`, beneficiaryData),
    update: (ownerId, id, beneficiaryData) => api.put(`/Owner/${ownerId}/beneficiaries/${id}`, beneficiaryData),
    delete: (ownerId, id) => api.delete(`/Owner/${ownerId}/beneficiaries/${id}`),
    getStatus: (beneficiaryId) => api.get(`/beneficiary/${beneficiaryId}/status`),
};

// Death Proofs API (Verifications)
export const verificationsAPI = {
    getPending: () => api.get('/admin/death-proofs/pending'),
    getDocuments: (deathProofId) => api.get(`/admin/death-proofs/${deathProofId}/documents`),
    approve: (id) => api.post(`/admin/death-proofs/${id}/approve`),
    reject: (id, reason) => api.post(`/admin/death-proofs/${id}/decline`, { reason }),
    submit: (proofData) => api.post('/deathproof/upload', proofData),
};

// Documents API
export const documentsAPI = {
    getByBeneficiary: (beneficiaryId) => api.get(`/beneficiary/${beneficiaryId}/assets`),
    upload: (formData) => api.post('/deathproof/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    uploadToGitHub: (formData) => api.post('/deathproof/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    download: (id) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
};

// Activity Logs API
export const activityAPI = {
    getAll: () => api.get('/admin/auditlogs'),
    getSuspicious: () => api.get('/admin/suspicious-activities'),
};

export default api;