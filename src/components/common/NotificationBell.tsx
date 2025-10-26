import React, { useState, useRef, useEffect } from 'react';
import useStore from '../../store/useStore';
import type { Notification } from '../../types';

const NotificationIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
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