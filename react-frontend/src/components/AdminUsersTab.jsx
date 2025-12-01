import React, { useState } from 'react';
import { Edit, Pause, Play, Trash2 } from 'react-feather';
import { usersAPI } from '../services/api';
import { useApi, useApiMutation } from '../hooks/useApi';

function AdminUsersTab() {
    const { data: users, loading, error, refetch } = useApi(() => usersAPI.getAll());
    const { mutate: updateUser, loading: updateLoading } = useApiMutation();

    const handleUserAction = async (userId, action) => {
        try {
            if (action === 'suspend') {
                await updateUser(() => usersAPI.suspend(userId));
            } else if (action === 'activate') {
                await updateUser(() => usersAPI.activate(userId));
            } else if (action === 'delete') {
                await updateUser(() => usersAPI.delete(userId));
            }
            await refetch();
        } catch (err) {
            console.error('Failed to update user:', err);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                <span className="ml-2">Loading users...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading users: {error}
            </div>
        );
    };
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">User Management</h2>
            
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Name</th>
                            <th className="py-3 px-4 text-left">Role</th>
                            <th className="py-3 px-4 text-left">Email</th>
                            <th className="py-3 px-4 text-left">Status</th>
                            <th className="py-3 px-4 text-left">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(users || []).map(user => (
                            <tr key={user.id} className="border-t">
                                <td className="py-3 px-4">{user.FullName}</td>
                                <td className="py-3 px-4">
                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                        user.Role === 'Owner' 
                                            ? 'bg-blue-100 text-blue-800'
                                            : user.Role === 'Admin'
                                            ? 'bg-red-100 text-red-800'
                                            : 'bg-green-100 text-green-800'
                                    }`}>
                                        {user.Role}
                                    </span>
                                </td>
                                <td className="py-3 px-4">{user.Email}</td>
                                <td className="py-3 px-4">
                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                        user.IsActive === 'Active' 
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                    }`}>
                                        {user.IsActive}
                                    </span>
                                </td>
                                <td className="py-3 px-4">
                                    <div className="flex space-x-3">
                                        <button 
                                            className="text-blue-600 hover:text-blue-800"
                                            disabled={updateLoading}
                                        >
                                            <Edit className="w-4 h-4" />
                                        </button>
                                        <button 
                                            className="text-yellow-600 hover:text-yellow-800"
                                            disabled={updateLoading}
                                            onClick={() => handleUserAction(user.Id, user.IsActive === 'Active' ? 'suspend' : 'activate')}
                                        >
                                            {user.IsActive === 'Active' ? (
                                                <Pause className="w-4 h-4" />
                                            ) : (
                                                <Play className="w-4 h-4" />
                                            )}
                                        </button>
                                        <button 
                                            className="text-red-600 hover:text-red-800"
                                            disabled={updateLoading}
                                            onClick={() => handleUserAction(user.Id, 'delete')}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default AdminUsersTab;