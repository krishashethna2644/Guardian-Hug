import React from 'react';

function ProtectedRoute({ children, userRole, requiredRole, isAuthenticated, fallback }) {
    if (!isAuthenticated) {
        return fallback || <div className="text-center py-8">Please log in to access this page.</div>;
    }

    if (requiredRole && userRole !== requiredRole) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="bg-white p-8 rounded-lg shadow-md text-center">
                    <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
                    <p className="text-gray-600 mb-4">
                        You don't have permission to access this page.
                    </p>
                    <p className="text-sm text-gray-500">
                        Required role: {requiredRole} | Your role: {userRole}
                    </p>
                </div>
            </div>
        );
    }

    return children;
}

export default ProtectedRoute;