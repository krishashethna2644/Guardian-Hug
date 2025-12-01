import React, { useState, useEffect } from 'react';
import { assetsAPI, beneficiariesAPI, usersAPI, activityAPI } from '../services/api';
import { useApi, useApiMutation } from '../hooks/useApi';

function OwnerDashboard({ onLogout }) {
    const [activeTab, setActiveTab] = useState('assets');
    
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-blue-800">Owner Dashboard</h1>
                <button 
                    onClick={async () => {
                        const userId = sessionStorage.getItem('userId');
                        // Log logout action
                        try {
                            await fetch('http://localhost:5005/api/audit/logout', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ userId })
                            });
                        } catch (err) {
                            console.log('Logout audit log failed:', err);
                        }
                        onLogout();
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md flex items-center"
                >
                    <i data-feather="log-out" className="mr-2"></i> Logout
                </button>
            </div>
            
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
                <div className="flex border-b">
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'assets' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('assets')}
                    >
                        <i data-feather="folder" className="mr-2 inline"></i> My Assets
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'beneficiaries' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('beneficiaries')}
                    >
                        <i data-feather="users" className="mr-2 inline"></i> Beneficiaries
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'settings' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('settings')}
                    >
                        <i data-feather="settings" className="mr-2 inline"></i> Settings
                    </button>
                    <button 
                        className={`px-6 py-3 font-medium ${activeTab === 'logs' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
                        onClick={() => setActiveTab('logs')}
                    >
                        <i data-feather="activity" className="mr-2 inline"></i> Activity Logs
                    </button>
                </div>
                
                <div className="p-6">
                    {activeTab === 'assets' && <OwnerAssetsTab />}
                    {activeTab === 'beneficiaries' && <OwnerBeneficiariesTab />}
                    {activeTab === 'settings' && <OwnerSettingsTab />}
                    {activeTab === 'logs' && <OwnerLogsTab />}
                </div>
            </div>
        </div>
    );
}

function OwnerAssetsTab() {
    const userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    console.log('Assets tab userId:', userId);
    const { data: assets, loading, error, refetch } = useApi(() => assetsAPI.getByOwner(userId), [userId]);
    console.log('Fetched assets:', assets);
    const { mutate: createAsset, loading: createLoading } = useApiMutation();
    const { mutate: deleteAsset, loading: deleteLoading } = useApiMutation();
    
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showDocumentsModal, setShowDocumentsModal] = useState(false);
    const [newAsset, setNewAsset] = useState({ name: '', category: '', description: '', beneficiaryId: '' });
    const [editAsset, setEditAsset] = useState({ id: '', name: '', category: '', description: '', beneficiaryId: '' });
    const { data: beneficiaries } = useApi(() => beneficiariesAPI.getByOwner(userId), [userId]);
    const [uploadAssetId, setUploadAssetId] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [viewDocumentsAssetId, setViewDocumentsAssetId] = useState('');
    const [documents, setDocuments] = useState([]);
    const [documentsLoading, setDocumentsLoading] = useState(false);
    
    const fetchDocuments = async () => {
        if (!viewDocumentsAssetId) return;
        setDocumentsLoading(true);
        try {
            const response = await fetch(`http://localhost:5005/api/Owner/${userId}/assets/${viewDocumentsAssetId}/documents`);
            const data = await response.json();
            console.log('Raw documents response:', data);
            console.log('First document:', data[0]);
            if (data[0]) {
                console.log('Document fields:', Object.keys(data[0]));
                console.log('All field values:', data[0]);
                console.log('FileName:', data[0].FileName);
                console.log('FileUrl:', data[0].FileUrl);
            }
            setDocuments(data || []);
        } catch (err) {
            console.error('Error fetching documents:', err);
            setDocuments([]);
        } finally {
            setDocumentsLoading(false);
        }
    };
    
    useEffect(() => {
        if (viewDocumentsAssetId) {
            fetchDocuments();
        }
    }, [viewDocumentsAssetId]);
    
    const handleAddAsset = async () => {
        console.log('Current userId:', userId);
        console.log('SessionStorage userId:', sessionStorage.getItem('userId'));
        
        if (!userId) {
            console.error('No userId found');
            return;
        }
        
        try {
            await createAsset(() => assetsAPI.create(userId, {
                Id: '',
                OwnerId: userId,
                Title: newAsset.name,
                Description: newAsset.description,
                AssetType: newAsset.category,
                DocumentPath: '',
                BeneficiaryId: newAsset.beneficiaryId
            }));
            setNewAsset({ name: '', category: '', description: '', beneficiaryId: '' });
            setShowAddModal(false);
            await refetch();
        } catch (err) {
            console.error('Failed to create asset:', err);
        }
    };

    const handleEditAsset = (asset) => {
        console.log('Editing asset:', asset);
        const assetId = asset.Id || asset.id || Object.keys(asset)[0];
        console.log('Asset ID found:', assetId);
        setEditAsset({
            id: assetId,
            name: asset.Title || asset.title,
            category: asset.AssetType || asset.assetType,
            description: asset.Description || asset.description,
            beneficiaryId: asset.BeneficiaryId || asset.beneficiaryId || ''
        });
        setShowEditModal(true);
    };

    const handleUpdateAsset = async () => {
        try {
            console.log('Updating asset ID:', editAsset.id);
            if (!editAsset.id) {
                alert('Asset ID is missing');
                return;
            }
            const response = await fetch(`http://localhost:5005/api/Owner/assets/${editAsset.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Id': userId
                },
                body: JSON.stringify({
                    Title: editAsset.name,
                    Description: editAsset.description,
                    AssetType: editAsset.category,
                    BeneficiaryId: editAsset.beneficiaryId
                })
            });
            if (!response.ok) throw new Error(await response.text());
            setEditAsset({ id: '', name: '', category: '', description: '', beneficiaryId: '' });
            setShowEditModal(false);
            await refetch();
        } catch (err) {
            console.error('Failed to update asset:', err);
            alert('Failed to update asset: ' + err);
        }
    };

    const handleDeleteAsset = async (assetId) => {
        if (confirm('Are you sure you want to delete this asset?')) {
            try {
                console.log('Deleting asset ID:', assetId);
                if (!assetId) {
                    alert('Asset ID is missing');
                    return;
                }
                const response = await fetch(`http://localhost:5005/api/Owner/assets/${assetId}`, {
                    method: 'DELETE'
                });
                if (!response.ok) throw new Error(await response.text());
                await refetch();
            } catch (err) {
                console.error('Failed to delete asset:', err);
                alert('Failed to delete asset: ' + err);
            }
        }
    };

    const handleUploadDocument = (assetId) => {
        setUploadAssetId(assetId);
        setShowUploadModal(true);
    };

    const handleViewDocuments = (assetId) => {
        setViewDocumentsAssetId(assetId);
        setShowDocumentsModal(true);
    };

    const handleDeleteDocument = async (documentId) => {
        console.log('Deleting document ID:', documentId);
        if (!documentId) {
            alert('Document ID is missing');
            return;
        }
        if (confirm('Are you sure you want to delete this document?')) {
            try {
                const response = await fetch(`http://localhost:5005/api/Owner/${userId}/documents/${documentId}`, {
                    method: 'DELETE'
                });
                console.log('Delete response:', response.status);
                if (response.ok) {
                    await fetchDocuments();
                } else {
                    alert('Failed to delete document');
                }
            } catch (err) {
                console.error('Failed to delete document:', err);
                alert('Error deleting document: ' + err);
            }
        }
    };

    const handleFileUpload = async () => {
        if (!selectedFile || selectedFile.length === 0 || !uploadAssetId) return;

        try {
            console.log('Uploading files:', selectedFile.length, 'to asset:', uploadAssetId);
            for (let i = 0; i < selectedFile.length; i++) {
                console.log('Uploading file:', selectedFile[i].name);
                const formData = new FormData();
                formData.append('file', selectedFile[i]);
                const result = await createAsset(() => assetsAPI.uploadDocument(userId, uploadAssetId, formData));
                console.log('Upload result:', result);
            }
            setSelectedFile(null);
            setShowUploadModal(false);
            await refetch();
            alert(`${selectedFile.length} document(s) uploaded successfully!`);
        } catch (err) {
            console.error('Failed to upload documents:', err);
            alert('Failed to upload documents: ' + err);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2">Loading assets...</span>
            </div>
        );
    }

    if (error && !error.includes('404') && !error.includes('not found')) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading assets: {error}
            </div>
        );
    };
    
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold">My Assets</h2>
                <button 
                    onClick={() => setShowAddModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md flex items-center"
                >
                    <i data-feather="plus" className="mr-2"></i> Add Asset
                </button>
            </div>
            
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Name</th>
                            <th className="py-3 px-4 text-left">Category</th>
                            <th className="py-3 px-4 text-left">Beneficiary</th>
                            <th className="py-3 px-4 text-left">Date Added</th>
                            <th className="py-3 px-4 text-left">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(assets && assets.length > 0) ? assets.map((asset, index) => {
                            console.log('Asset data:', asset);
                            return (
                            <tr key={asset.Id || asset.id || index} className="border-t">
                                <td className="py-3 px-4">{asset.Title || asset.title}</td>
                                <td className="py-3 px-4">{asset.AssetType || asset.assetType}</td>
                                <td className="py-3 px-4">
                                    {(() => {
                                        const beneficiary = (beneficiaries || []).find(b => (b.Id || b.id) === (asset.BeneficiaryId || asset.beneficiaryId));
                                        return beneficiary ? (beneficiary.Name || beneficiary.name || beneficiary.FullName) : 'Not Assigned';
                                    })()}
                                </td>
                                <td className="py-3 px-4">{new Date(asset.CreatedDate || asset.createdAt || Date.now()).toLocaleDateString()}</td>
                                <td className="py-3 px-4">
                                    <button 
                                        className="text-blue-600 hover:text-blue-800 mr-2 px-2 py-1 border border-blue-600 rounded text-xs"
                                        disabled={deleteLoading}
                                        onClick={() => handleEditAsset(asset)}
                                    >
                                        Edit
                                    </button>
                                    <button 
                                        className="text-green-600 hover:text-green-800 mr-2 px-2 py-1 border border-green-600 rounded text-xs"
                                        onClick={() => handleUploadDocument(asset.Id || asset.id)}
                                    >
                                        Upload
                                    </button>
                                    <button 
                                        className="text-purple-600 hover:text-purple-800 mr-2 px-2 py-1 border border-purple-600 rounded text-xs"
                                        onClick={() => handleViewDocuments(asset.Id || asset.id)}
                                    >
                                        View Docs
                                    </button>
                                    <button 
                                        className="text-red-600 hover:text-red-800 px-2 py-1 border border-red-600 rounded text-xs"
                                        disabled={deleteLoading}
                                        onClick={() => handleDeleteAsset(asset.Id || asset.id)}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                            );
                        }) : (
                            <tr>
                                <td colSpan="5" className="py-8 text-center text-gray-500">
                                    No assets found. Click "Add Asset" to get started.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold">Add New Asset</h3>
                            <button onClick={() => setShowAddModal(false)}>
                                <i data-feather="x" className="w-6 h-6"></i>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-1">Asset Name</label>
                                <input 
                                    type="text" 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newAsset.name}
                                    onChange={(e) => setNewAsset({...newAsset, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Category</label>
                                <select 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newAsset.category}
                                    onChange={(e) => setNewAsset({...newAsset, category: e.target.value})}
                                >
                                    <option value="">Select a category</option>
                                    <option value="Financial">Financial</option>
                                    <option value="Real Estate">Real Estate</option>
                                    <option value="Digital Assets">Digital Assets</option>
                                    <option value="Personal">Personal</option>
                                    <option value="Legal">Legal</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Description</label>
                                <textarea 
                                    className="w-full px-3 py-2 border rounded-md"
                                    rows="3"
                                    value={newAsset.description}
                                    onChange={(e) => setNewAsset({...newAsset, description: e.target.value})}
                                ></textarea>
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Assign to Beneficiary</label>
                                <select 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newAsset.beneficiaryId}
                                    onChange={(e) => setNewAsset({...newAsset, beneficiaryId: e.target.value})}
                                >
                                    <option value="">Select beneficiary (optional)</option>
                                    {(beneficiaries || []).map(ben => (
                                        <option key={ben.Id || ben.id} value={ben.Id || ben.id}>
                                            {ben.Name || ben.name || ben.FullName} ({ben.Email || ben.email})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex space-x-3">
                                <button 
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-md"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleAddAsset}
                                    disabled={createLoading}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                                >
                                    {createLoading ? 'Saving...' : 'Save Asset'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showEditModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold">Edit Asset</h3>
                            <button onClick={() => setShowEditModal(false)}>
                                <i data-feather="x" className="w-6 h-6"></i>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-1">Asset Name</label>
                                <input 
                                    type="text" 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={editAsset.name}
                                    onChange={(e) => setEditAsset({...editAsset, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Category</label>
                                <select 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={editAsset.category}
                                    onChange={(e) => setEditAsset({...editAsset, category: e.target.value})}
                                >
                                    <option value="">Select a category</option>
                                    <option value="Financial">Financial</option>
                                    <option value="Real Estate">Real Estate</option>
                                    <option value="Digital Assets">Digital Assets</option>
                                    <option value="Personal">Personal</option>
                                    <option value="Legal">Legal</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Description</label>
                                <textarea 
                                    className="w-full px-3 py-2 border rounded-md"
                                    rows="3"
                                    value={editAsset.description}
                                    onChange={(e) => setEditAsset({...editAsset, description: e.target.value})}
                                ></textarea>
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Assign to Beneficiary</label>
                                <select 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={editAsset.beneficiaryId}
                                    onChange={(e) => setEditAsset({...editAsset, beneficiaryId: e.target.value})}
                                >
                                    <option value="">Select beneficiary (optional)</option>
                                    {(beneficiaries || []).map(ben => (
                                        <option key={ben.Id || ben.id} value={ben.Id || ben.id}>
                                            {ben.Name || ben.name || ben.FullName} ({ben.Email || ben.email})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex space-x-3">
                                <button 
                                    onClick={() => setShowEditModal(false)}
                                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-md"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleUpdateAsset}
                                    disabled={createLoading}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                                >
                                    {createLoading ? 'Updating...' : 'Update Asset'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showUploadModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold">Upload Asset Document</h3>
                            <button onClick={() => setShowUploadModal(false)}>
                                <i data-feather="x" className="w-6 h-6"></i>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-2">Select Documents</label>
                                <input 
                                    type="file" 
                                    multiple
                                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.txt,.xls,.xlsx"
                                    className="w-full px-3 py-2 border rounded-md"
                                    onChange={(e) => setSelectedFile(e.target.files)}
                                />
                                <p className="text-sm text-gray-500 mt-1">Supported: Images, PDF, DOC, XLS, TXT (max 5MB each)</p>
                            </div>
                            <div className="flex space-x-3">
                                <button 
                                    onClick={() => {
                                        setShowUploadModal(false);
                                        setSelectedFile(null);
                                    }}
                                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-md"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleFileUpload}
                                    disabled={!selectedFile || selectedFile.length === 0 || createLoading}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                                >
                                    {createLoading ? 'Uploading...' : `Upload ${selectedFile?.length || 0} file(s)`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showDocumentsModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold">Asset Documents</h3>
                            <button 
                                onClick={() => {
                                    setShowDocumentsModal(false);
                                    setViewDocumentsAssetId('');
                                }}
                                className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
                            >
                                ×
                            </button>
                        </div>
                        <div className="space-y-4">
                            {(documents || []).length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full bg-white">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="py-2 px-3 text-left">File Name</th>
                                                <th className="py-2 px-3 text-left">Type</th>
                                                <th className="py-2 px-3 text-left">Size</th>
                                                <th className="py-2 px-3 text-left">Uploaded</th>
                                                <th className="py-2 px-3 text-left">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {documents.map((doc, index) => (
                                                <tr key={doc.id || index} className="border-t">
                                                    <td className="py-2 px-3">{doc.fileName || 'Unknown'}</td>
                                                    <td className="py-2 px-3">{doc.fileType || 'Unknown'}</td>
                                                    <td className="py-2 px-3">{doc.fileSize ? Math.round(doc.fileSize / 1024) + ' KB' : 'Unknown'}</td>
                                                    <td className="py-2 px-3">{doc.uploadedDate ? new Date(doc.uploadedDate).toLocaleDateString() : 'Unknown'}</td>
                                                    <td className="py-2 px-3">
                                                        <a 
                                                            href={`http://localhost:5005/api/File/${doc.id}`} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="text-blue-600 hover:text-blue-800 mr-2 text-xs"
                                                        >
                                                            View
                                                        </a>
                                                        <button 
                                                            className="text-red-600 hover:text-red-800 text-xs"
                                                            onClick={() => {
                                                                console.log('Delete clicked for doc:', doc);
                                                                handleDeleteDocument(doc.id);
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="text-gray-500 text-center py-4">No documents uploaded for this asset.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function OwnerBeneficiariesTab() {
    const userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    console.log('Beneficiaries tab userId:', userId);
    const { data: beneficiaries, loading, error, refetch } = useApi(() => beneficiariesAPI.getByOwner(userId), [userId]);
    const { mutate: createBeneficiary, loading: createLoading } = useApiMutation();
    const { mutate: deleteBeneficiary, loading: deleteLoading } = useApiMutation();
    
    const [showAddModal, setShowAddModal] = useState(false);
    const [newBeneficiary, setNewBeneficiary] = useState({ name: '', email: '', phone: '', relationship: '' });
    
    const handleAddBeneficiary = async () => {
        console.log('Current userId for beneficiary:', userId);
        
        if (!userId) {
            console.error('No userId found for beneficiary');
            return;
        }
        
        try {
            const beneficiaryData = {
                Id: '',
                OwnerId: userId,
                Name: newBeneficiary.name,
                Email: newBeneficiary.email,
                PhoneNumber: newBeneficiary.phone,
                Relation: newBeneficiary.relationship,
                ConditionType: 'OnDate',
                ConditionValue: new Date().toISOString(),
                Status: 'Dormant'
            };
            await createBeneficiary(() => beneficiariesAPI.create(beneficiaryData));
            setNewBeneficiary({ name: '', email: '', phone: '', relationship: '' });
            setShowAddModal(false);
            await refetch();
        } catch (err) {
            console.error('Failed to create beneficiary:', err);
        }
    };



    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2">Loading beneficiaries...</span>
            </div>
        );
    }

    if (error && !error.includes('404') && !error.includes('not found')) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading beneficiaries: {error}
            </div>
        );
    };
    
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold">Beneficiaries</h2>
                <button 
                    onClick={() => setShowAddModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md flex items-center"
                >
                    <i data-feather="plus" className="mr-2"></i> Add Beneficiary
                </button>
            </div>
            
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Name</th>
                            <th className="py-3 px-4 text-left">Email</th>
                            <th className="py-3 px-4 text-left">Phone</th>
                            <th className="py-3 px-4 text-left">Relationship</th>
                            <th className="py-3 px-4 text-left">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(beneficiaries && beneficiaries.length > 0) ? beneficiaries.map(beneficiary => (
                            <tr key={beneficiary.Id || beneficiary.id} className="border-t">
                                <td className="py-3 px-4">{beneficiary.Name || beneficiary.name || beneficiary.FullName}</td>
                                <td className="py-3 px-4">{beneficiary.Email || beneficiary.email}</td>
                                <td className="py-3 px-4">{beneficiary.PhoneNumber || beneficiary.phoneNumber || beneficiary.phone || 'N/A'}</td>
                                <td className="py-3 px-4">{beneficiary.Relation || beneficiary.relation || beneficiary.Relationship || beneficiary.relationship}</td>
                                <td className="py-3 px-4">
                                    {(() => {
                                        const status = beneficiary.Status || beneficiary.status || 'Dormant';
                                        const statusColors = {
                                            'Active': 'bg-green-100 text-green-800',
                                            'Dormant': 'bg-gray-100 text-gray-800',
                                            'Pending': 'bg-yellow-100 text-yellow-800',
                                            'Rejected': 'bg-red-100 text-red-800',
                                            'Declined': 'bg-red-100 text-red-800'
                                        };
                                        const colorClass = statusColors[status] || 'bg-gray-100 text-gray-800';
                                        return (
                                            <span className={`px-2 py-1 rounded-full text-xs ${colorClass}`}>
                                                {status}
                                            </span>
                                        );
                                    })()
                                }</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan="5" className="py-8 text-center text-gray-500">
                                    No beneficiaries found. Click "Add Beneficiary" to get started.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold">Add Beneficiary</h3>
                            <button onClick={() => setShowAddModal(false)}>
                                <i data-feather="x" className="w-6 h-6"></i>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-gray-700 mb-1">Full Name</label>
                                <input 
                                    type="text" 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newBeneficiary.name}
                                    onChange={(e) => setNewBeneficiary({...newBeneficiary, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Email *</label>
                                <input 
                                    type="email" 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newBeneficiary.email}
                                    onChange={(e) => setNewBeneficiary({...newBeneficiary, email: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Phone Number</label>
                                <input 
                                    type="tel" 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newBeneficiary.phone}
                                    onChange={(e) => setNewBeneficiary({...newBeneficiary, phone: e.target.value})}
                                    placeholder="Optional"
                                />
                            </div>
                            <div>
                                <label className="block text-gray-700 mb-1">Relationship</label>
                                <input 
                                    type="text" 
                                    className="w-full px-3 py-2 border rounded-md"
                                    value={newBeneficiary.relationship}
                                    onChange={(e) => setNewBeneficiary({...newBeneficiary, relationship: e.target.value})}
                                />
                            </div>
                            <div className="flex space-x-3">
                                <button 
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-md"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleAddBeneficiary}
                                    disabled={createLoading}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                                >
                                    {createLoading ? 'Adding...' : 'Add Beneficiary'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function OwnerSettingsTab() {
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
                    {activeSettingsTab === 'profile' && <UpdateProfileSection />}
                    {activeSettingsTab === 'password' && <ChangePasswordSection />}
                    {activeSettingsTab === '2fa' && <TwoFactorAuthSection />}
                </div>
            </div>
        </div>
    );
}

function UpdateProfileSection() {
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
                console.log('Admin API returned user:', user);
                
                // Override with sessionStorage value if available
                const sessionTwoFA = sessionStorage.getItem('twoFAEnabled');
                if (sessionTwoFA !== null) {
                    user.TwoFAEnabled = sessionTwoFA === 'true';
                    console.log('Using session TwoFAEnabled:', user.TwoFAEnabled);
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
                Role: sessionStorage.getItem('userRole') || 'Owner',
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

function ChangePasswordSection() {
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
            console.log('Starting password change process...');
            
            // Verify current password
            console.log('Verifying current password...');
            const verifyResponse = await fetch(`http://localhost:5005/api/Owner/${userId}/verify-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    Password: passwordData.currentPassword
                })
            });
            
            console.log('Verify response status:', verifyResponse.status);
            
            if (!verifyResponse.ok) {
                const errorText = await verifyResponse.text();
                console.error('Verify password failed:', errorText);
                alert('Failed to verify current password: ' + errorText);
                return;
            }
            
            const verifyResult = await verifyResponse.json();
            console.log('Verify result:', verifyResult);
            
            if (!verifyResult.isValid) {
                alert('Current password is incorrect');
                return;
            }
            
            // Update password
            console.log('Updating password...');
            const updateData = {
                Id: userId,
                PasswordHash: passwordData.newPassword,
                FullName: sessionStorage.getItem('userFullName'),
                Email: sessionStorage.getItem('userEmail'),
                PhoneNumber: sessionStorage.getItem('userPhone'),
                Role: sessionStorage.getItem('userRole'),
                IsActive: 'Active'
            };
            
            console.log('Update data:', updateData);
            
            const response = await fetch(`http://localhost:5005/api/Owner/${userId}/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });
            
            console.log('Update response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Password update failed:', errorText);
                throw new Error('Failed to change password: ' + errorText);
            }
            
            const result = await response.json();
            console.log('Password update result:', result);
            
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
                    className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md disabled:opacity-50"
                >
                    {changeLoading ? 'Changing...' : 'Change Password'}
                </button>
            </div>
        </div>
    );
}

function TwoFactorAuthSection() {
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
            // Always use session storage value
            const sessionTwoFA = sessionStorage.getItem('twoFAEnabled') === 'true';
            console.log('Profile loaded, using session TwoFAEnabled:', sessionTwoFA);
            setTwoFactorEnabled(sessionTwoFA);
        }
    }, [profileData]);
    
    const handleToggle2FA = async () => {
        try {
            const response = await usersAPI.toggle2FA(userId, !twoFactorEnabled);
            const newState = !twoFactorEnabled;
            setTwoFactorEnabled(newState);
            sessionStorage.setItem('twoFAEnabled', newState.toString());
            
            // Update profile data immediately
            setProfileData(prev => ({ ...prev, TwoFAEnabled: newState }));
            
            // Force reload after delay to confirm database update
            setTimeout(async () => {
                const freshResponse = await fetch(`http://localhost:5005/api/admin/users`);
                const users = await freshResponse.json();
                const user = users.find(u => u.Id === userId || u.id === userId);
                console.log('Fresh user TwoFAEnabled after toggle:', user?.TwoFAEnabled);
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
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
            </div>
        </div>
    );
}

function OwnerLogsTab() {
    const userId = sessionStorage.getItem('userId');
    console.log('OwnerLogsTab userId:', userId);
    const { data: logs, loading, error } = useApi(() => {
        console.log('Fetching audit logs for userId:', userId);
        return fetch(`http://localhost:5005/api/audit/user/${userId}`)
            .then(res => {
                console.log('Audit logs response status:', res.status);
                return res.json();
            })
            .then(data => {
                console.log('Audit logs data:', data);
                return data;
            });
    }, [userId]);

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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

export default OwnerDashboard;