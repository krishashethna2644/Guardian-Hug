import React, { useState, useEffect } from 'react';
import { verificationsAPI, documentsAPI, usersAPI } from '../services/api';
import { useApi, useApiMutation } from '../hooks/useApi';

function BeneficiaryDashboard({ onLogout }) {
    const [activeTab, setActiveTab] = useState('inheritance');
    const userId = sessionStorage.getItem('userId');
    console.log('Main BeneficiaryDashboard userId:', userId);
    console.log('All sessionStorage keys:', Object.keys(sessionStorage));
    const { data: statusData, loading: statusLoading } = useApi(() => 
        fetch(`http://localhost:5005/api/beneficiary/${userId}/status`).then(res => res.json()), [userId]
    );
    const beneficiaryStatus = statusData?.status || 'Dormant';
    const hasInheritance = statusData?.hasInheritance || false;
    
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-green-800">Beneficiary Dashboard</h1>
                <button 
                    onClick={onLogout}
                    className="bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md flex items-center"
                >
                    <i data-feather="log-out" className="mr-2"></i> Logout
                </button>
            </div>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
                <div className="flex border-b">
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'inheritance' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveTab('inheritance')}
                    >
                        <i data-feather="gift" className="mr-2 inline"></i> Inheritance
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'documents' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveTab('documents')}
                    >
                        <i data-feather="file-text" className="mr-2 inline"></i> Documents
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'settings' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveTab('settings')}
                    >
                        <i data-feather="settings" className="mr-2 inline"></i> Settings
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'logs' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveTab('logs')}
                    >
                        <i data-feather="activity" className="mr-2 inline"></i> Activity Logs
                    </button>
                </div>
                
                <div className="p-6">
                    {activeTab === 'inheritance' && (
                        <BeneficiaryInheritanceTab status={beneficiaryStatus} hasInheritance={hasInheritance} />
                    )}
                    {activeTab === 'documents' && <BeneficiaryDocumentsTab status={beneficiaryStatus} hasInheritance={hasInheritance} />}
                    {activeTab === 'settings' && <BeneficiarySettingsTab />}
                    {activeTab === 'logs' && <BeneficiaryLogsTab />}
                </div>
            </div>
        </div>
    );
}

