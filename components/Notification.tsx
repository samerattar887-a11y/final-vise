
import React, { useEffect } from 'react';
import { useNotification, Notification as NotificationPayload } from '../contexts/NotificationContext';
import { CheckCircleIcon, XCircleIcon, BellIcon } from './Icons';

const NotificationItem: React.FC<{ notification: NotificationPayload; onDismiss: (id: number) => void }> = ({ notification, onDismiss }) => {
    const { id, message, type } = notification;

    useEffect(() => {
        const timer = setTimeout(() => onDismiss(id), 5000);
        return () => clearTimeout(timer);
    }, [id, onDismiss]);

    const baseClasses = 'relative w-full max-w-sm p-4 my-2 mx-auto rounded-lg shadow-lg flex items-center space-x-2 rtl:space-x-reverse transition-all duration-300 transform animate-fade-in-up';
    const typeClasses = {
        success: 'bg-green-100 border-l-4 border-green-500 text-green-800',
        error: 'bg-red-100 border-l-4 border-red-500 text-red-800',
        info: 'bg-blue-100 border-l-4 border-blue-500 text-blue-800',
    };
    
    const icon = {
        success: <CheckCircleIcon className="h-6 w-6 text-green-500" />,
        error: <XCircleIcon className="h-6 w-6 text-red-500" />,
        info: <BellIcon className="h-6 w-6 text-blue-500" />,
    };

    return (
        <div className={`${baseClasses} ${typeClasses[type]}`}>
            {icon[type]}
            <p className="flex-1 text-sm font-medium">{message}</p>
            <button onClick={() => onDismiss(id)} className="p-1 rounded-full hover:bg-black/10">
                 <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>
        </div>
    );
};


export const NotificationContainer: React.FC = () => {
    const { notifications, removeNotification } = useNotification();

    return (
        <div className="fixed top-5 ltr:right-5 rtl:left-5 z-[100] space-y-3" aria-live="assertive">
            {notifications.map(notification => (
                <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onDismiss={removeNotification}
                />
            ))}
        </div>
    );
};
