import React, { useState, useEffect } from 'react';
import { authAPI } from './services/api';
import Navigation from './components/Navigation';
import AdminDashboard from './components/AdminDashboard';
import AdminLogin from './components/AdminLogin';
import HomePage from './components/HomePage';
import Footer from './components/Footer';
import RegisterPage from './components/RegisterPage';
import LoginPage from './components/LoginPage';
import FirstTimeLogin from './components/FirstTimeLogin';
import OwnerDashboard from './components/OwnerDashboard';
import BeneficiaryDashboard from './components/BeneficiaryDashboard';
import DocumentsPage from './components/DocumentsPage';
import ProtectedRoute from './components/ProtectedRoute';
import SessionDebug from './components/SessionDebug';
import ErrorBoundary from './components/ErrorBoundary';
import { useAuth } from './hooks/useAuth';

function App() {
    const [currentPage, setCurrentPage] = useState('home');
    const { isAuthenticated, userRole, userEmail, userFullName, login, logout, loading } = useAuth();

    useEffect(() => {
        console.log('App useEffect - isAuthenticated:', isAuthenticated, 'userRole:', userRole);
        if (isAuthenticated && userRole) {
            console.log('Setting page to dashboard:', `${userRole}-dashboard`);
            setCurrentPage(`${userRole}-dashboard`);
        } else if (!loading && !isAuthenticated) {
            console.log('Not authenticated, setting to home');
            setCurrentPage('home');
        }
    }, [isAuthenticated, userRole, loading]);

    const handleLogin = (userData) => {
        console.log('handleLogin received:', userData);
        
        // Check if 2FA is required
        if (userData.RequireOTP) {
            return; // Stay on login page for OTP
        }
        
        // Complete login and navigate to dashboard
        login(userData);
        const role = (userData.Role || userData.role || '').toLowerCase();
        setCurrentPage(`${role}-dashboard`);
    };

    const handleLogout = async () => {
        try {
            await authAPI.logout();
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            logout();
            setCurrentPage('home');
        }
    };

    const renderPage = () => {
        switch(currentPage) {
            case 'home':
                return <HomePage setCurrentPage={setCurrentPage} />;
            case 'login':
                if (isAuthenticated) {
                    setCurrentPage(`${userRole}-dashboard`);
                    return null;
                }
                return <LoginPage onLogin={handleLogin} setCurrentPage={setCurrentPage} />;
            case 'register':
                if (isAuthenticated) {
                    setCurrentPage(`${userRole}-dashboard`);
                    return null;
                }
                return <RegisterPage setCurrentPage={setCurrentPage} />;
            case 'first-time-login':
                return <FirstTimeLogin 
                    onComplete={(userData) => {
                        if (userData) {
                            handleLogin(userData);
                        } else {
                            setCurrentPage('login');
                        }
                    }} 
                    onBack={() => setCurrentPage('login')} 
                />;
            case 'forgot-password':
                return <ForgotPassword 
                    onBack={() => setCurrentPage('login')} 
                />;
            case 'admin-login':
                if (isAuthenticated && userRole === 'admin') {
                    setCurrentPage('admin-dashboard');
                    return null;
                }
                return <AdminLogin onLogin={handleLogin} />;
            case 'admin-dashboard':
                return (
                    <ProtectedRoute 
                        userRole={userRole} 
                        requiredRole="admin" 
                        isAuthenticated={isAuthenticated}
                        fallback={<LoginPage onLogin={handleLogin} setCurrentPage={setCurrentPage} />}
                    >
                        <AdminDashboard onLogout={handleLogout} />
                    </ProtectedRoute>
                );
            case 'owner-dashboard':
                return (
                    <ProtectedRoute 
                        userRole={userRole} 
                        requiredRole="owner" 
                        isAuthenticated={isAuthenticated}
                        fallback={<LoginPage onLogin={handleLogin} setCurrentPage={setCurrentPage} />}
                    >
                        <OwnerDashboard onLogout={handleLogout} />
                    </ProtectedRoute>
                );
            case 'beneficiary-dashboard':
                return (
                    <ProtectedRoute 
                        userRole={userRole} 
                        requiredRole="beneficiary" 
                        isAuthenticated={isAuthenticated}
                        fallback={<LoginPage onLogin={handleLogin} setCurrentPage={setCurrentPage} />}
                    >
                        <BeneficiaryDashboard onLogout={handleLogout} />
                    </ProtectedRoute>
                );
            case 'documents':
                const assetId = window.location.pathname.split('/')[2];
                return (
                    <ProtectedRoute 
                        userRole={userRole} 
                        requiredRole="owner" 
                        isAuthenticated={isAuthenticated}
                        fallback={<LoginPage onLogin={handleLogin} setCurrentPage={setCurrentPage} />}
                    >
                        <DocumentsPage assetId={assetId} />
                    </ProtectedRoute>
                );
            default:
                return <HomePage setCurrentPage={setCurrentPage} />;
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-2 border-gray-300 border-t-blue-600"></div>
            </div>
        );
    }

    return (
        <ErrorBoundary>
            <div className="min-h-screen bg-gray-50">
                <Navigation 
                    currentPage={currentPage} 
                    setCurrentPage={setCurrentPage} 
                    isAuthenticated={isAuthenticated} 
                    userRole={userRole}
                    userEmail={userEmail}
                    userFullName={userFullName}
                    onLogout={handleLogout}
                />
                {renderPage()}
                <Footer />
                <SessionDebug />
            </div>
        </ErrorBoundary>
    );
}

export default App;
