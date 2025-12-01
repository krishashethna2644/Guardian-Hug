import React, { useState } from 'react';
import { usersAPI, verificationsAPI, activityAPI } from '../services/api';
import { useApi } from '../hooks/useApi';

function AdminDashboard({ onLogout }) {
    const [activeTab, setActiveTab] = useState('users');
    
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-blue-800">Admin Dashboard</h1>
                <button 
                    onClick={onLogout}
                    className="bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md"
                >
                    Logout
                </button>
            </div>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
                <div className="flex border-b">
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'users' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('users')}
                    >
                        All Users
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'proofs' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('proofs')}
                    >
                        Death Proofs
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'logs' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('logs')}
                    >
                        Audit Logs
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'suspicious' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('suspicious')}
                    >
                        Suspicious Activity
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'settings' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('settings')}
                    >
                        <i data-feather="settings" className="mr-2 inline"></i> Settings
                    </button>
                </div>
                
                <div className="p-6">
                    {activeTab === 'users' && <UsersTab />}
                    {activeTab === 'proofs' && <DeathProofsTab />}
                    {activeTab === 'logs' && <AuditLogsTab />}
                    {activeTab === 'suspicious' && <SuspiciousTab />}
                    {activeTab === 'settings' && <AdminSettingsTab />}
                </div>
            </div>
        </div>
    );
}

