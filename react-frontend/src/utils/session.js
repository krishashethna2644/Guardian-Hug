export const SESSION_KEYS = {
    USER_ROLE: 'userRole',
    USER_ID: 'userId',
    TWO_FA_ENABLED: 'twoFAEnabled',
    USER_EMAIL: 'userEmail',
    USER_FULL_NAME: 'userFullName'
};

export const getSession = () => {
    return {
        role: sessionStorage.getItem(SESSION_KEYS.USER_ROLE),
        userId: sessionStorage.getItem(SESSION_KEYS.USER_ID),
        twoFAEnabled: sessionStorage.getItem(SESSION_KEYS.TWO_FA_ENABLED) === 'true',
        email: sessionStorage.getItem(SESSION_KEYS.USER_EMAIL),
        fullName: sessionStorage.getItem(SESSION_KEYS.USER_FULL_NAME)
    };
};

export const setSession = (userData) => {
    if (!userData) return;
    
    // Don't set session if 2FA is required
    if (userData.RequireOTP || userData.requireOTP) {
        console.log('2FA required, not setting session');
        return;
    }
    
    console.log('Setting session with data:', userData);
    const userId = userData.UserId || userData.userId || userData.Id || userData.id;
    const role = (userData.Role || userData.role || '').toLowerCase();
    const twoFA = userData.TwoFAEnabled || userData.twoFAEnabled || false;
    const email = userData.Email || userData.email;
    const fullName = userData.FullName || userData.fullName;
    
    console.log('Extracted session values:', { userId, role, email, fullName });
    
    // Validate role
    const validRoles = ['owner', 'beneficiary', 'admin'];
    if (role && !validRoles.includes(role)) {
        console.error('Invalid role:', role);
        return;
    }
    
    console.log('Extracted values:', { userId, role, twoFA, email, fullName });
    
    // Sanitize inputs before storing
    if (userId && typeof userId === 'string') {
        sessionStorage.setItem(SESSION_KEYS.USER_ID, userId.trim());
    }
    if (role && typeof role === 'string') {
        sessionStorage.setItem(SESSION_KEYS.USER_ROLE, role.trim());
    }
    sessionStorage.setItem(SESSION_KEYS.TWO_FA_ENABLED, Boolean(twoFA).toString());
    if (email && typeof email === 'string') {
        sessionStorage.setItem(SESSION_KEYS.USER_EMAIL, email.trim());
    }
    if (fullName && typeof fullName === 'string') {
        sessionStorage.setItem(SESSION_KEYS.USER_FULL_NAME, fullName.trim());
    }
    
    console.log('Session storage after setting:', {
        userId: sessionStorage.getItem(SESSION_KEYS.USER_ID),
        role: sessionStorage.getItem(SESSION_KEYS.USER_ROLE),
        email: sessionStorage.getItem(SESSION_KEYS.USER_EMAIL),
        fullName: sessionStorage.getItem(SESSION_KEYS.USER_FULL_NAME)
    });
};

export const clearSession = () => {
    Object.values(SESSION_KEYS).forEach(key => {
        sessionStorage.removeItem(key);
    });
};

export const isValidSession = () => {
    const session = getSession();
    console.log('Checking session validity:', session);
    return !!(session.role && session.userId);
};