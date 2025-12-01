import React from 'react';
import { activityAPI } from '../services/api';
import { useApi } from '../hooks/useApi';

function AdminActivityTab() {
    const { data: activities, loading, error } = useApi(() => activityAPI.getAll());

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                <span className="ml-2">Loading activities...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                Error loading activities: {error}
            </div>
        );
    };
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-6">System Activity</h2>
            
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-3 px-4 text-left">Action</th>
                            <th className="py-3 px-4 text-left">User</th>
                            <th className="py-3 px-4 text-left">Role</th>
                            <th className="py-3 px-4 text-left">Timestamp</th>
                            <th className="py-3 px-4 text-left">IP Address</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(activities || []).map(activity => (
                            <tr key={activity.id} className="border-t">
                                <td className="py-3 px-4">{activity.Action}</td>
                                <td className="py-3 px-4">{activity.UserId}</td>
                                <td className="py-3 px-4">
                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                        activity.Entity === 'Admin' 
                                            ? 'bg-red-100 text-red-800'
                                            : activity.Entity === 'Owner'
                                            ? 'bg-blue-100 text-blue-800'
                                            : 'bg-green-100 text-green-800'
                                    }`}>
                                        {activity.Entity}
                                    </span>
                                </td>
                                <td className="py-3 px-4">{new Date(activity.Timestamp).toLocaleString()}</td>
                                <td className="py-3 px-4">{activity.IPAddress}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-6 bg-blue-50 p-4 rounded-md">
                <h3 className="font-medium text-blue-800 mb-2">System Monitoring</h3>
                <p className="text-blue-700 text-sm">
                    All system activities are logged and monitored for security purposes. Activities are retained for 90 days.
                </p>
            </div>
        </div>
    );
}

export default AdminActivityTab;