import React, { useState } from 'react';
import { Eye, EyeOff, Check, X } from 'react-feather';
import { authAPI } from '../services/api';
import { useApiMutation } from '../hooks/useApi';
import { validateEmail, validatePassword, validatePhone, validateFullName, validateRequired, sanitizeInput } from '../utils/validation';
import SuccessNotification from './SuccessNotification';
import LoadingSpinner from './LoadingSpinner';

function RegisterPage({ setCurrentPage, onRegisterSuccess }) {
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
        role: 'owner',
        isActive: true,
        is2faEnabled: true,
        acceptTerms: false
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [showSuccess, setShowSuccess] = useState(false);
    const { mutate: register, loading, error } = useApiMutation();

    const passwordRequirements = [
        { label: 'At least 6 characters', test: pwd => pwd.length >= 6 },
        { label: 'Contains a number', test: pwd => /\d/.test(pwd) },
        { label: 'Contains a special character', test: pwd => /[!@#$%^&*]/.test(pwd) },
        { label: 'Contains uppercase letter', test: pwd => /[A-Z]/.test(pwd) },
        { label: 'Contains lowercase letter', test: pwd => /[a-z]/.test(pwd) }
    ];

    const validateForm = () => {
        const errors = {};
        
        if (!validateRequired(formData.fullName)) {
            errors.fullName = 'Full name is required';
        } else if (!validateFullName(formData.fullName)) {
            errors.fullName = 'Please enter a valid full name (letters and spaces only)';
        }
        
        if (!validateRequired(formData.email)) {
            errors.email = 'Email is required';
        } else if (!validateEmail(formData.email)) {
            errors.email = 'Please enter a valid email address';
        }
        
        if (!validateRequired(formData.password)) {
            errors.password = 'Password is required';
        } else {
            const passwordValidation = validatePassword(formData.password);
            if (!passwordValidation.isValid) {
                errors.password = 'Password does not meet requirements';
            }
        }
        
        if (!validateRequired(formData.confirmPassword)) {
            errors.confirmPassword = 'Please confirm your password';
        } else if (formData.password !== formData.confirmPassword) {
            errors.confirmPassword = 'Passwords do not match';
        }
        
        if (!validateRequired(formData.phone)) {
            errors.phone = 'Phone number is required';
        } else if (!validatePhone(formData.phone)) {
            errors.phone = 'Please enter a valid phone number';
        }
        
        if (!formData.acceptTerms) {
            errors.acceptTerms = 'You must accept the terms and conditions';
        }
        
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Mark all fields as touched
        setTouched({
            fullName: true,
            email: true,
            password: true,
            confirmPassword: true,
            phone: true,
            acceptTerms: true
        });
        
        if (!validateForm()) {
            return;
        }
        
        try {
            const response = await register(() => authAPI.register({
                Id: '',
                FullName: formData.fullName,
                Email: formData.email,
                PasswordHash: formData.password,
                PhoneNumber: formData.phone,
                Role: formData.role.charAt(0).toUpperCase() + formData.role.slice(1),
                TwoFAEnabled: formData.is2faEnabled,
                IsActive: formData.role === 'beneficiary' ? 'Dormant' : 'Active'
            }));
            
            // Show success notification
            setShowSuccess(true);
            
            // Redirect to login page after a short delay
            setTimeout(() => {
                setCurrentPage('login');
            }, 2000);
        } catch (err) {
            console.error('Registration failed:', err);
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        const sanitizedValue = type === 'checkbox' ? checked : sanitizeInput(value);
        setFormData(prev => ({
            ...prev,
            [name]: sanitizedValue
        }));
        
        // Clear validation error when user starts typing
        if (validationErrors[name]) {
            setValidationErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
        
        // Clear confirm password error if passwords now match
        if (name === 'password' && formData.confirmPassword && value === formData.confirmPassword) {
            setValidationErrors(prev => ({
                ...prev,
                confirmPassword: ''
            }));
        }
        
        if (name === 'confirmPassword' && value === formData.password) {
            setValidationErrors(prev => ({
                ...prev,
                confirmPassword: ''
            }));
        }
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));
        
        // Validate field on blur
        const errors = { ...validationErrors };
        
        switch (name) {
            case 'fullName':
                if (!validateRequired(formData.fullName)) {
                    errors.fullName = 'Full name is required';
                } else if (!validateFullName(formData.fullName)) {
                    errors.fullName = 'Please enter a valid full name (letters and spaces only)';
                } else {
                    errors.fullName = '';
                }
                break;
            case 'email':
                if (!validateRequired(formData.email)) {
                    errors.email = 'Email is required';
                } else if (!validateEmail(formData.email)) {
                    errors.email = 'Please enter a valid email address';
                } else {
                    errors.email = '';
                }
                break;
            case 'password':
                if (!validateRequired(formData.password)) {
                    errors.password = 'Password is required';
                } else {
                    const passwordValidation = validatePassword(formData.password);
                    if (!passwordValidation.isValid) {
                        errors.password = 'Password does not meet requirements';
                    } else {
                        errors.password = '';
                    }
                }
                break;
            case 'confirmPassword':
                if (!validateRequired(formData.confirmPassword)) {
                    errors.confirmPassword = 'Please confirm your password';
                } else if (formData.password !== formData.confirmPassword) {
                    errors.confirmPassword = 'Passwords do not match';
                } else {
                    errors.confirmPassword = '';
                }
                break;
            case 'phone':
                if (!validateRequired(formData.phone)) {
                    errors.phone = 'Phone number is required';
                } else if (!validatePhone(formData.phone)) {
                    errors.phone = 'Please enter a valid phone number';
                } else {
                    errors.phone = '';
                }
                break;
        }
        
        setValidationErrors(errors);
    };

    return (
        <>
            {showSuccess && (
                <SuccessNotification
                    message="Account created successfully! Redirecting to login..."
                    onClose={() => setShowSuccess(false)}
                />
            )}
            <div className="container mx-auto px-4 py-8">
            <div className="max-w-md mx-auto">
                <div className="flex justify-center mb-8">
                    <img 
                        src="/logo.png" 
                        alt="GuardianHug Logo" 
                        className="h-16 w-auto"
                    />
                </div>
                <div className="bg-white rounded-lg shadow-md p-8">
                    <h1 className="text-2xl font-bold text-center mb-6">Create Your Account</h1>
                    
                    <form className="space-y-4" onSubmit={handleSubmit}>
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                                {error}
                            </div>
                        )}
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-gray-700 mb-1">Full Name</label>
                                <input 
                                    type="text" 
                                    name="fullName"
                                    value={formData.fullName}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`w-full px-3 py-2 border rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 ${
                                        touched.fullName && validationErrors.fullName ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="Enter your full name"
                                    required
                                />
                                {touched.fullName && validationErrors.fullName && (
                                    <p className="mt-1 text-sm text-red-600">{validationErrors.fullName}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Email</label>
                                <input 
                                    type="email" 
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`w-full px-3 py-2 border rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 ${
                                        touched.email && validationErrors.email ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="Enter your email"
                                    required
                                />
                                {touched.email && validationErrors.email && (
                                    <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-gray-700 mb-1">Password</label>
                                <div className="relative">
                                    <input 
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={`w-full px-3 py-2 border rounded-md pr-10 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 ${
                                            touched.password && validationErrors.password ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                        placeholder="Choose a password"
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
                                {touched.password && validationErrors.password && (
                                    <p className="mt-1 text-sm text-red-600">{validationErrors.password}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Confirm Password</label>
                                <div className="relative">
                                    <input 
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={`w-full px-3 py-2 border rounded-md pr-10 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 ${
                                            touched.confirmPassword && validationErrors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                        placeholder="Confirm your password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {touched.confirmPassword && validationErrors.confirmPassword && (
                                    <p className="mt-1 text-sm text-red-600">{validationErrors.confirmPassword}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-gray-700 mb-1">Phone Number</label>
                                <input 
                                    type="tel" 
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`w-full px-3 py-2 border rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 ${
                                        touched.phone && validationErrors.phone ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="Enter your phone number"
                                    required
                                />
                                {touched.phone && validationErrors.phone && (
                                    <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Account Type</label>
                                <select 
                                    name="role"
                                    value={formData.role}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    required
                                >
                                    <option value="owner">Asset Owner</option>
                                    <option value="beneficiary">Beneficiary</option>
                                </select>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-md">
                            <h3 className="font-medium mb-2">Password Requirements:</h3>
                            <div className="grid grid-cols-2 gap-2">
                                {passwordRequirements.map((req, index) => (
                                    <div key={index} className="flex items-center space-x-2">
                                        {req.test(formData.password) ? (
                                            <Check size={16} className="text-green-500" />
                                        ) : (
                                            <X size={16} className="text-red-500" />
                                        )}
                                        <span className="text-sm">{req.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ✅ Toggle for isActive */}
                        <div className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                            <label className="font-medium text-gray-700">Two Factor Authentication</label>
                            <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, is2faEnabled: !prev.is2faEnabled }))}
                                className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors duration-300 ${
                                    formData.is2faEnabled ? 'bg-green-500' : 'bg-gray-300'
                                }`}
                            >
                                <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-300 ${
                                        formData.is2faEnabled ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                            <span className="text-sm ml-2">
                                {formData.is2faEnabled ? 'Enabled' : 'Disabled'}
                            </span>
                        </div>

                        <div>
                            <div className="flex items-center space-x-2">
                                <input 
                                    type="checkbox"
                                    name="acceptTerms"
                                    checked={formData.acceptTerms}
                                    onChange={handleChange}
                                    className="rounded text-blue-600 focus:ring-blue-500"
                                    required
                                />
                                <label className="text-sm text-gray-600">
                                    I agree to the Terms of Service and Privacy Policy
                                </label>
                            </div>
                            {touched.acceptTerms && validationErrors.acceptTerms && (
                                <p className="mt-1 text-sm text-red-600">{validationErrors.acceptTerms}</p>
                            )}
                        </div>

                        <button 
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md transition duration-200 disabled:opacity-50 flex items-center justify-center"
                            disabled={loading || Object.values(validationErrors).some(error => error) || !formData.acceptTerms}
                        >
                            {loading && <LoadingSpinner size="sm" />}
                            <span className={loading ? 'ml-2' : ''}>
                                {loading ? 'Creating Account...' : 'Create Account'}
                            </span>
                        </button>
                    </form>

                    <p className="text-center mt-4 text-gray-600">
                        Already have an account? 
                        <button 
                            onClick={() => setCurrentPage('login')}
                            className="text-blue-600 hover:underline ml-1"
                        >
                            Login here
                        </button>
                    </p>
                </div>
            </div>
        </div>
        </>
    );
}

export default RegisterPage;
