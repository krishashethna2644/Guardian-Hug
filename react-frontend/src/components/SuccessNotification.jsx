import React, { useEffect } from 'react';
import { CheckCircle, X } from 'react-feather';

function SuccessNotification({ message, onClose, duration = 5000 }) {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);

        return () => clearTimeout(timer);
    }, [onClose, duration]);

    return (
        <div className="fixed top-4 right-4 bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg z-50 max-w-sm">
            <div className="flex items-start">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                <div className="flex-1">
                    <p className="text-sm font-medium text-green-800">{message}</p>
                </div>
                <button
                    onClick={onClose}
                    className="ml-3 text-green-400 hover:text-green-600"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}

export default SuccessNotification;