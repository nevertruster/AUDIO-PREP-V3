import useStore from '../../store/useStore';
import Toast from './Toast';

const ToastContainer: React.FC = () => {
    const { toasts } = useStore();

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