import React, { useState } from 'react';
import useStore from '../../store/useStore';

// --- Icons ---
const SunIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.95-4.22l-1.591 1.591M5.25 12H3m4.22-4.95l-1.591-1.591M12 6a3.75 3.75 0 100 7.5 3.75 3.75 0 000-7.5z" />
    </svg>
);
const MoonIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25c0 5.385 4.365 9.75 9.75 9.75 2.138 0 4.127-.69 5.752-1.848z" />
    </svg>
);
const ArcadiaIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.624l.259 1.035.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 18l1.036.259a3.375 3.375 0 002.455 2.456z" />
    </svg>
);
const TeaIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4-2.245 4.5 4.5 0 011.13-2.245c.468-.468.92-.92 1.354-1.354m.343-3.746a3 3 0 015.78-1.128 2.25 2.25 0 002.4 2.245 4.5 4.5 0 00-1.13 2.245c-.468.468-.92.92-1.354 1.354m0-4.493c.468.468.92.92 1.354 1.354" />
    </svg>
);
const MatchaIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4-2.245 4.5 4.5 0 011.13-2.245c.468-.468.92-.92 1.354-1.354m.343-3.746a3 3 0 015.78-1.128 2.25 2.25 0 002.4 2.245 4.5 4.5 0 00-1.13 2.245c-.468.468-.92.92-1.354 1.354m0-4.493c.468.468.92.92 1.354 1.354" />
    </svg>
);

const ThemeSwitcher: React.FC<{ className?: string; direction?: 'up' | 'down' }> = ({ className, direction = 'up' }) => {
    const { theme, setTheme } = useStore();
    const [isOpen, setIsOpen] = useState(false);
    const themes = [
        { name: 'light', icon: <TeaIcon /> },
        { name: 'dark', icon: <MoonIcon /> },
        { name: 'arcadia', icon: <ArcadiaIcon /> },
        { name: 'tea', icon: <SunIcon /> },
        { name: 'matcha', icon: <MatchaIcon /> }
    ];
    const currentTheme = themes.find(t => t.name === theme);

    return (
        <div className={`relative ${className}`}>
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex items-center justify-center p-2 rounded-md bg-inner-component text-secondary hover:text-accent transition-colors duration-200">
                {currentTheme?.icon}
                <span className="ml-2 capitalize">{currentTheme?.name} Mode</span>
            </button>
            {isOpen && (
                <div className={`absolute w-full bg-component rounded-md shadow-lg border border-border-medium z-10 ${direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
                    {themes.map(t => (
                        <button
                            key={t.name}
                            onClick={() => {
                                setTheme(t.name as 'light' | 'dark' | 'arcadia' | 'tea' | 'matcha');
                                setIsOpen(false);
                            }}
                            className="w-full flex items-center p-2 text-left text-secondary hover:bg-inner-component hover:text-accent"
                        >
                            {t.icon}
                            <span className="ml-2 capitalize">{t.name}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ThemeSwitcher;
