import { useState, useEffect } from 'react';
import { getSession, setSession, clearSession, isValidSession } from '../utils/session';

export const useAuth = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [userRole, setUserRole] = useState(null);
    const [userId, setUserId] = useState(null);
    const [userEmail, setUserEmail] = useState(null);
    const [userFullName, setUserFullName] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkAuthStatus();
    }, []);

    const checkAuthStatus = () => {
        console.log('Checking auth status...');
        if (isValidSession()) {
            const session = getSession();
            console.log('Valid session found:', session);
            setIsAuthenticated(true);
            setUserRole(session.role);
            setUserId(session.userId);
            setUserEmail(session.email);
            setUserFullName(session.fullName);
            setLoading(false);
        } else {
            console.log('No valid session found');
            setIsAuthenticated(false);
            setUserRole(null);
            setUserId(null);
            setUserEmail(null);
            setUserFullName(null);
            setLoading(false);
        }
    };

    const login = (userData) => {
        console.log('Login data received:', userData);
        
        // Don't set session if 2FA is required
        if (userData.RequireOTP) {
            return;
        }
        
        const role = (userData.Role || userData.role || '').toLowerCase();
        const id = userData.Id || userData.id;
        const email = userData.Email || userData.email;
        const fullName = userData.FullName || userData.fullName;
        
        console.log('Setting auth state:', { role, id, email, fullName });
        
        setSession(userData);
        setIsAuthenticated(true);
        setUserRole(role);
        setUserId(id);
        setUserEmail(email);
        setUserFullName(fullName);
    };

    const logout = () => {
        clearSession();
        setIsAuthenticated(false);
        setUserRole(null);
        setUserId(null);
        setUserEmail(null);
        setUserFullName(null);
    };

    return {
        isAuthenticated,
        userRole,
        userId,
        userEmail,
        userFullName,
        loading,
        login,
        logout,
        checkAuthStatus
    };
};