function UsersTab() {
    const { data: users, loading, error } = useApi(() => usersAPI.getAll(), []);
    
    console.log('=== USERS TAB DEBUG ===');
    console.log('Users data:', users);
    console.log('Loading:', loading);
    console.log('Error:', error);
    console.log('Session storage userId:', sessionStorage.getItem('userId'));
    console.log('Session storage userRole:', sessionStorage.getItem('userRole'));
    console.log('========================');
    
    if (loading) return <div className="text-center py-8">Loading users...</div>;
    if (error) return <div className="text-red-600 py-8">Error: {error}</div>;
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">All Users</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Name</th>
                            <th className="py-3 px-4 text-left">Email</th>
                            <th className="py-3 px-4 text-left">Phone</th>
                            <th className="py-3 px-4 text-left">Role</th>
                            <th className="py-3 px-4 text-left">Status</th>

                        </tr>
                    </thead>
                    <tbody>
                        {(users || []).map(user => {
                            console.log('Individual user:', user);
                            return (
                                <tr key={user.Id || user.id} className="border-t">
                                    <td className="py-3 px-4">{user.FullName || user.fullName || 'N/A'}</td>
                                    <td className="py-3 px-4">{user.Email || user.email || 'N/A'}</td>
                                    <td className="py-3 px-4">{user.PhoneNumber || user.phoneNumber || 'N/A'}</td>
                                    <td className="py-3 px-4">
                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                            user.Role === 'Admin' ? 'bg-red-100 text-red-800' : 
                                            user.Role === 'Owner' ? 'bg-blue-100 text-blue-800' : 
                                            'bg-green-100 text-green-800'
                                        }`}>
                                            {user.Role || user.role || 'N/A'}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4">
                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                            user.IsActive === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                        }`}>
                                            {user.IsActive || user.isActive || 'N/A'}
                                        </span>
                                    </td>

                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function DeathProofsTab() {
    const { data: proofs, loading, error, refetch } = useApi(() => verificationsAPI.getPending(), []);
    const [selectedProof, setSelectedProof] = useState(null);
    const [documents, setDocuments] = useState([]);
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);
    
    console.log('Death proofs data:', proofs);
    if (proofs && proofs.length > 0) {
        console.log('First proof object:', proofs[0]);
        console.log('Available properties:', Object.keys(proofs[0]));
    }
    
    const handleViewDocuments = async (proofId) => {
        try {
            const response = await verificationsAPI.getDocuments(proofId);
            setDocuments(response.data || []);
            setSelectedProof(proofId);
        } catch (error) {
            alert('Failed to load documents');
        }
    };
    
    const handleApprove = async (proofId) => {
        try {
            await verificationsAPI.approve(proofId);
            alert('Death proof approved successfully');
            refetch();
        } catch (error) {
            alert('Failed to approve: ' + error);
        }
    };
    
    const handleReject = async (proofId) => {
        if (!rejectReason.trim()) {
            alert('Please provide a reason for rejection');
            return;
        }
        try {
            await verificationsAPI.reject(proofId, rejectReason);
            alert('Death proof rejected successfully');
            setShowRejectModal(false);
            setRejectReason('');
            refetch();
        } catch (error) {
            alert('Failed to reject: ' + error);
        }
    };
    
    if (loading) return <div className="text-center py-8">Loading death proofs...</div>;
    if (error) return <div className="text-red-600 py-8">Error: {error}</div>;
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Pending Death Proofs</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Beneficiary Name</th>
                            <th className="py-3 px-4 text-left">Owner Name</th>
                            <th className="py-3 px-4 text-left">Status</th>
                            <th className="py-3 px-4 text-left">Submitted</th>
                            <th className="py-3 px-4 text-left">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(proofs || []).map(proof => (
                            <tr key={proof.id || proof.Id} className="border-t">
                                <td className="py-3 px-4">{proof.BeneficiaryName || proof.beneficiaryName || 'Unknown'}</td>
                                <td className="py-3 px-4">{proof.OwnerName || proof.ownerName || 'Unknown'}</td>
                                <td className="py-3 px-4">
                                    <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                                        {proof.status || proof.Status}
                                    </span>
                                </td>
                                <td className="py-3 px-4">
                                    {new Date(proof.submittedAt || proof.SubmittedAt).toLocaleDateString()}
                                </td>
                                <td className="py-3 px-4">
                                    <button 
                                        onClick={() => handleViewDocuments(proof.id || proof.Id)}
                                        className="text-blue-600 hover:text-blue-800 mr-2"
                                    >
                                        View Docs
                                    </button>
                                    <button 
                                        onClick={() => handleApprove(proof.id || proof.Id)}
                                        className="text-green-600 hover:text-green-800 mr-2"
                                    >
                                        Approve
                                    </button>
                                    <button 
                                        onClick={() => {
                                            setSelectedProof(proof.id || proof.Id);
                                            setShowRejectModal(true);
                                        }}
                                        className="text-red-600 hover:text-red-800"
                                    >
                                        Reject
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            {/* Documents Modal */}
            {selectedProof && documents.length > 0 && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg max-w-2xl w-full mx-4">
                        <h3 className="text-lg font-semibold mb-4">Death Proof Documents</h3>
                        <div className="space-y-2">
                            {documents.map(doc => (
                                <div key={doc.id || doc.Id} className="flex justify-between items-center p-2 border rounded">
                                    <span>{doc.fileName || doc.FileName}</span>
                                    <a 
                                        href={`http://localhost:5005/api/admin/death-proofs/documents/${doc.id || doc.Id}/file`} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:text-blue-800"
                                    >
                                        View
                                    </a>
                                </div>
                            ))}
                        </div>
                        <button 
                            onClick={() => setSelectedProof(null)}
                            className="mt-4 bg-gray-500 text-white px-4 py-2 rounded"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
            
            {/* Reject Modal */}
            {showRejectModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
                        <h3 className="text-lg font-semibold mb-4">Reject Death Proof</h3>
                        <textarea 
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Reason for rejection..."
                            className="w-full p-2 border rounded mb-4"
                            rows="3"
                        />
                        <div className="flex justify-end space-x-2">
                            <button 
                                onClick={() => setShowRejectModal(false)}
                                className="bg-gray-500 text-white px-4 py-2 rounded"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={() => handleReject(selectedProof)}
                                className="bg-red-600 text-white px-4 py-2 rounded"
                            >
                                Reject
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function AuditLogsTab() {
    const { data: logs, loading, error } = useApi(() => 
        fetch('http://localhost:5005/api/audit/user/all').then(res => res.json()), []);
    const { data: users } = useApi(() => usersAPI.getAll(), []);
    
    const getUserInfo = (userId) => {
        if (!users || !userId) return { name: 'Unknown', email: 'N/A' };
        const user = users.find(u => (u.Id || u.id) === userId);
        return user ? {
            name: user.FullName || user.fullName || 'Unknown',
            email: user.Email || user.email || 'N/A'
        } : { name: 'Unknown', email: 'N/A' };
    };
    
    if (loading) return <div className="text-center py-8">Loading audit logs...</div>;
    if (error) return <div className="text-red-600 py-8">Error: {error}</div>;
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">All Users Audit Logs</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">User</th>
                            <th className="py-3 px-4 text-left">Email</th>
                            <th className="py-3 px-4 text-left">Action</th>
                            <th className="py-3 px-4 text-left">Entity</th>
                            <th className="py-3 px-4 text-left">Timestamp</th>
                            <th className="py-3 px-4 text-left">IP Address</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(logs || []).sort((a, b) => {
                            const userA = getUserInfo(a.UserId || a.userId).name;
                            const userB = getUserInfo(b.UserId || b.userId).name;
                            return userA.localeCompare(userB);
                        }).map((log, index) => {
                            const userInfo = getUserInfo(log.UserId || log.userId);
                            return (
                                <tr key={log.Id || log.id || index} className="border-t">
                                    <td className="py-3 px-4 font-medium">{userInfo.name}</td>
                                    <td className="py-3 px-4 text-sm text-gray-600">{userInfo.email}</td>
                                    <td className="py-3 px-4">{log.Action || log.action || 'N/A'}</td>
                                    <td className="py-3 px-4 text-sm text-gray-600">{log.Entity || log.entity || 'N/A'}</td>
                                    <td className="py-3 px-4 text-sm">
                                        {log.Timestamp || log.timestamp ? 
                                            new Date(log.Timestamp || log.timestamp).toLocaleString() : 
                                            'N/A'
                                        }
                                    </td>
                                    <td className="py-3 px-4 text-sm text-gray-600">{log.IPAddress || log.ipAddress || 'N/A'}</td>
                                </tr>
                            );
                        })}
                        {(!logs || logs.length === 0) && (
                            <tr>
                                <td colSpan="6" className="py-8 text-center text-gray-500">
                                    No audit logs found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function SuspiciousTab() {
    const { data: suspicious, loading, error } = useApi(() => activityAPI.getSuspicious(), []);
    const { data: users } = useApi(() => usersAPI.getAll(), []);
    
    const getUserName = (userId) => {
        if (!users || !userId) return 'Unknown';
        const user = users.find(u => (u.Id === userId || u.id === userId));
        return user ? (user.FullName || user.fullName || 'Unknown') : 'Unknown';
    };
    
    console.log('=== SUSPICIOUS ACTIVITY DEBUG ===');
    console.log('Raw suspicious data:', suspicious);
    console.log('Type of suspicious:', typeof suspicious);
    console.log('Is array:', Array.isArray(suspicious));
    if (suspicious && suspicious.length > 0) {
        console.log('First suspicious item:', suspicious[0]);
        console.log('Available properties:', Object.keys(suspicious[0]));
        console.log('BeneficiaryId:', suspicious[0].BeneficiaryId || suspicious[0].beneficiaryId);
        console.log('OwnerId:', suspicious[0].OwnerId || suspicious[0].ownerId);
        console.log('Status:', suspicious[0].Status || suspicious[0].status);
    }
    console.log('Users data for lookup:', users);
    console.log('================================');
    
    if (loading) return <div className="text-center py-8">Loading suspicious activity...</div>;
    if (error) return <div className="text-red-600 py-8">Error: {error}</div>;
    
    if (!suspicious || suspicious.length === 0) {
        return (
            <div>
                <h2 className="text-2xl font-semibold mb-6">Suspicious Activity</h2>
                <div className="text-center py-8 text-gray-500">
                    No suspicious activity found.
                </div>
            </div>
        );
    }
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Suspicious Activity</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Beneficiary Name</th>
                            <th className="py-3 px-4 text-left">Owner Name</th>
                            <th className="py-3 px-4 text-left">Description</th>
                            <th className="py-3 px-4 text-left">Date</th>
                            <th className="py-3 px-4 text-left">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(suspicious || []).map((item, index) => (
                            <tr key={item.id || index} className="border-t">
                                <td className="py-3 px-4">{getUserName(item.BeneficiaryId || item.beneficiaryId)}</td>
                                <td className="py-3 px-4">{getUserName(item.OwnerId || item.ownerId)}</td>
                                <td className="py-3 px-4">{item.Description || item.description || 'No description'}</td>
                                <td className="py-3 px-4">
                                    {(item.CreatedAt || item.createdAt) ? new Date(item.CreatedAt || item.createdAt).toLocaleDateString() : 'N/A'}
                                </td>
                                <td className="py-3 px-4">
                                    <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">
                                        {item.Status || item.status || 'Dormant'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function AdminSettingsTab() {
    const [activeSettingsTab, setActiveSettingsTab] = useState('profile');
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Settings</h2>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="flex border-b">
                    <button 
                        className={`px-6 py-3 font-medium ${activeSettingsTab === 'profile' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveSettingsTab('profile')}
                    >
                        <i data-feather="user" className="mr-2 inline"></i> Update Profile
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeSettingsTab === 'password' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveSettingsTab('password')}
                    >
                        <i data-feather="lock" className="mr-2 inline"></i> Change Password
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeSettingsTab === '2fa' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveSettingsTab('2fa')}
                    >
                        <i data-feather="shield" className="mr-2 inline"></i> Two-Factor Authentication
                    </button>

                </div>
                
                <div className="p-6">
                    {activeSettingsTab === 'profile' && <AdminUpdateProfileSection />}
                    {activeSettingsTab === 'password' && <AdminChangePasswordSection />}
                </div>
            </div>
        </div>
    );
}

function AdminUpdateProfileSection() {
    const userId = sessionStorage.getItem('userId');
    const [profileData, setProfileData] = useState(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState(null);
    const [updateLoading, setUpdateLoading] = useState(false);
    
    const [userData, setUserData] = useState({
        name: '',
        email: '',
        phone: ''
    });
    
    React.useEffect(() => {
        const loadProfile = async () => {
            try {
                setProfileLoading(true);
                const response = await fetch(`http://localhost:5005/api/admin/users`);
                const users = await response.json();
                const user = users.find(u => u.Id === userId || u.id === userId);
                setProfileData(user);
                if (user) {
                    setUserData({
                        name: user.FullName || user.fullName || '',
                        email: user.Email || user.email || '',
                        phone: user.PhoneNumber || user.phoneNumber || ''
                    });
                }
                setProfileError(null);
            } catch (err) {
                setProfileError(err.message);
            } finally {
                setProfileLoading(false);
            }
        };
        
        if (userId) {
            loadProfile();
        }
    }, [userId]);
    
    const handleUpdateProfile = async () => {
        try {
            setUpdateLoading(true);
            const response = await fetch(`http://localhost:5005/api/Owner/${userId}/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    Id: userId,
                    FullName: userData.name,
                    Email: userData.email,
                    PhoneNumber: userData.phone,
                    Role: 'Admin',
                    IsActive: 'Active',
                    PasswordHash: 'unchanged'
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to update profile');
            }
            
            sessionStorage.setItem('userFullName', userData.name);
            sessionStorage.setItem('userEmail', userData.email);
            sessionStorage.setItem('userPhone', userData.phone);
            
            alert('Profile updated successfully');
        } catch (err) {
            console.error('Failed to update profile:', err);
            alert('Failed to update profile');
        } finally {
            setUpdateLoading(false);
        }
    };
    
    if (profileLoading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2">Loading profile...</span>
            </div>
        );
    }

    if (profileError) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading profile: {profileError}
            </div>
        );
    }
    
    return (
        <div>
            <h3 className="text-xl font-semibold mb-4">Profile Information</h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-gray-700 mb-1">Full Name</label>
                    <input 
                        type="text" 
                        className="w-full px-3 py-2 border rounded-md"
                        value={userData.name}
                        onChange={(e) => setUserData({...userData, name: e.target.value})}
                    />
                </div>
                <div>
                    <label className="block text-gray-700 mb-1">Email</label>
                    <input 
                        type="email" 
                        className="w-full px-3 py-2 border rounded-md"
                        value={userData.email}
                        onChange={(e) => setUserData({...userData, email: e.target.value})}
                    />
                </div>
                <div>
                    <label className="block text-gray-700 mb-1">Phone Number</label>
                    <input 
                        type="tel" 
                        className="w-full px-3 py-2 border rounded-md"
                        value={userData.phone}
                        onChange={(e) => setUserData({...userData, phone: e.target.value})}
                    />
                </div>
                <button 
                    onClick={handleUpdateProfile}
                    disabled={updateLoading}
                    className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                >
                    {updateLoading ? 'Updating...' : 'Update Profile'}
                </button>
            </div>
        </div>
    );
}

function AdminChangePasswordSection() {
    const userId = sessionStorage.getItem('userId');
    const [changeLoading, setChangeLoading] = useState(false);
    
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    
    const handleChangePassword = async () => {
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert('New passwords do not match');
            return;
        }
        
        if (passwordData.newPassword.length < 6) {
            alert('Password must be at least 6 characters long');
            return;
        }
        
        try {
            setChangeLoading(true);
            
            // Verify current password
            const verifyResponse = await fetch(`http://localhost:5005/api/Owner/${userId}/verify-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    Password: passwordData.currentPassword
                })
            });
            
            if (!verifyResponse.ok) {
                alert('Failed to verify current password');
                return;
            }
            
            const verifyResult = await verifyResponse.json();
            if (!verifyResult.isValid) {
                alert('Current password is incorrect');
                return;
            }
            
            // Update password
            const response = await fetch(`http://localhost:5005/api/Owner/${userId}/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    Id: userId,
                    PasswordHash: passwordData.newPassword,
                    FullName: sessionStorage.getItem('userFullName'),
                    Email: sessionStorage.getItem('userEmail'),
                    PhoneNumber: sessionStorage.getItem('userPhone'),
                    Role: 'Admin',
                    IsActive: 'Active'
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to change password');
            }
            
            alert('Password changed successfully');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            console.error('Failed to change password:', err);
            alert('Failed to change password');
        } finally {
            setChangeLoading(false);
        }
    };
    
    return (
        <div>
            <h3 className="text-xl font-semibold mb-4">Change Password</h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-gray-700 mb-1">Current Password</label>
                    <input 
                        type="password" 
                        className="w-full px-3 py-2 border rounded-md"
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                    />
                </div>
                <div>
                    <label className="block text-gray-700 mb-1">New Password</label>
                    <input 
                        type="password" 
                        className="w-full px-3 py-2 border rounded-md"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                    />
                </div>
                <div>
                    <label className="block text-gray-700 mb-1">Confirm New Password</label>
                    <input 
                        type="password" 
                        className="w-full px-3 py-2 border rounded-md"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                    />
                </div>
                <button 
                    onClick={handleChangePassword}
                    disabled={changeLoading || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                    className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                >
                    {changeLoading ? 'Changing...' : 'Change Password'}
                </button>
            </div>
        </div>
    );
}



export default AdminDashboard;