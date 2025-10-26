import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from './store/useStore';
import { auth, db } from './firebase';
import { signOut } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import type { ViewType, Technician } from './types';
import { AppInitializer } from './AppInitializer';

// Import Views
import DashboardView from './components/views/DashboardView';
import EquipmentView from './components/views/EquipmentView';
import DiagramView from './components/views/DiagramView';
import RackBuilderView from './components/views/RackBuilderView';
import AttachmentsView from './components/views/AttachmentsView';
import StageplotView from './components/views/StageplotView';
import SaveExportView from './components/views/SaveExportView';
import SummaryView from './components/views/SummaryView';
import PersonnelView from './components/views/PersonnelView';
import ProjectsView from './components/views/ProjectsView';
import AuthView from './components/views/AuthView';
import IncidentsView from './components/views/IncidentsView';
import TransportView from './components/views/TransportView';
import AdminLogView from './components/views/AdminLogView';
import TechnicianForm from './components/views/TechnicianForm';
import TechniciansView from './components/views/TechniciansView';

// Import Common Components
import Logo from './components/common/Logo';
import ToastContainer from './components/common/ToastContainer';
import NotificationBell from './components/common/NotificationBell';
import Modal from './components/common/Modal';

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
const ArcadiaIcon = () => ( // Using Sparkles for Arcadia
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.624l.259 1.035.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 18l1.036.259a3.375 3.375 0 002.455 2.456z" />
    </svg>
);
const TeaIcon = () => ( // Using PaintBrush for "Tea" theme
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4-2.245 4.5 4.5 0 011.13-2.245c.468-.468.92-.92 1.354-1.354m.343-3.746a3 3 0 015.78-1.128 2.25 2.25 0 002.4 2.245 4.5 4.5 0 00-1.13 2.245c-.468.468-.92.92-1.354 1.354m0-4.493c.468.468.92.92 1.354 1.354" />
    </svg>
);
const HomeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h7.5" />
    </svg>
);
const UserIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);
const LogoutIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
    </svg>
);

