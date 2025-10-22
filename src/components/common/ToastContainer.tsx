import React from 'react';
import { useAppContext } from '../../contexts/AppContext';
import Toast from './Toast';

const ToastContainer: React.FC = () => {
    const { toasts, addToast } = useAppContext();

    return (
        <div 
            aria-live="assertive" 
            className="fixed inset-0 flex flex-col items-end px-4 py-6 pointer-events-none sm:p-6 sm:items-end z-[1000]"
        >
            {toasts.map((toast) => (
                <Toast
                    key={toast.id}
                    message={toast.message}
                    type={toast.type}
                />
            ))}
        </div>
    );
};

export default ToastContainer;