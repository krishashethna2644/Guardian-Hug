import React, { useState, useEffect } from 'react';

function DocumentsPage({ assetId }) {
    const userId = sessionStorage.getItem('userId');
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchDocuments = async () => {
        try {
            const response = await fetch(`http://localhost:5005/api/Owner/${userId}/assets/${assetId}/documents`);
            const data = await response.json();
            console.log('Raw documents data:', data);
            setDocuments(data || []);
        } catch (err) {
            console.error('Error fetching documents:', err);
            setDocuments([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (userId && assetId) {
            fetchDocuments();
        }
    }, [userId, assetId]);

    const handleDelete = async (docId) => {
        if (!docId) {
            alert('Document ID missing');
            return;
        }
        
        if (confirm('Delete this document?')) {
            try {
                const response = await fetch(`http://localhost:5005/api/Owner/${userId}/documents/${docId}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    await fetchDocuments();
                } else {
                    alert('Delete failed');
                }
            } catch (err) {
                alert('Delete error: ' + err);
            }
        }
    };

    if (loading) return <div className="p-8">Loading...</div>;

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Asset Documents</h1>
                <button 
                    onClick={() => window.close()}
                    className="bg-gray-600 text-white px-4 py-2 rounded"
                >
                    Close
                </button>
            </div>

            {documents.length === 0 ? (
                <p className="text-gray-500">No documents found for this asset.</p>
            ) : (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="min-w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">File Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Uploaded</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {documents.map((doc, index) => (
                                <tr key={doc.Id || index}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {doc.FileName || 'Unknown'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {doc.FileType || 'Unknown'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {doc.FileSize ? Math.round(doc.FileSize / 1024) + ' KB' : 'Unknown'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {doc.UploadedDate ? new Date(doc.UploadedDate).toLocaleDateString() : 'Unknown'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        {doc.FileUrl && (
                                            <a 
                                                href={doc.FileUrl} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-indigo-600 hover:text-indigo-900 mr-4"
                                            >
                                                View
                                            </a>
                                        )}
                                        <button 
                                            onClick={() => handleDelete(doc.Id)}
                                            className="text-red-600 hover:text-red-900"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default DocumentsPage;