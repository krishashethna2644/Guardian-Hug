import React, { useState } from 'react';
import { Eye, EyeOff } from 'react-feather';
import { validateRequired, sanitizeInput } from '../utils/validation';
import { authAPI } from '../services/api';
import LoadingSpinner from './LoadingSpinner';

function FirstTimeLogin({ onComplete, onBack }) {
    const [step, setStep] = useState(1); // 1: Request OTP, 2: Verify OTP, 3: Set Password
    const [formData, setFormData] = useState({
        emailOrPhone: '',
        otpCode: '',
        password: '',
        confirmPassword: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [userId, setUserId] = useState('');

    const handleRequestOTP = async (e) => {
        e.preventDefault();
        if (!validateRequired(formData.emailOrPhone)) {
            setError('Email address is required');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await authAPI.requestOTP({ emailOrPhone: formData.emailOrPhone.trim() });
            setStep(2);
        } catch (err) {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        if (!validateRequired(formData.otpCode)) {
            setError('OTP code is required');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await authAPI.verifyOTP({ 
                emailOrPhone: formData.emailOrPhone.trim(),
                code: formData.otpCode.trim()
            });
            
            const data = response.data || response;
            setUserId(data.userId);
            if (data.canSetPassword) {
                setStep(3);
            } else {
                setError('Password already set. Please use regular login.');
            }
        } catch (err) {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSetPassword = async (e) => {
        e.preventDefault();
        
        if (!validateRequired(formData.password) || !validateRequired(formData.confirmPassword)) {
            setError('Both password fields are required');
            return;
        }

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await authAPI.setPassword({ 
                userId: userId,
                password: formData.password
            });
            
            // Store user data in session storage
            sessionStorage.setItem('userId', userId);
            sessionStorage.setItem('userRole', 'Beneficiary');
            sessionStorage.setItem('userEmail', formData.emailOrPhone);
            sessionStorage.setItem('userFullName', 'Beneficiary User');
            
            const userData = {
                Id: userId,
                Role: 'Beneficiary',
                Email: formData.emailOrPhone,
                FullName: 'Beneficiary User'
            };
            
            onComplete(userData);
        } catch (err) {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: sanitizeInput(value)
        }));
        setError('');
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8">
                <div className="text-center">
                    <img src="/logo.png" alt="GuardianHug" className="mx-auto h-16 w-auto" />
                    <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                        {step === 1 && 'First time here?'}
                        {step === 2 && 'Verify your identity'}
                        {step === 3 && 'Set your password'}
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        {step === 1 && 'Enter your email address to get started'}
                        {step === 2 && 'Enter the verification code sent to you'}
                        {step === 3 && 'Create a secure password for your account'}
                    </p>
                </div>

                <div className="bg-white rounded-lg shadow-md p-8">
                    {error && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                            {error}
                        </div>
                    )}

                    {step === 1 && (
                        <form onSubmit={handleRequestOTP} className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-2">Email Address</label>
                                <input
                                    type="email"
                                    name="emailOrPhone"
                                    value={formData.emailOrPhone}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Enter your email address"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md transition duration-200 disabled:opacity-50 flex items-center justify-center"
                            >
                                {loading && <LoadingSpinner size="sm" />}
                                <span className={loading ? 'ml-2' : ''}>
                                    {loading ? 'Sending...' : 'Send Verification Code'}
                                </span>
                            </button>
                        </form>
                    )}

                    {step === 2 && (
                        <form onSubmit={handleVerifyOTP} className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-2">Verification Code</label>
                                <input
                                    type="text"
                                    name="otpCode"
                                    value={formData.otpCode}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-center text-lg tracking-widest"
                                    placeholder="000000"
                                    maxLength="6"
                                    required
                                />
                                <p className="mt-1 text-sm text-gray-500">
                                    Code sent to {formData.emailOrPhone}
                                </p>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md transition duration-200 disabled:opacity-50 flex items-center justify-center"
                            >
                                {loading && <LoadingSpinner size="sm" />}
                                <span className={loading ? 'ml-2' : ''}>
                                    {loading ? 'Verifying...' : 'Verify Code'}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="w-full text-blue-600 hover:text-blue-800 py-2"
                            >
                                Back to email/phone entry
                            </button>
                        </form>
                    )}

                    {step === 3 && (
                        <form onSubmit={handleSetPassword} className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-2">New Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md pr-10 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                        placeholder="Enter your password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-2">Confirm Password</label>
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Confirm your password"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md transition duration-200 disabled:opacity-50 flex items-center justify-center"
                            >
                                {loading && <LoadingSpinner size="sm" />}
                                <span className={loading ? 'ml-2' : ''}>
                                    {loading ? 'Setting Password...' : 'Set Password'}
                                </span>
                            </button>
                        </form>
                    )}

                    <div className="mt-6 text-center">
                        <button
                            onClick={onBack}
                            className="text-gray-600 hover:text-gray-800 text-sm"
                        >
                            Back to login
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default FirstTimeLogin;