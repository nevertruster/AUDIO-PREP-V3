import React, { useState } from 'react';
import { AppContextProvider, useAppContext } from './contexts/AppContext';
import { auth } from './firebase';
import { signOut } from 'firebase/auth';
import type { ViewType } from './types';
import DashboardView from './components/views/DashboardView';
import EquipmentView from './components/views/EquipmentView';
import DiagramView from './components/views/DiagramView';
import RackBuilderView from './components/views/RackBuilderView';
import AttachmentsView from './components/views/AttachmentsView';
import StageplotView from './components/views/StageplotView';
import SaveExportView from './components/views/SaveExportView';
import SummaryView from './components/views/SummaryView';
import PersonnelView from './components/views/PersonnelView';
import Logo from './components/common/Logo';
import ToastContainer from './components/common/ToastContainer';
import NotificationBell from './components/common/NotificationBell';
import ProjectsView from './components/views/ProjectsView';
import AuthView from './components/views/AuthView';

import IncidentsView from './components/views/IncidentsView';

// --- Icons ---
const SunIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.706-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 14.95l.707-.707a1 1 0 011.414 1.414l-.707.707a1 1 0 01-1.414-1.414zM4 11a1 1 0 100-2H3a1 1 0 100 2h1z" clipRule="evenodd" /></svg>
);
const MoonIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" /></svg>
);
const HomeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>
);
const SaveIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 13.5A1.5 1.5 0 014 12V6.5A1.5 1.5 0 015.5 5h9A1.5 1.5 0 0116 6.5V12a1.5 1.5 0 01-1.5 1.5h-9z" opacity="0.3" /><path fillRule="evenodd" d="M10 2a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0V4.34l-3.22 3.22a.75.75 0 11-1.06-1.06l3.5-3.5a.75.75 0 011.06 0l3.5 3.5a.75.75 0 11-1.06 1.06L11.25 4.34V6.25a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 2zM5.62 14.15c-.94.3-1.62.8-1.62 1.35 0 .55.68 1 1.62 1.35.94.3 2.24.4 3.88.4s2.94-.1 3.88-.4c.94-.3 1.62-.8 1.62-1.35 0-.55-.68-1-1.62-1.35A11.02 14 10 14a11.02 14 0 00-4.38.15z" clipRule="evenodd" /></svg>
);
const UserIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd" /></svg>
);
const LogoutIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" /></svg>
);

const ProjectEditorView: React.FC = () => {
    const [currentView, setCurrentView] = useState<ViewType>('dashboard');
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const { theme, toggleTheme, deselectProject, eventData, addToast, currentUser } = useAppContext();

    const handleConfirmSave = () => addToast('Project saved locally!', 'success');
    const handleLogout = async () => {
        try {
            await signOut(auth);
            addToast('You have been logged out.', 'info');
        } catch (error) {
            addToast('Error logging out.', 'error');
        }
    };

    const renderView = () => {
        switch (currentView) {
            case 'dashboard': return <DashboardView />; case 'cabling': return <EquipmentView />;
            case 'coordination': return <DiagramView />; case 'rack_builder': return <RackBuilderView />;
            case 'attachments': return <AttachmentsView />; case 'stageplot': return <StageplotView />;
            case 'summary': return <SummaryView />; case 'personnel': return <PersonnelView />;
            case 'save_export': return <SaveExportView />;
            case 'incidents': return <IncidentsView />;
            default: return <DashboardView />;
        }
    };

    const NavLink = ({ view, children }: { view: ViewType, children: React.ReactNode }) => (
        <button onClick={() => { setCurrentView(view); setSidebarOpen(false); }} className={`nav-link w-full text-left transition-colors duration-200 ${currentView === view ? 'button-primary' : 'text-secondary'}`}>{children}</button>
    );

    return (
        <div className="flex h-screen text-primary">
            <div className={`sidebar fixed inset-y-0 left-0 z-30 w-64 shadow-lg transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col`}>
                <div className="p-5 flex items-center justify-center border-b border-component"><Logo className="h-60 w-auto" /></div>
                <div className="p-4 border-b border-component">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-lg font-bold text-primary truncate" title={eventData.name}>{eventData.name}</h2>
                            <p className="text-sm text-secondary truncate" title={eventData.location}>{eventData.location}</p>
                        </div>
                        <button onClick={handleConfirmSave} className="p-2 rounded-full text-secondary hover:bg-accent hover:text-white transition-colors flex-shrink-0" title="Confirm Local Save (Auto-saves enabled)"><SaveIcon /></button>
                    </div>
                </div>
                <nav className="p-3 space-y-2 flex-1 overflow-y-auto">
                    <button onClick={deselectProject} className="nav-link w-full text-left flex items-center text-secondary"><HomeIcon /> All Projects</button>
                    <div className="w-full h-px bg-border-light my-2"></div>
                    <NavLink view="dashboard">Dashboard</NavLink><NavLink view="cabling">Cabling</NavLink>
                    <NavLink view="coordination">Diagram</NavLink><NavLink view="rack_builder">Rack Builder</NavLink>
                    <NavLink view="attachments">Attachments</NavLink><NavLink view="stageplot">Stageplot</NavLink>
                                        <NavLink view="summary">Summary</NavLink>
                                        <NavLink view="personnel">Personnel</NavLink>
                                        <NavLink view="incidents">Incidencias</NavLink>
                                        <NavLink view="save_export">Save & Export</NavLink>
                </nav>
                <div className="p-4 border-t border-component space-y-4">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <UserIcon />
                            <span className="text-sm font-medium text-secondary truncate" title={currentUser?.email || 'User'}>{currentUser?.email || 'User'}</span>
                        </div>
                        <NotificationBell />
                        <button onClick={handleLogout} className="p-2 rounded-full text-secondary hover:bg-red-500 hover:text-white transition-colors" title="Logout"><LogoutIcon /></button>
                    </div>
                    <button onClick={toggleTheme} className="w-full flex items-center justify-center p-2 rounded-md bg-inner-component text-secondary hover:text-accent transition-colors duration-200">
                        {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                        <span className="ml-2 capitalize">{theme === 'light' ? 'Dark' : 'Light'} Mode</span>
                    </button>
                </div>
            </div>
            <main className="flex-1 p-4 md:p-8 overflow-y-auto">
                <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="md:hidden fixed top-4 left-4 z-40 bg-component p-2 rounded-md shadow-lg">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                </button>
                <div key={currentView} className="content-fade-in">{renderView()}</div>
            </main>
        </div>
    );
};

const AppRouter: React.FC = () => {
    const { activeProjectId, currentUser, isLoadingAuth } = useAppContext();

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
    
    return (
        <>
            {activeProjectId ? <ProjectEditorView /> : <ProjectsView />}
            <ToastContainer />
        </>
    );
};

const App: React.FC = () => (
    <AppContextProvider>
        <AppRouter />
    </AppContextProvider>
);

export default App;