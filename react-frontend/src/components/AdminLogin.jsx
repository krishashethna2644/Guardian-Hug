import React, { useState } from 'react';
import { authAPI } from '../services/api';
import { useApiMutation } from '../hooks/useApi';

function AdminLogin({ onLogin }) {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const { mutate: login, loading } = useApiMutation();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await login(() => authAPI.adminLogin({
                Email: formData.email,
                Password: formData.password,
                Role: 'Admin'
            }));
            
            if (response.data.Role === 'Admin') {
                sessionStorage.setItem('userId', response.data.Id);
                sessionStorage.setItem('userRole', response.data.Role);
                sessionStorage.setItem('userEmail', response.data.Email);
                sessionStorage.setItem('userFullName', response.data.FullName);
                onLogin(response.data);
            } else {
                alert('Access denied. Admin credentials required.');
            }
        } catch (err) {
            console.error('Admin login failed:', err);
            alert('Invalid admin credentials');
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-blue-800 mb-2">Admin Portal</h1>
                    <p className="text-gray-600">Sign in to access admin dashboard</p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-gray-700 mb-2">Email</label>
                        <input
                            type="email"
                            required
                            className="w-full px-4 py-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                        />
                    </div>
                    
                    <div>
                        <label className="block text-gray-700 mb-2">Password</label>
                        <input
                            type="password"
                            required
                            className="w-full px-4 py-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.password}
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                        />
                    </div>
                    
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-md disabled:opacity-50"
                    >
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default AdminLogin;