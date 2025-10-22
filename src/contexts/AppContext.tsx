import React, { createContext, useState, useContext, useCallback, ReactNode, useEffect, useMemo } from 'react';
import { createNewProjectState } from '../appData';
import type { Project, ProjectState, EventDetails, Equipment, Rack, DiagramState, Attachment, StagePlotState, Contact, ToastMessage, ToastType, AppContextType, Notification, ProjectTemplate, PresenceData } from '../types';
import { useHistoryState } from '../hooks/useHistoryState';
import { auth, db } from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, onSnapshot, doc, setDoc, addDoc, deleteDoc, orderBy, deleteField, updateDoc } from 'firebase/firestore';
import { useDebounce } from '../hooks/useDebounce';

type Theme = 'light' | 'dark';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppContextProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);
    const [projects, setProjects] = useState<Project[]>([]);
    const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
    
    const [theme, setTheme] = useState<Theme>(() => {
        try { const savedTheme = localStorage.getItem('app-theme'); return savedTheme === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
    });
    const [pendingProjectAccess, setPendingProjectAccess] = useState<{ projectId: string; callback: (code: string) => void } | null>(null);
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const [projectTemplates, setProjectTemplates] = useState<ProjectTemplate[]>([]);
    const [presence, setPresence] = useState<PresenceData[]>([]);
    const [grantedAccessProjects, setGrantedAccessProjects] = useState<Set<string>>(new Set());

    const adminEmails = [
        'marcosmejiass@gmail.com',
        'a.aguilera@fluge.es',
        'mshang@fluge.es',
        'rares@fluge.es',
        'jruiz@fluge.es',
        'pgomezllusa@fluge.es',
        'sjabonero@fluge.es',
        'clamadrid@fluge.es',
        'mmejias@fluge.es'
    ];
    const isCurrentUserAdmin = currentUser?.email && adminEmails.includes(currentUser.email);

    // --- Auth & Data Loading ---
    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            setCurrentUser(user);
            setIsLoadingAuth(false);
            if (!user) {
                setProjects([]);
                setActiveProjectId(null);
            }
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!currentUser) return;

        // Listen to the global 'projects' collection instead of a user-specific one
        const q = query(collection(db, 'projects'), orderBy('lastModified', 'desc'));

        const unsubscribeFirestore = onSnapshot(q, (querySnapshot) => {
            const allProjects: Project[] = [];
            querySnapshot.forEach((doc) => {
                allProjects.push({ id: doc.id, ...doc.data() } as Project);
            });
            setProjects(allProjects);
        }, (error) => {
            console.error("Error fetching projects from Firestore:", error);
            addToast("Could not fetch projects.", "error");
        });

        return () => unsubscribeFirestore();
    }, [currentUser]);

    useEffect(() => {
        if (!currentUser) return;

        const q = query(collection(db, 'projectTemplates'), orderBy('createdAt', 'desc'));

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const templates: ProjectTemplate[] = [];
            querySnapshot.forEach((doc) => {
                templates.push({ id: doc.id, ...doc.data() } as ProjectTemplate);
            });
            setProjectTemplates(templates);
        });

        return () => unsubscribe();
    }, [currentUser]);

    const updateMyPresence = useCallback((data: Partial<Omit<PresenceData, 'id'>>) => {
        if (!currentUser || !activeProjectId) return;
        const presenceRef = doc(db, 'projects', activeProjectId, 'presence', currentUser.uid);
        setDoc(presenceRef, {
            ...data,
            name: currentUser.displayName || currentUser.email,
            lastSeen: Date.now(),
        }, { merge: true });
    }, [currentUser, activeProjectId]);

    useEffect(() => {
        if (!currentUser || !activeProjectId) {
            setPresence([]);
            return;
        }

        const presenceCol = collection(db, 'projects', activeProjectId, 'presence');
        const q = query(presenceCol);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newPresence: PresenceData[] = [];
            const now = Date.now();
            snapshot.forEach(doc => {
                const data = doc.data() as Omit<PresenceData, 'id'>;
                if (doc.id !== currentUser.uid && (now - data.lastSeen) < 30000) { // 30 second timeout
                    newPresence.push({ id: doc.id, ...data });
                }
            });
            setPresence(newPresence);
        });

        const interval = setInterval(() => {
            updateMyPresence({});
        }, 15000);

        return () => {
            unsubscribe();
            clearInterval(interval);
        };
    }, [currentUser, activeProjectId, updateMyPresence]);
    
    // --- Theme ---
    useEffect(() => {
        try { localStorage.setItem('app-theme', theme); document.documentElement.setAttribute('data-theme', theme); } catch (e) { console.error('Failed to save theme to localStorage', e); }
    }, [theme]);

    const activeProject = useMemo(() => projects.find(p => p.id === activeProjectId), [projects, activeProjectId]);
    const debouncedActiveProject = useDebounce(activeProject, 1500); // Debounce saves by 1.5 seconds

    // --- Auto-saving debounced project changes to Firestore ---
    useEffect(() => {
        if (debouncedActiveProject && currentUser) {
            const { id, ...projectToSave } = debouncedActiveProject;
            // Save to the global 'projects' collection
            const docRef = doc(db, 'projects', id);
            
            setDoc(docRef, projectToSave, { merge: true }).catch(error => {
                console.error("Error auto-saving project:", error);
                addToast("Error saving project to the cloud.", "error");
            });
        }
    }, [debouncedActiveProject, currentUser]);

    // --- Local State Management for Active Project ---
    const updateActiveProjectData = useCallback((updates: Partial<ProjectState>) => {
        if (!activeProjectId) return;
        setProjects(prevProjects =>
            prevProjects.map(p =>
                p.id === activeProjectId
                    ? {
                        ...p,
                        data: { ...p.data, ...updates },
                        name: updates.eventData?.name || p.data.eventData.name || p.name,
                        lastModified: Date.now()
                      }
                    : p
            )
        );
    }, [activeProjectId]);

    const createSetter = <T extends keyof ProjectState>(field: T) => 
        (updater: React.SetStateAction<ProjectState[T]>) => {
            if (!activeProject) return;
            const currentValue = activeProject.data[field];
            const newValue = typeof updater === 'function' 
                ? (updater as (prevState: ProjectState[T]) => ProjectState[T])(currentValue ?? createNewProjectState()[field]) 
                : updater;
            updateActiveProjectData({ [field]: newValue });
        };
    
    const setEventData = createSetter('eventData');
    const setEquipment = createSetter('equipment');
    const setRacks = createSetter('racks');
    const setAttachments = createSetter('attachments');
    const setContacts = createSetter('contacts');
    const setStaff = createSetter('staff');
    const setTimeLogs = createSetter('timeLogs');
    const setChatMessages = createSetter('chatMessages');
    const setNotifications = createSetter('notifications');
    const setIncidents = createSetter('incidents');

    // --- History State Management ---
    const diagramHistory = useHistoryState(activeProject?.data.diagramState || { shapes: [], arrows: [] }, (newState) => updateActiveProjectData({ diagramState: newState }));
    const stageplotHistory = useHistoryState(activeProject?.data.stageplotState || [], (newState) => updateActiveProjectData({ stageplotState: newState }));

    useEffect(() => {
        if(activeProject) {
            diagramHistory.resetState(activeProject.data.diagramState || { shapes: [], arrows: [] });
            stageplotHistory.resetState(activeProject.data.stageplotState || []);
        } else {
            diagramHistory.resetState({ shapes: [], arrows: [] });
            stageplotHistory.resetState([]);
        }
    }, [activeProjectId, projects]); // depends on projects to get latest activeProject data
    
    // --- UI State Management ---
    const addToast = useCallback((message: string, type: ToastType = 'info') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000);
    }, []);

    const generateAccessCode = (length: number = 6) => {
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        return result;
    };

    const toggleTheme = useCallback(() => setTheme(prev => (prev === 'light' ? 'dark' : 'light')), []);

    // --- Project CRUD ---
    const selectProject = useCallback(async (projectId: string) => {
        const project = projects.find(p => p.id === projectId);
        if (!project) return;

        const adminEmails = [
            'marcosmejiass@gmail',
            'a.aguilera@fluge.es',
            'mshang@fluge.es',
            'rares@fluge.es',
            'jruiz@fluge.es',
            'pgomezllusa@fluge.es',
            'sjabonero@fluge.es',
            'clamadrid@fluge.es',
            'mmejias@fluge.es'
        ];
        const isCurrentUserAdmin = currentUser?.email && adminEmails.includes(currentUser.email);

        if (currentUser?.uid === project.ownerId || !project.data.accessCode || isCurrentUserAdmin || grantedAccessProjects.has(projectId)) {
            setActiveProjectId(projectId);
        } else {
            setPendingProjectAccess({
                projectId,
                callback: (code: string) => {
                    if (project.data.accessCode === code) {
                        setActiveProjectId(projectId);
                        setGrantedAccessProjects(prev => new Set(prev).add(projectId));
                        addToast('Project accessed successfully!', 'success');
                    } else {
                        addToast('Incorrect access code.', 'error');
                    }
                    setPendingProjectAccess(null);
                }
            });
        }
    }, [projects, currentUser, addToast, grantedAccessProjects]);
    const deselectProject = useCallback(() => setActiveProjectId(null), []);
    
    const createProject = useCallback(async (template?: ProjectTemplate) => {
        if (!currentUser || !isCurrentUserAdmin) {
            addToast("Only admins can create projects.", "error");
            return;
        }
        const newProjectData = template ? template.data : createNewProjectState();
        if (template) {
            newProjectData.eventData.name = `${template.name} (copy)`;
        }
        // Generate access code for new projects
        const accessCode = generateAccessCode();
        newProjectData.accessCode = accessCode;

        const projectDoc = {
            name: newProjectData.eventData.name,
            lastModified: Date.now(),
            ownerId: currentUser.uid,
            ownerEmail: currentUser.email || 'Unknown',
            data: newProjectData
        };
        try {
            // Add to the global 'projects' collection
            const docRef = await addDoc(collection(db, 'projects'), projectDoc);
            setActiveProjectId(docRef.id);
            addToast('New project created for everyone!', 'success');
        } catch (error) {
            console.error("Error creating project:", error);
            addToast("Could not create project.", "error");
        }
    }, [currentUser, addToast, isCurrentUserAdmin]);

    const deleteProject = useCallback(async (projectId: string) => {
        if (!currentUser || !isCurrentUserAdmin) {
            addToast("Only admins can delete projects.", "error");
            return;
        }
        if (activeProjectId === projectId) {
            setActiveProjectId(null);
        }
        try {
            // Delete from the global 'projects' collection
            await deleteDoc(doc(db, 'projects', projectId));
            addToast('Project deleted successfully.', 'info');
        } catch (error) {
            console.error("Error deleting project:", error);
            addToast("Could not delete project. You may not be the owner.", "error");
        }
    }, [currentUser, activeProjectId, addToast, isCurrentUserAdmin]);

    const archiveProject = useCallback(async (projectId: string) => {
        if (!currentUser || !isCurrentUserAdmin) {
            addToast("Only admins can archive projects.", "error");
            return;
        }
        try {
            const docRef = doc(db, 'projects', projectId);
            await setDoc(docRef, { isArchived: true, archivedAt: Date.now() }, { merge: true });
            addToast('Project archived.', 'info');
        } catch (error) {
            console.error("Error archiving project:", error);
            addToast("Could not archive project.", "error");
        }
    }, [currentUser, addToast, isCurrentUserAdmin]);

    const unarchiveProject = useCallback(async (projectId: string) => {
        if (!currentUser || !isCurrentUserAdmin) {
            addToast("Only admins can unarchive projects.", "error");
            return;
        }
        try {
            const docRef = doc(db, 'projects', projectId);
            await setDoc(docRef, { isArchived: false, archivedAt: deleteField() }, { merge: true });
            addToast('Project restored from archive.', 'info');
        } catch (error) {
            console.error("Error unarchiving project:", error);
            addToast("Could not unarchive project.", "error");
        }
    }, [currentUser, addToast, isCurrentUserAdmin]);

    const saveProjectAsTemplate = async (templateName: string) => {
        if (!currentUser || !activeProject) {
            addToast('No active project to save as a template.', 'error');
            return;
        }
        const templateData = {
            name: templateName,
            data: activeProject.data,
            createdAt: Date.now(),
            ownerId: currentUser.uid,
            ownerEmail: currentUser.email || 'Unknown',
        };
        try {
            await addDoc(collection(db, 'projectTemplates'), templateData);
            addToast(`'${templateName}' saved as a template!`, 'success');
        } catch (error) {
            console.error("Error saving project as template:", error);
            addToast("Could not save template.", "error");
        }
    };
    
    const addRack = useCallback((rack: Omit<Rack, 'id' | 'equipmentFront' | 'equipmentBack'>) => {
        if (!activeProject) return;
        const newRack = { ...rack, id: Date.now(), equipmentFront: [], equipmentBack: [] };
        updateActiveProjectData({ racks: [...activeProject.data.racks, newRack] });
    }, [activeProject, updateActiveProjectData]);

    const updateRack = useCallback((updatedRack: Rack) => {
        if (!activeProject) return;
        const newRacks = activeProject.data.racks.map(r => r.id === updatedRack.id ? updatedRack : r);
        updateActiveProjectData({ racks: newRacks });
    }, [activeProject, updateActiveProjectData]);

    const updateProjectAccessCode = useCallback(async (projectId: string, newCode: string) => {
        if (!currentUser) return;
        const projectRef = doc(db, 'projects', projectId);
        try {
            await updateDoc(projectRef, { 'data.accessCode': newCode });
            addToast('Access code updated successfully!', 'success');
        } catch (error: any) {
            console.error("Error updating access code:", error.message);
            addToast(`Could not update access code: ${error.message}`, "error");
        }
    }, [currentUser, addToast]);

    const deleteRack = useCallback((rackId: number) => {
        if (!activeProject) return;
        const newRacks = activeProject.data.racks.filter(r => r.id !== rackId);
        updateActiveProjectData({ racks: newRacks });
    }, [activeProject, updateActiveProjectData]);
    
    const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
        if (!activeProjectId) return;
        const newNotification: Notification = {
            ...notification,
            id: Date.now().toString(),
            timestamp: Date.now(),
            read: false,
        };
        setNotifications(prev => [newNotification, ...prev]);
    }, [activeProjectId, setNotifications]);

    const markNotificationAsRead = useCallback((notificationId: string) => {
        setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, read: true } : n));
    }, [setNotifications]);
    
    const value: AppContextType = useMemo(() => ({
        currentUser, isLoadingAuth,
        projects, activeProjectId, selectProject, deselectProject, createProject, deleteProject, archiveProject, unarchiveProject,
        eventData: activeProject?.data.eventData || createNewProjectState().eventData,
        equipment: activeProject?.data.equipment || createNewProjectState().equipment,
        diagramHistory,
        racks: activeProject?.data.racks || [],
        attachments: activeProject?.data.attachments || [],
        stageplotHistory,
        contacts: activeProject?.data.contacts || [],
        staff: activeProject?.data.staff || [],
        timeLogs: activeProject?.data.timeLogs || [],
        chatMessages: activeProject?.data.chatMessages || [],
        notifications: activeProject?.data.notifications || [],
        incidents: activeProject?.data.incidents || [],
        setEventData, setEquipment, setRacks, setAttachments, setContacts,
        setStaff, setTimeLogs, setChatMessages, setNotifications, setIncidents,
        addRack, updateRack, deleteRack,
        updateProjectAccessCode,
        theme, toggleTheme,
        toasts, addToast,
        addNotification, markNotificationAsRead,
        projectTemplates,
        saveProjectAsTemplate,
        presence,
        updateMyPresence,
        pendingProjectAccess,
        setPendingProjectAccess,
        grantedAccessProjects,
        setGrantedAccessProjects,
    }), [currentUser, isLoadingAuth, projects, activeProjectId, activeProject, diagramHistory, stageplotHistory, theme, toasts, createProject, deleteProject, archiveProject, unarchiveProject, selectProject, deselectProject, addNotification, markNotificationAsRead, projectTemplates, presence, updateMyPresence, pendingProjectAccess, setPendingProjectAccess, updateProjectAccessCode, grantedAccessProjects, setGrantedAccessProjects]);

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useAppContext must be used within an AppContextProvider');
    }
    return context;
};