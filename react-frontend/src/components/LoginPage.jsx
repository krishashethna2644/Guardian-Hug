import React, { useState } from 'react';
import { Eye, EyeOff, LogIn } from 'react-feather';
import { authAPI } from '../services/api';
import { useApiMutation } from '../hooks/useApi';
import { validateEmail, validateRequired } from '../utils/validation';
import SuccessNotification from './SuccessNotification';
import LoadingSpinner from './LoadingSpinner';

function LoginPage({ onLogin, setCurrentPage }) {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        role: ''
    });

    const [showPassword, setShowPassword] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [showSuccess, setShowSuccess] = useState(false);
    const [showOTPModal, setShowOTPModal] = useState(false);
    const [otpCode, setOtpCode] = useState('');
    const [pendingLogin, setPendingLogin] = useState(null);
    const { mutate: login, loading, error } = useApiMutation();
    const { mutate: verifyOTP, loading: otpLoading, error: otpError } = useApiMutation();

    const validateForm = () => {
        const errors = {};
        
        if (!validateRequired(formData.email)) {
            errors.email = 'Email is required';
        } else if (!validateEmail(formData.email)) {
            errors.email = 'Please enter a valid email address';
        }
        
        if (!validateRequired(formData.password)) {
            errors.password = 'Password is required';
        }
        
        if (!validateRequired(formData.role)) {
            errors.role = 'Account type is required';
        }
        
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) {
            setTouched({ email: true, password: true, role: true });
            return;
        }
        
        try {
            const response = await login(() => authAPI.login({
                Email: formData.email,
                Password: formData.password,
                Role: formData.role
            }));
            
            const loginData = response.data || response;
            
            // Check if 2FA is required
            if (loginData.RequireOTP || loginData.requireOTP) {
                setPendingLogin(loginData);
                setShowOTPModal(true);
                return;
            }
            
            // Show success notification
            setShowSuccess(true);
            
            // Navigate to dashboard immediately
            setTimeout(() => {
                console.log('Login data being passed:', loginData);
                onLogin(loginData);
            }, 500);
        } catch (err) {
            console.error('Login failed:', err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        
        // Clear validation error when user starts typing
        if (validationErrors[name]) {
            setValidationErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));
        
        // Validate field on blur
        const errors = { ...validationErrors };
        
        if (name === 'email') {
            if (!validateRequired(formData.email)) {
                errors.email = 'Email is required';
            } else if (!validateEmail(formData.email)) {
                errors.email = 'Please enter a valid email address';
            } else {
                errors.email = '';
            }
        }
        
        if (name === 'password') {
            if (!validateRequired(formData.password)) {
                errors.password = 'Password is required';
            } else {
                errors.password = '';
            }
        }
        
        if (name === 'role') {
            if (!validateRequired(formData.role)) {
                errors.role = 'Account type is required';
            } else {
                errors.role = '';
            }
        }
        
        setValidationErrors(errors);
    };

    const handleOTPSubmit = async (e) => {
        e.preventDefault();
        
        if (!otpCode.trim()) {
            return;
        }
        
        try {
            const response = await verifyOTP(() => authAPI.verifyLoginOTP({
                UserId: pendingLogin.userId,
                Code: otpCode
            }));
            
            const loginData = response.data || response;
            
            // Show success notification
            setShowSuccess(true);
            setShowOTPModal(false);
            
            // Navigate to dashboard
            setTimeout(() => {
                onLogin(loginData);
            }, 500);
        } catch (err) {
            console.error('OTP verification failed:', err);
        }
    };

    const handleOTPClose = () => {
        setShowOTPModal(false);
        setOtpCode('');
        setPendingLogin(null);
    };

    return (
        <>
            {showSuccess && (
                <SuccessNotification
                    message="Login successful! Redirecting to dashboard..."
                    onClose={() => setShowSuccess(false)}
                />
            )}
            <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <div className="flex justify-center mb-6">
                    <img 
                        src="/logo.png" 
                        alt="GuardianHug Logo" 
                        className="h-16 w-auto"
                    />
                </div>
                <h2 className="text-center text-3xl font-extrabold text-gray-900">
                    Sign in to your account
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Or{' '}
                    <button
                        onClick={() => setCurrentPage('register')}
                        className="font-medium text-blue-600 hover:text-blue-500"
                    >
                        create a new account
                    </button>
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                                {error}
                            </div>
                        )}

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                Email address
                            </label>
                            <div className="mt-1">
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`appearance-none block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                                        touched.email && validationErrors.email ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                />
                                {touched.email && validationErrors.email && (
                                    <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <div className="mt-1 relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`appearance-none block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 pr-10 ${
                                        touched.password && validationErrors.password ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                />
                                <button
                                    type="button"
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-500"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" aria-hidden="true" />
                                    ) : (
                                        <Eye className="h-5 w-5" aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                            {touched.password && validationErrors.password && (
                                <p className="mt-1 text-sm text-red-600">{validationErrors.password}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                                Account Type *
                            </label>
                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                required
                                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 rounded-md"
                            >
                                <option value="">Select Account Type</option>
                                <option value="Owner">Asset Owner</option>
                                <option value="Beneficiary">Beneficiary</option>
                                <option value="Admin">Admin</option>
                            </select>
                            {touched.role && validationErrors.role && (
                                <p className="mt-1 text-sm text-red-600">{validationErrors.role}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <input
                                    id="remember-me"
                                    name="remember-me"
                                    type="checkbox"
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                />
                                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                                    Remember me
                                </label>
                            </div>

                            <div className="text-sm">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage('first-time-login')}
                                    className="font-medium text-blue-600 hover:text-blue-500"
                                >
                                    Forgot password?
                                </button>
                            </div>
                        </div>

                        <div className="text-center">
                            <button
                                type="button"
                                onClick={() => setCurrentPage('first-time-login')}
                                className="text-sm text-blue-600 hover:text-blue-500"
                            >
                                First time here? Set password
                            </button>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading || Object.values(validationErrors).some(error => error)}
                                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                            >
                                {loading ? <LoadingSpinner size="sm" /> : <LogIn className="h-5 w-5 mr-2" />}
                                {loading ? 'Signing in...' : 'Sign in'}
                            </button>
                        </div>
                    </form>

                    {/* OTP Modal */}
                    {showOTPModal && (
                        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                                <div className="mt-3 text-center">
                                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                                        Two-Factor Authentication
                                    </h3>
                                    <p className="text-sm text-gray-600 mb-4">
                                        We've sent a verification code to your email address.
                                    </p>
                                    
                                    {otpError && (
                                        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-4">
                                            {otpError}
                                        </div>
                                    )}
                                    
                                    <form onSubmit={handleOTPSubmit}>
                                        <input
                                            type="text"
                                            placeholder="Enter 6-digit code"
                                            value={otpCode}
                                            onChange={(e) => setOtpCode(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 mb-4"
                                            maxLength="6"
                                            autoFocus
                                        />
                                        
                                        <div className="flex gap-3">
                                            <button
                                                type="button"
                                                onClick={handleOTPClose}
                                                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={otpLoading || !otpCode.trim()}
                                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                                            >
                                                {otpLoading ? 'Verifying...' : 'Verify'}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="mt-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white text-gray-500">Or continue with</span>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                            >
                                Google
                            </button>
                            <button
                                type="button"
                                className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                            >
                                Microsoft
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        </>
    );
}

export default LoginPage;