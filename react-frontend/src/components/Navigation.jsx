import React from 'react';
import { Menu, User } from 'react-feather';
import { getSession } from '../utils/session';

function Navigation({ currentPage, setCurrentPage, isAuthenticated, userRole, onLogout }) {
    const session = getSession();
    
    return (
        <nav className="bg-blue-800 text-white shadow-lg">
            <div className="container mx-auto px-4 py-3 flex justify-between items-center">
                <div 
                    className="flex items-center cursor-pointer" 
                    onClick={() => setCurrentPage('home')}
                >
                    <img 
                        src="/logo.png" 
                        alt="GuardianHug Logo" 
                        className="h-10 w-auto mr-2"
                    />
                    <span className="text-2xl font-bold">GuardianHug</span>
                </div>
                
                <div className="hidden md:flex items-center space-x-6">
                    {!isAuthenticated ? (
                        <>
                            <button 
                                className={`px-3 py-2 rounded-md ${currentPage === 'home' ? 'bg-blue-700' : 'hover:bg-blue-700'}`}
                                onClick={() => setCurrentPage('home')}
                            >
                                Home
                            </button>
                            <button 
                                className={`px-3 py-2 rounded-md ${currentPage === 'login' ? 'bg-blue-700' : 'hover:bg-blue-700'}`}
                                onClick={() => setCurrentPage('login')}
                            >
                                Sign In
                            </button>
                            <button 
                                className={`px-3 py-2 rounded-md ${currentPage === 'register' ? 'bg-blue-700' : 'hover:bg-blue-700'}`}
                                onClick={() => setCurrentPage('register')}
                            >
                                Register
                            </button>
                            <button 
                                className={`px-3 py-2 rounded-md ${currentPage === 'admin-login' ? 'bg-blue-700' : 'hover:bg-blue-700'}`}
                                onClick={() => setCurrentPage('admin-login')}
                            >
                                Admin
                            </button>
                        </>
                    ) : (
                        <>
                            <button 
                                className={`px-3 py-2 rounded-md ${currentPage === `${userRole}-dashboard` ? 'bg-blue-700' : 'hover:bg-blue-700'}`}
                                onClick={() => setCurrentPage(`${userRole}-dashboard`)}
                            >
                                Dashboard
                            </button>
                            <div className="flex items-center space-x-3">
                                <div className="flex items-center space-x-2">
                                    <User className="w-5 h-5" />
                                    <span className="text-sm">
                                        {session.fullName || session.email || 'User'}
                                    </span>
                                    <span className="text-xs bg-blue-700 px-2 py-1 rounded-full capitalize">
                                        {userRole}
                                    </span>
                                </div>
                                <button 
                                    className="px-3 py-2 rounded-md hover:bg-blue-700"
                                    onClick={onLogout}
                                >
                                    Logout
                                </button>
                            </div>
                        </>
                    )}
                </div>
                
                <div className="md:hidden">
                    <Menu className="w-6 h-6" />
                </div>
            </div>
        </nav>
    );
}

export default Navigation;