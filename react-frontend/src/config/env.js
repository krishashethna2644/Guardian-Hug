// Environment variable validation
const requiredEnvVars = [
    'VITE_API_BASE_URL'
];

const validateEnv = () => {
    const missing = requiredEnvVars.filter(varName => !import.meta.env[varName]);
    
    if (missing.length > 0) {
        console.warn('Missing environment variables:', missing);
    }
    
    return {
        API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5005/api',
        API_TIMEOUT: parseInt(import.meta.env.VITE_API_TIMEOUT) || 10000
    };
};

export const ENV = validateEnv();