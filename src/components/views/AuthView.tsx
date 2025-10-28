import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    AuthError
} from 'firebase/auth';
import useStore from '../../store/useStore';
import Logo from '../common/Logo';
import Input from '../common/Input';
import Button from '../common/Button';
import ThemeSwitcher from '../common/ThemeSwitcher';

const AuthView: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleAuthError = (err: any) => {
        setIsLoading(false);
        const authError = err as AuthError;
        switch (authError.code) {
            case 'auth/user-not-found':
            case 'auth/wrong-password':
                setError('Invalid email or password.');
                break;
            case 'auth/email-already-in-use':
                setError('An account with this email already exists.');
                break;
            case 'auth/weak-password':
                setError('Password should be at least 6 characters.');
                break;
            default:
                setError('An unexpected error occurred. Please try again.');
        }
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
            }
        } catch (err) {
            handleAuthError(err);
        }
    };

    const handleGoogleSignIn = async () => {
        setIsLoading(true);
        setError('');
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (err) {
            handleAuthError(err);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <header className="text-center mb-8">
                    <Logo className="h-48 w-auto mx-auto" />
                    <h1 className="text-3xl font-bold mt-4 text-primary">Welcome Back</h1>
                    <p className="text-secondary mt-2">Sign in to manage your projects.</p>
                </header>
                
                <div className="bg-component p-8 rounded-lg shadow-xl">
                    <div className="flex border-b border-component mb-6">
                        <button onClick={() => setIsLogin(true)} className={`w-1/2 py-3 text-sm font-bold ${isLogin ? 'border-b-2 border-accent text-accent' : 'text-secondary'}`}>
                            Sign In
                        </button>
                        <button onClick={() => setIsLogin(false)} className={`w-1/2 py-3 text-sm font-bold ${!isLogin ? 'border-b-2 border-accent text-accent' : 'text-secondary'}`}>
                            Sign Up
                        </button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Input label="Email Address" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                        <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                        
                        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
                        </Button>
                    </form>

                    <div className="my-6 flex items-center">
                        <div className="flex-grow bg-border-light h-px"></div>
                        <span className="mx-4 text-xs text-secondary font-semibold">OR</span>
                        <div className="flex-grow bg-border-light h-px"></div>
                    </div>

                    <button onClick={handleGoogleSignIn} disabled={isLoading} className="w-full flex items-center justify-center gap-3 py-2.5 px-4 border border-border-medium rounded-md hover:bg-inner-component transition-colors">
                        <svg className="w-5 h-5" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"></path><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691z"></path><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.223 0-9.64-3.657-11.303-8.653l-6.571 4.819C9.656 39.663 16.318 44 24 44z"></path><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C43.021 36.258 46 30.686 46 24c0-1.341-.138-2.65-.389-3.917z"></path></svg>
                        <span className="text-sm font-semibold text-secondary">Sign in with Google</span>
                    </button>
                </div>

                <div className="mt-8">
                    <ThemeSwitcher />
                </div>
            </div>
        </div>
    );
};

export default AuthView;