function BeneficiaryInheritanceTab({ status, hasInheritance }) {
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showAssets, setShowAssets] = useState(false);
    const userId = sessionStorage.getItem('userId');
    
    const { data: assets, loading: assetsLoading } = useApi(() => {
        if (!showAssets || status !== 'Active') return Promise.resolve([]);
        return fetch(`http://localhost:5005/api/beneficiary/${userId}/assets`).then(res => res.json());
    }, [showAssets, status, userId]);
    
    return (
        <div>
            {(status === 'Dormant' || !hasInheritance) && (
                <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <i data-feather="clock" className="w-8 h-8 text-gray-600"></i>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Account Inactive</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        Your account is currently inactive. You currently have no inheritance data available.
                    </p>
                    <div className="bg-blue-50 p-4 rounded-md max-w-md mx-auto mb-4">
                        <p className="text-blue-700 text-sm">
                            If you believe you should have access to inheritance assets, please contact support.
                        </p>
                    </div>
                    <button 
                        onClick={() => setShowUploadModal(true)}
                        className="bg-red-600 hover:bg-red-700 text-white py-2 px-6 rounded-md flex items-center mx-auto"
                    >
                        <i data-feather="upload" className="mr-2"></i> Upload Death Proof
                    </button>
                </div>
            )}
            
            {status === 'pending' && hasInheritance && (
                <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                        <i data-feather="alert-circle" className="w-8 h-8 text-yellow-600"></i>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Pending Verification</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        You have been designated as a beneficiary. To access the inheritance, please upload the required documents for verification.
                    </p>
                    <button 
                        onClick={() => setShowUploadModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white py-2 px-6 rounded-md flex items-center mx-auto"
                    >
                        <i data-feather="upload" className="mr-2"></i> Upload Documents
                    </button>
                </div>
            )}
            
            {status === 'Active' && hasInheritance && (
                <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                        <i data-feather="check-circle" className="w-8 h-8 text-green-600"></i>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Inheritance Approved</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        Your documents have been verified. You now have access to the assets left for you.
                    </p>
                    <button 
                        onClick={() => setShowAssets(true)}
                        className="bg-green-600 hover:bg-green-700 text-white py-2 px-6 rounded-md flex items-center mx-auto"
                    >
                        <i data-feather="download" className="mr-2"></i> View Inherited Assets
                    </button>
                </div>
            )}
            
            {status === 'rejected' && hasInheritance && (
                <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                        <i data-feather="x-circle" className="w-8 h-8 text-red-600"></i>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Verification Rejected</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        The documents you submitted were not sufficient for verification. Please try again with proper documentation.
                    </p>
                    <button 
                        onClick={() => setShowUploadModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white py-2 px-6 rounded-md flex items-center mx-auto"
                    >
                        <i data-feather="upload" className="mr-2"></i> Re-upload Documents
                    </button>
                </div>
            )}
            
            {showUploadModal && <DeathProofUploadModal onClose={() => setShowUploadModal(false)} />}
            
            {showAssets && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[80vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">Inherited Assets</h3>
                            <button 
                                onClick={() => setShowAssets(false)} 
                                className="text-gray-500 hover:text-gray-700 p-2 rounded-full hover:bg-gray-100"
                            >
                                ✕
                            </button>
                        </div>
                        
                        {assetsLoading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {(assets || []).map(asset => (
                                    <div key={asset.id || asset.Id} className="border rounded-lg p-4">
                                        <h4 className="font-semibold text-lg">{asset.title || asset.Title}</h4>
                                        <p className="text-gray-600 mb-2">{asset.description || asset.Description}</p>
                                        <div className="flex justify-between items-center">
                                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                                                {asset.assetType || asset.AssetType}
                                            </span>
                                            <span className="text-sm text-gray-500">
                                                Created: {new Date(asset.createdDate || asset.CreatedDate).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                {(!assets || assets.length === 0) && (
                                    <div className="text-center py-8 text-gray-500">
                                        No assets found
                                    </div>
                                )}
                            </div>
                        )}
                        
                        <div className="flex justify-end mt-6">
                            <button 
                                onClick={() => setShowAssets(false)}
                                className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function BeneficiaryDocumentsTab({ status, hasInheritance }) {
    const userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    
    useEffect(() => {
        const fetchDocuments = async () => {
            if (!userId || status !== 'Active') {
                setDocuments([]);
                return;
            }
            
            setLoading(true);
            try {
                const response = await fetch(`http://localhost:5005/api/beneficiary/${userId}/documents`);
                const docs = await response.json();
                setDocuments(docs || []);
                setError(null);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        
        fetchDocuments();
    }, [userId, status]);
    const handleViewDocument = async (documentId, fileName) => {
        try {
            const response = await fetch(`http://localhost:5005/api/File/${documentId}`);
            if (!response.ok) {
                if (response.status === 404) {
                    alert(`Document "${fileName}" not found. It may have been moved or deleted.`);
                } else {
                    alert(`Failed to load document "${fileName}". Please try again later.`);
                }
                return;
            }
            window.open(`http://localhost:5005/api/File/${documentId}`, '_blank');
        } catch (err) {
            console.error('Failed to view document:', err);
            alert(`Unable to view document "${fileName}". Please check your connection and try again.`);
        }
    };

    const handleDownloadDocument = async (documentId, fileName) => {
        try {
            const response = await fetch(`http://localhost:5005/api/File/${documentId}`);
            if (!response.ok) {
                if (response.status === 404) {
                    alert(`Document "${fileName}" not found. It may have been moved or deleted.`);
                } else {
                    alert(`Failed to download document "${fileName}". Please try again later.`);
                }
                return;
            }
            
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Failed to download document:', err);
            alert(`Unable to download document "${fileName}". Please check your connection and try again.`);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                <span className="ml-2">Loading documents...</span>
            </div>
        );
    }

    if (error && !error.includes('401') && !error.includes('not active')) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading documents: {error}
            </div>
        );
    };
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Inherited Documents</h2>
            
            {!hasInheritance ? (
                <div className="bg-gray-50 border-l-4 border-gray-400 p-4 mb-6">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <i data-feather="info" className="w-5 h-5 text-gray-400"></i>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-gray-700">
                                Your account is inactive. No documents are available at this time.
                            </p>
                        </div>
                    </div>
                </div>
            ) : status !== 'Active' ? (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <i data-feather="alert-triangle" className="w-5 h-5 text-yellow-400"></i>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-yellow-700">
                                You need to complete the verification process before you can access any documents.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="min-w-full bg-white">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="py-3 px-4 text-left">Asset Name</th>
                                    <th className="py-3 px-4 text-left">Description</th>
                                    <th className="py-3 px-4 text-left">Expiry Date</th>
                                    <th className="py-3 px-4 text-left">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(documents || []).map(doc => (
                                    <tr key={doc.id || doc.Id} className="border-t">
                                        <td className="py-3 px-4">{doc.fileName || doc.FileName}</td>
                                        <td className="py-3 px-4">{doc.assetTitle || 'Asset Document'}</td>
                                        
                                        <td className="py-3 px-4">
                                            {doc.uploadedDate ? 
                                                new Date(new Date(doc.uploadedDate || doc.UploadedDate).getTime() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString() 
                                                : 'N/A'
                                            }
                                        </td>
                                        <td className="py-3 px-4">
                                            <button 
                                                onClick={() => handleViewDocument(doc.id || doc.Id, doc.fileName || doc.FileName)}
                                                className="text-blue-600 hover:text-blue-800 mr-2 text-xs underline"
                                            >
                                                View
                                            </button>
                                            <button 
                                                onClick={() => handleDownloadDocument(doc.id || doc.Id, doc.fileName || doc.FileName)}
                                                className="text-green-600 hover:text-green-800 mr-2 text-xs underline"
                                            >
                                                Download
                                            </button>
                                            <span className="text-sm text-gray-500">
                                                {Math.round((doc.fileSize || doc.FileSize) / 1024)} KB
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    
                    <div className="mt-6 bg-blue-50 p-4 rounded-md">
                        <h3 className="font-medium text-blue-800 mb-2">Important Note</h3>
                        <p className="text-blue-700 text-sm">
                            All download links expire after 1 week for security reasons. You can re-download documents as needed.
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}

function BeneficiarySettingsTab() {
    const [activeSettingsTab, setActiveSettingsTab] = useState('profile');
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Settings</h2>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="flex border-b">
                    <button 
                        className={`px-6 py-3 font-medium ${activeSettingsTab === 'profile' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveSettingsTab('profile')}
                    >
                        <i data-feather="user" className="mr-2 inline"></i> Update Profile
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeSettingsTab === 'password' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveSettingsTab('password')}
                    >
                        <i data-feather="lock" className="mr-2 inline"></i> Change Password
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeSettingsTab === '2fa' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-600 hover:text-green-600'}`}
                        onClick={() => setActiveSettingsTab('2fa')}
                    >
                        <i data-feather="shield" className="mr-2 inline"></i> Two-Factor Authentication
                    </button>
                </div>
                
                <div className="p-6">
                    {activeSettingsTab === 'profile' && <BeneficiaryUpdateProfileSection />}
                    {activeSettingsTab === 'password' && <BeneficiaryChangePasswordSection />}
                    {activeSettingsTab === '2fa' && <BeneficiaryTwoFactorAuthSection />}
                </div>
            </div>
        </div>
    );
}

function BeneficiaryUpdateProfileSection() {
    const userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    const [profileData, setProfileData] = useState(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState(null);
    const { mutate: updateProfile, loading: updateLoading } = useApiMutation();
    
    useEffect(() => {
        const loadProfile = async () => {
            try {
                setProfileLoading(true);
                const adminResponse = await fetch(`http://localhost:5005/api/admin/users`);
                const users = await adminResponse.json();
                const user = users.find(u => u.Id === userId || u.id === userId);
                
                const sessionTwoFA = sessionStorage.getItem('twoFAEnabled');
                if (sessionTwoFA !== null) {
                    user.TwoFAEnabled = sessionTwoFA === 'true';
                }
                
                setProfileData(user);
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
    
    const [userData, setUserData] = useState({
        name: '',
        email: '',
        phone: ''
    });
    
    useEffect(() => {
        if (profileData) {
            setUserData({
                name: profileData.FullName || profileData.fullName || '',
                email: profileData.Email || profileData.email || '',
                phone: profileData.PhoneNumber || profileData.phoneNumber || ''
            });
        }
    }, [profileData]);
    
    const handleUpdateProfile = async () => {
        try {
            const updateData = {
                Id: userId,
                FullName: userData.name,
                Email: userData.email,
                PhoneNumber: userData.phone,
                Role: sessionStorage.getItem('userRole') || 'Beneficiary',
                IsActive: 'Active',
                PasswordHash: 'unchanged'
            };
            
            await updateProfile(() => usersAPI.updateProfile(userId, updateData));
            
            sessionStorage.setItem('userFullName', userData.name);
            sessionStorage.setItem('userEmail', userData.email);
            sessionStorage.setItem('userPhone', userData.phone);
            
            alert('Profile updated successfully');
        } catch (err) {
            console.error('Failed to update profile:', err);
            alert('Failed to update profile');
        }
    };
    
    if (profileLoading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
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
                    className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                >
                    {updateLoading ? 'Updating...' : 'Update Profile'}
                </button>
            </div>
        </div>
    );
}

function BeneficiaryChangePasswordSection() {
    const userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    const { mutate: changePassword, loading: changeLoading } = useApiMutation();
    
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
                const errorText = await verifyResponse.text();
                alert('Failed to verify current password: ' + errorText);
                return;
            }
            
            const verifyResult = await verifyResponse.json();
            
            if (!verifyResult.isValid) {
                alert('Current password is incorrect');
                return;
            }
            
            const updateData = {
                Id: userId,
                PasswordHash: passwordData.newPassword,
                FullName: sessionStorage.getItem('userFullName'),
                Email: sessionStorage.getItem('userEmail'),
                PhoneNumber: sessionStorage.getItem('userPhone'),
                Role: sessionStorage.getItem('userRole'),
                IsActive: 'Active'
            };
            
            const response = await fetch(`http://localhost:5005/api/Owner/${userId}/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error('Failed to change password: ' + errorText);
            }
            
            alert('Password changed successfully');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            console.error('Failed to change password:', err);
            alert('Failed to change password: ' + err.message);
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
                    className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                >
                    {changeLoading ? 'Changing...' : 'Change Password'}
                </button>
            </div>
        </div>
    );
}

function BeneficiaryTwoFactorAuthSection() {
    const userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    const [profileData, setProfileData] = useState(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    
    useEffect(() => {
        const loadProfile = async () => {
            try {
                setProfileLoading(true);
                const response = await fetch(`http://localhost:5005/api/admin/users`);
                const users = await response.json();
                const user = users.find(u => u.Id === userId || u.id === userId);
                setProfileData(user);
            } catch (err) {
                console.error('Failed to load profile:', err);
            } finally {
                setProfileLoading(false);
            }
        };
        
        if (userId) {
            loadProfile();
        }
    }, [userId]);
    
    useEffect(() => {
        if (profileData) {
            const sessionTwoFA = sessionStorage.getItem('twoFAEnabled') === 'true';
            setTwoFactorEnabled(sessionTwoFA);
        }
    }, [profileData]);
    
    const handleToggle2FA = async () => {
        try {
            const response = await usersAPI.toggle2FA(userId, !twoFactorEnabled);
            const newState = !twoFactorEnabled;
            setTwoFactorEnabled(newState);
            sessionStorage.setItem('twoFAEnabled', newState.toString());
            
            setProfileData(prev => ({ ...prev, TwoFAEnabled: newState }));
            
            setTimeout(async () => {
                const freshResponse = await fetch(`http://localhost:5005/api/admin/users`);
                const users = await freshResponse.json();
                const user = users.find(u => u.Id === userId || u.id === userId);
                if (user && user.TwoFAEnabled !== undefined) {
                    setProfileData(user);
                }
            }, 2000);
            
            alert(`Two-Factor Authentication ${newState ? 'enabled' : 'disabled'} successfully`);
        } catch (err) {
            console.error('Failed to toggle 2FA:', err);
            alert('Failed to update Two-Factor Authentication: ' + err);
        }
    };
    
    if (profileLoading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                <span className="ml-2">Loading...</span>
            </div>
        );
    }
    
    return (
        <div>
            <h3 className="text-xl font-semibold mb-4">Two-Factor Authentication</h3>
            <div className="bg-gray-50 p-4 rounded-md mb-4">
                <p className="text-gray-700 mb-2">
                    Two-Factor Authentication adds an extra layer of security to your account.
                </p>
                <p className="text-sm text-gray-600">
                    Status: <span className={`font-medium ${twoFactorEnabled ? 'text-green-600' : 'text-red-600'}`}>
                        {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                </p>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-md">
                <div>
                    <h4 className="font-medium">Enable Two-Factor Authentication</h4>
                    <p className="text-gray-600 text-sm">
                        {twoFactorEnabled ? 'Your account is protected with 2FA' : 'Secure your account with 2FA'}
                    </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={twoFactorEnabled}
                        onChange={handleToggle2FA}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                </label>
            </div>
        </div>
    );
}

function DeathProofUploadModal({ onClose }) {
    const [files, setFiles] = useState({ document: null, govtID: null });
    const [uploading, setUploading] = useState(false);
    const userId = sessionStorage.getItem('userId');

    const handleFileChange = (type, file) => {
        setFiles(prev => ({ ...prev, [type]: file }));
    };

    const handleUpload = async () => {
        if (!files.document || !files.govtID) {
            alert('Please select both death certificate and government ID');
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append('document', files.document);
        formData.append('govtID', files.govtID);

        try {
            const response = await fetch(`http://localhost:5005/api/beneficiary/${userId}/upload-death-proof`, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                alert('Death proof uploaded successfully');
                onClose();
            } else {
                const error = await response.text();
                alert(`Upload failed: ${error}`);
            }
        } catch (error) {
            alert('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">Upload Death Proof</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <i data-feather="x" className="w-5 h-5"></i>
                    </button>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Death Certificate *
                        </label>
                        <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => handleFileChange('document', e.target.files[0])}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Government ID *
                        </label>
                        <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => handleFileChange('govtID', e.target.files[0])}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                    </div>
                    
                    <div className="bg-yellow-50 p-3 rounded-md">
                        <p className="text-sm text-yellow-800">
                            Only PDF, JPG, JPEG, PNG files under 5MB are allowed.
                        </p>
                    </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={uploading || !files.document || !files.govtID}
                        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                    >
                        {uploading ? 'Uploading...' : 'Upload'}
                    </button>
                </div>
            </div>
        </div>
    );
}

function BeneficiaryLogsTab() {
    const userId = sessionStorage.getItem('userId');
    const { data: logs, loading, error } = useApi(() => 
        fetch(`http://localhost:5005/api/audit/user/${userId}`).then(res => res.json()), [userId]
    );

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                <span className="ml-2">Loading activity logs...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading activity logs: {error}
            </div>
        );
    };
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Activity Logs</h2>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <table className="min-w-full">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Action</th>
                            <th className="py-3 px-4 text-left">Entity</th>
                            <th className="py-3 px-4 text-left">Date & Time</th>
                            <th className="py-3 px-4 text-left">IP Address</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(logs || []).map((log, index) => (
                            <tr key={log.Id || log.id || index} className="border-t">
                                <td className="py-3 px-4">
                                    <span className="font-medium">{log.Action || log.action || 'Unknown Action'}</span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-sm text-gray-600">{log.Entity || log.entity || 'N/A'}</span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-sm">
                                        {log.Timestamp || log.timestamp ? 
                                            new Date(log.Timestamp || log.timestamp).toLocaleString() : 
                                            'N/A'
                                        }
                                    </span>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="text-sm text-gray-600">{log.IPAddress || log.ipAddress || 'N/A'}</span>
                                </td>
                            </tr>
                        ))}
                        {(!logs || logs.length === 0) && (
                            <tr>
                                <td colSpan="4" className="py-8 text-center text-gray-500">
                                    No activity logs found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default BeneficiaryDashboard;