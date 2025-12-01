import React from 'react';
import { getSession } from '../utils/session';

function SessionDebug() {
    const session = getSession();
    
    return (
        <div className="fixed bottom-4 left-4 bg-gray-800 text-white p-4 rounded-lg text-xs max-w-xs">
            <h4 className="font-bold mb-2">Session Debug</h4>
            <div>Token: {session.token ? 'Present' : 'Missing'}</div>
            <div>Role: {session.role || 'None'}</div>
            <div>User ID: {session.userId || 'None'}</div>
            <div>2FA: {session.twoFAEnabled || 'false'}</div>
        </div>
    );
}

export default SessionDebug;