import React from 'react';
import { Eye } from 'react-feather';

function AdminVerificationsTab({ verifications, loading, error, onReview }) {
    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                <span className="ml-2">Loading verifications...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading verifications: {error}
            </div>
        );
    }

    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">Verification Requests</h2>
            
            {verifications.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    No verification requests found.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="py-3 px-4 text-left">Beneficiary</th>
                                <th className="py-3 px-4 text-left">Owner</th>
                                <th className="py-3 px-4 text-left">Date Submitted</th>
                                <th className="py-3 px-4 text-left">Status</th>
                                <th className="py-3 px-4 text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {verifications.map(verification => (
                                <tr key={verification.id} className="border-t">
                                    <td className="py-3 px-4">{verification.BeneficiaryId}</td>
                                    <td className="py-3 px-4">{verification.UploadUserId}</td>
                                    <td className="py-3 px-4">{new Date(verification.CreatedAt).toLocaleDateString()}</td>
                                    <td className="py-3 px-4">
                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                            verification.Status === 'Approved' 
                                                ? 'bg-green-100 text-green-800'
                                                : verification.Status === 'Rejected'
                                                ? 'bg-red-100 text-red-800'
                                                : 'bg-yellow-100 text-yellow-800'
                                        }`}>
                                            {verification.Status}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4">
                                        <button 
                                            onClick={() => onReview(verification)}
                                            className="text-blue-600 hover:text-blue-800 flex items-center"
                                        >
                                            <Eye className="w-4 h-4 mr-1" /> Review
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

export default AdminVerificationsTab;