const ThemeSwitcher = () => {
    const { theme, setTheme } = useStore();
    const [isOpen, setIsOpen] = useState(false);
    const themes = [
        { name: 'light', icon: <TeaIcon /> },
        { name: 'dark', icon: <MoonIcon /> },
        { name: 'arcadia', icon: <ArcadiaIcon /> },
        { name: 'tea', icon: <SunIcon /> }
    ];
    const currentTheme = themes.find(t => t.name === theme);

    return (
        <div className="relative">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex items-center justify-center p-2 rounded-md bg-inner-component text-secondary hover:text-accent transition-colors duration-200">
                {currentTheme?.icon}
                <span className="ml-2 capitalize">{currentTheme?.name} Mode</span>
            </button>
            {isOpen && (
                <div className="absolute bottom-full mb-2 w-full bg-component rounded-md shadow-lg border border-border-medium">
                    {themes.map(t => (
                        <button
                            key={t.name}
                            onClick={() => {
                                setTheme(t.name as 'light' | 'dark' | 'arcadia' | 'tea');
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

const NavLink: React.FC<{ view: ViewType; currentView: ViewType; onClick: () => void; children: React.ReactNode; }> = ({ view, currentView, onClick, children }) => (
    <button onClick={onClick} className={`nav-link w-full text-left transition-colors duration-200 ${currentView === view ? 'button-primary' : 'text-secondary'}`}>
        {children}
    </button>
);

import TasksView from './components/views/TasksView';

const SidebarNav: React.FC<{
    currentView: ViewType;
    onNavigate: (view: ViewType) => void;
    onGoHome: () => void;
    isCurrentUserAdmin: boolean;
}> = React.memo(({ currentView, onNavigate, onGoHome, isCurrentUserAdmin }) => {
    const { t } = useTranslation();
    return (
        <nav className="p-3 space-y-2 flex-1 overflow-y-auto">
            <button onClick={onGoHome} className="nav-link w-full text-left flex items-center text-secondary"><HomeIcon /> {t('nav.all_projects')}</button>
            <div className="w-full h-px bg-border-light my-2"></div>
            <NavLink view="dashboard" currentView={currentView} onClick={() => onNavigate('dashboard')}>{t('nav.dashboard')}</NavLink>
            <NavLink view="tasks" currentView={currentView} onClick={() => onNavigate('tasks')}>{t('nav.tasks')}</NavLink>
            <NavLink view="cabling" currentView={currentView} onClick={() => onNavigate('cabling')}>{t('nav.cabling')}</NavLink>
            <NavLink view="coordination" currentView={currentView} onClick={() => onNavigate('coordination')}>{t('nav.diagram')}</NavLink>
            <NavLink view="rack_builder" currentView={currentView} onClick={() => onNavigate('rack_builder')}>{t('nav.rack_builder')}</NavLink>
            <NavLink view="attachments" currentView={currentView} onClick={() => onNavigate('attachments')}>{t('nav.attachments')}</NavLink>
            <NavLink view="stageplot" currentView={currentView} onClick={() => onNavigate('stageplot')}>{t('nav.stageplot')}</NavLink>
            <NavLink view="summary" currentView={currentView} onClick={() => onNavigate('summary')}>{t('nav.summary')}</NavLink>
            <NavLink view="personnel" currentView={currentView} onClick={() => onNavigate('personnel')}>{t('nav.personnel')}</NavLink>
            <NavLink view="incidents" currentView={currentView} onClick={() => onNavigate('incidents')}>{t('nav.incidents')}</NavLink>
            <NavLink view="transport" currentView={currentView} onClick={() => onNavigate('transport')}>{t('nav.transport')}</NavLink>
            <NavLink view="save_export" currentView={currentView} onClick={() => onNavigate('save_export')}>{t('nav.save_export')}</NavLink>
            {isCurrentUserAdmin && <NavLink view="admin_log" currentView={currentView} onClick={() => onNavigate('admin_log')}>{t('nav.admin_log')}</NavLink>}
        </nav>
    );
});

const ProjectEditorView: React.FC = () => {
    const [currentView, setCurrentView] = useState<ViewType>('dashboard');
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const { setActiveProjectId, eventData, addToast, currentUser, isCurrentUserAdmin, currentUserTechnician, saveProject } = useStore();
    const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);

    

    const handleLogout = async () => {
        try {
            await signOut(auth);
            addToast('You have been logged out.', 'info');
        } catch (error) {
            addToast('Error logging out.', 'error');
        }
    };

    const handleNavigate = (view: ViewType) => {
        setCurrentView(view);
        setSidebarOpen(false);
    };

    const handleSaveProfile = async (data: Partial<Technician>) => {
        if (!currentUser) return;
        try {
            await setDoc(doc(db, 'technicians', currentUser.uid), data, { merge: true });
            addToast('Profile updated successfully!', 'success');
            setIsEditProfileModalOpen(false);
        } catch (error) {
            addToast('Failed to update profile.', 'error');
        }
    };

    const renderView = () => {
        switch (currentView) {
            case 'dashboard': return <DashboardView />;
            case 'tasks': return <TasksView />;
            case 'cabling': return <EquipmentView />;
            case 'coordination': return <DiagramView />;
            case 'rack_builder': return <RackBuilderView />;
            case 'attachments': return <AttachmentsView />;
            case 'stageplot': return <StageplotView />;
            case 'summary': return <SummaryView />;
            case 'personnel': return <PersonnelView />;
            case 'save_export': return <SaveExportView />;
            case 'incidents': return <IncidentsView />;
            case 'transport': return <TransportView />;
            case 'admin_log': return <AdminLogView />;
            default: return <DashboardView />;
        }
    };

    return (
        <div className="flex h-screen text-primary">
            <div className={`sidebar fixed inset-y-0 left-0 z-30 w-64 shadow-lg transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col`}>
                <div className="p-5 flex items-center justify-center border-b border-component"><Logo className="h-60 w-auto" /></div>
                <div className="p-4 text-center border-b border-component overflow-hidden">
                    <h2 className="text-lg font-bold text-primary truncate" title={eventData.name}>{eventData.name}</h2>
                    <p className="text-sm text-secondary truncate" title={eventData.location}>{eventData.location}</p>
                </div>
                <SidebarNav 
                    currentView={currentView} 
                    onNavigate={handleNavigate}
                    onGoHome={() => setActiveProjectId(null)}
                    isCurrentUserAdmin={isCurrentUserAdmin}
                />
                <div className="p-4 border-t border-component space-y-4">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 overflow-hidden min-w-0">
                            <UserIcon />
                            <span className="text-sm font-medium text-secondary truncate" title={currentUser?.email || 'User'}>{currentUser?.email || 'User'}</span>
                        </div>
                        <button onClick={() => setIsEditProfileModalOpen(true)} className="text-xs font-semibold text-accent hover:underline">Edit Profile</button>
                    </div>
                    <ThemeSwitcher />
                </div>
            </div>
            <main className="flex-1 flex flex-col overflow-y-auto">
                <header className="flex items-center justify-between p-4 border-b border-component">
                    <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="md:hidden bg-component p-2 rounded-md shadow-lg">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                    </button>
                    <div className="flex-grow"></div>
                    <div className="flex items-center gap-4">
                        <button onClick={() => saveProject(true)} className="button-primary">Save Project</button>
                        <NotificationBell />
                        <button onClick={handleLogout} className="p-2 rounded-full text-secondary hover:bg-red-500 hover:text-white transition-colors" title="Logout"><LogoutIcon /></button>
                    </div>
                </header>
                <div className="flex-1 p-4 md:p-8 overflow-y-auto">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentView}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                        >
                            {renderView()}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </main>
            {isEditProfileModalOpen && (
                <Modal isOpen={isEditProfileModalOpen} onClose={() => setIsEditProfileModalOpen(false)} title="Edit Your Profile">
                    <TechnicianForm 
                        technician={currentUserTechnician}
                        onSave={handleSaveProfile}
                        onClose={() => setIsEditProfileModalOpen(false)}
                    />
                </Modal>
            )}
        </div>
    );
};

const AppRouter: React.FC = () => {
    const { activeProjectId, currentUser, isLoadingAuth, currentUserTechnician, currentGlobalView, isCurrentUserAdmin } = useStore();

    if (isLoadingAuth) {
        return (
            <div className="flex h-screen w-screen items-center justify-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-accent"></div>
            </div>
        );
    }

    if (!currentUser) {
        return <AuthView />;
    }

    // Admins can bypass the technician form requirement.
    if (!isCurrentUserAdmin && !currentUserTechnician) {
        return <TechnicianForm />;
    }

    let view;
    if (activeProjectId) {
        view = <ProjectEditorView />;
    } else {
        switch (currentGlobalView) {
            case 'technicians':
                view = isCurrentUserAdmin ? <TechniciansView /> : <ProjectsView />;
                break;
            case 'projects':
            default:
                view = <ProjectsView />;
        }
    }
    
    return (
        <>
            {view}
            <ToastContainer />
        </>
    );
};
const App: React.FC = () => {
    return (
        <>
            <AppInitializer />
            <AppRouter />
        </>
    );
};

export default App;