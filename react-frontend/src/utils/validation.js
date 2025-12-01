// Form validation utilities
export const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

export const validatePassword = (password) => {
    if (!password || typeof password !== 'string') {
        return { isValid: false, requirements: {} };
    }
    
    const requirements = {
        minLength: password.length >= 6, // Reduced for compatibility with backend
        hasNumber: /\d/.test(password),
        hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
        hasUpperCase: /[A-Z]/.test(password),
        hasLowerCase: /[a-z]/.test(password)
    };
    
    const isValid = requirements.minLength; // Only require minimum length for now
    return { isValid, requirements };
};

export const validatePhone = (phone) => {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
};

export const validateFullName = (name) => {
    if (!name || typeof name !== 'string') return false;
    const trimmed = name.trim();
    return trimmed.length >= 2 && trimmed.length <= 100 && /^[a-zA-Z\s'-]+$/.test(trimmed);
};

export const validateRequired = (value) => {
    if (value === null || value === undefined) return false;
    return value.toString().trim().length > 0;
};

// Sanitize input to prevent XSS
export const sanitizeInput = (input) => {
    if (!input || typeof input !== 'string') return '';
    return input.replace(/<[^>]*>/g, '').trim();
};