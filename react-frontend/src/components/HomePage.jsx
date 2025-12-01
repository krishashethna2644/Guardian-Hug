import React from 'react';
import { Shield, Users, Lock, LogIn, UserPlus } from 'react-feather';

function FeatureCard({ icon, title, description }) {
    const Icon = {
        shield: Shield,
        users: Users,
        lock: Lock
    }[icon];

    return (
        <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <div className="text-blue-600 mb-4">
                <Icon className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-semibold mb-2">{title}</h3>
            <p className="text-gray-600">{description}</p>
        </div>
    );
}

function HomePage({ setCurrentPage }) {
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="text-center mb-12">
                <div className="flex justify-center mb-6">
                    <img 
                        src="/logo.png" 
                        alt="GuardianHug Logo" 
                        className="h-20 w-auto"
                    />
                </div>
                <h1 className="text-4xl font-bold text-blue-800 mb-4">GuardianHug: Digital Inheritance Made Simple</h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                    Protect and manage your digital assets for future generations with our trusted inheritance platform.
                </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 mb-12">
                <FeatureCard 
                    icon="shield" 
                    title="Bank-Level Security" 
                    description="Military-grade encryption and multi-factor authentication to protect your assets."
                />
                <FeatureCard 
                    icon="users" 
                    title="Beneficiary Management" 
                    description="Easily add and manage beneficiaries with conditional inheritance rules."
                />
                <FeatureCard 
                    icon="lock" 
                    title="Dormant Access" 
                    description="Beneficiaries gain access only after verification of your passing."
                />
            </div>

            <div className="bg-white rounded-lg shadow-md p-8 max-w-md mx-auto">
                <h2 className="text-2xl font-bold text-center mb-6">Login to Your Account</h2>
                <div className="space-y-4">
                    <button 
                        onClick={() => setCurrentPage('login')}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md flex items-center justify-center"
                    >
                        <LogIn className="mr-2" /> Sign In
                    </button>
                    <button 
                        onClick={() => setCurrentPage('register')}
                        className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md flex items-center justify-center"
                    >
                        <UserPlus className="mr-2" /> Create Account
                    </button>
                </div>
                <p className="text-center mt-4 text-gray-600">
                    Don't have an account? <span 
                        className="text-blue-600 cursor-pointer hover:underline"
                        onClick={() => setCurrentPage('register')}
                    >
                        Register here
                    </span>
                </p>
            </div>
        </div>
    );
}

export default HomePage;