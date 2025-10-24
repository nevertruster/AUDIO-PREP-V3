import React, { useState, useRef, useEffect } from 'react';
import useStore from '../../store/useStore';
import type { Notification } from '../../types';

const NotificationIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
);

const NotificationBell: React.FC = () => {
    const { notifications, markNotificationAsRead, clearAllNotifications } = useStore();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const unreadCount = notifications.filter(n => !n.read).length;

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button onClick={() => setIsOpen(!isOpen)} className="relative p-2 rounded-full text-secondary hover:bg-accent hover:text-white transition-colors">
                <NotificationIcon />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center animate-bounce-once" style={{ animation: 'bounce 1s infinite' }}>
                        {unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-xs sm:max-w-sm bg-component rounded-lg shadow-lg border border-component z-50 origin-top-right animate-fade-in-down">
                    <div className="flex justify-between items-center p-3 border-b border-component">
                        <h3 className="font-bold text-primary">Notifications</h3>
                        {notifications.length > 0 && (
                            <button onClick={clearAllNotifications} className="text-xs text-accent hover:underline">Clear All</button>
                        )}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <p className="text-secondary text-center py-4">No notifications yet.</p>
                        ) : (
                            notifications.map(notification => (
                                <div
                                    key={notification.id}
                                    onClick={() => markNotificationAsRead(notification.id)}
                                    className={`p-3 border-b border-component last:border-b-0 hover:bg-inner-component cursor-pointer transition-colors ${!notification.read ? 'font-bold bg-blue-50/10' : 'text-secondary'}`}
                                >
                                    <p className="text-sm">{notification.message}</p>
                                    <p className="text-xs text-secondary mt-1">{new Date(notification.timestamp).toLocaleString()}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;