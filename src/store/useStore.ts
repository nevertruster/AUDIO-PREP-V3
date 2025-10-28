import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
    Project, ProjectState, EventDetails, Equipment, Rack, DiagramState, Attachment, StagePlotState, Contact, ToastMessage, ToastType, Notification, ProjectTemplate, PresenceData, StaffMember, TimeLog, ChatMessage, Incident, TransportItem, ActivityLog, Technician, Task
} from '../types';
import { User } from 'firebase/auth';
import { createNewProjectState } from '../appData';
import { doc, setDoc, addDoc, deleteDoc, collection, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '../firebase';
import { ADMIN_EMAILS } from '../constants';

// Define the shape of the history state
interface History<T> {
    past: T[];
    present: T;
    future: T[];
}

const getInitialGrantedProjects = (): Set<string> => {
    try {
        const item = localStorage.getItem('grantedAccessProjects');
        if (item) {
            return new Set(JSON.parse(item));
        }
        return new Set();
    } catch (error) {
        console.error("Failed to read from localStorage", error);
        return new Set();
    }
};

const initialDiagramState: DiagramState = { shapes: [], arrows: [] };
const initialStageplotState: StagePlotState = [];

interface AppState {
    currentUser: User | null;
    isLoadingAuth: boolean;
    projects: Project[];
    activeProjectId: string | null;
    theme: 'light' | 'dark' | 'arcadia' | 'tea' | 'matcha';
    pendingProjectAccess: { projectId: string; callback: (code: string) => void } | null;
    toasts: ToastMessage[];
    projectTemplates: ProjectTemplate[];
    presence: PresenceData[];
    grantedAccessProjects: Set<string>;
    isCurrentUserAdmin: boolean;
    currentGlobalView: 'projects' | 'technicians';
    mainView: 'projects' | 'calendar' | 'profile';
    technicians: Technician[];
    currentUserTechnician: Technician | null;
    viewingTechnicianId: string | null;
    lastChatViewTimestamp: number | null;


    // Active Project Data
    eventData: EventDetails;
    equipment: Equipment;
    racks: Rack[];
    attachments: Attachment[];
    contacts: Contact[];
    staff: StaffMember[];
    timeLogs: TimeLog[];
    chatMessages: ChatMessage[];
    notifications: Notification[];
    incidents: Incident[];
    transport: TransportItem[];
    transportObservations: string;
    activityLog: ActivityLog[];
    tasks: Task[];
    summary: string;
    materialListPdf: { name: string; url: string; type: 'pdf' } | null;

    // History states
    diagramHistory: History<DiagramState>;
    stageplotHistory: History<StagePlotState>;

    // Actions
    setCurrentUser: (user: User | null) => void;
    setIsLoadingAuth: (loading: boolean) => void;
    setProjects: (projects: Project[]) => void;
    setActiveProjectId: (projectId: string | null) => void;
    setTheme: (theme: 'light' | 'dark' | 'arcadia' | 'tea' | 'matcha') => void;
    setPendingProjectAccess: (projectAccess: { projectId: string; callback: (code: string) => void } | null) => void;
    addToast: (message: string, type?: ToastType) => void;
    setProjectTemplates: (templates: ProjectTemplate[]) => void;
    setPresence: (presence: PresenceData[]) => void;
    setGrantedAccessProjects: (projects: Set<string>) => void;
    setIsCurrentUserAdmin: (isAdmin: boolean) => void;
    setCurrentGlobalView: (view: 'projects' | 'technicians') => void;
    setMainView: (view: 'projects' | 'calendar' | 'profile') => void;
    setTechnicians: (technicians: Technician[]) => void;
    setCurrentUserTechnician: (technician: Technician | null) => void;
    setViewingTechnicianId: (id: string | null) => void;
    setLastChatViewTimestamp: (timestamp: number) => void;

    // Active Project Actions
    setEventData: (updater: EventDetails | ((prev: EventDetails) => EventDetails), fromRemote?: boolean) => void;
    setEquipment: (updater: Equipment | ((prev: Equipment) => Equipment), fromRemote?: boolean) => void;
    setRacks: (updater: Rack[] | ((prev: Rack[]) => Rack[]), fromRemote?: boolean) => void;
    setAttachments: (updater: Attachment[] | ((prev: Attachment[]) => Attachment[]), fromRemote?: boolean) => void;
    setContacts: (updater: Contact[] | ((prev: Contact[]) => Contact[]), fromRemote?: boolean) => void;
    setStaff: (updater: StaffMember[] | ((prev: StaffMember[]) => StaffMember[]), fromRemote?: boolean) => void;
    setTimeLogs: (updater: TimeLog[] | ((prev: TimeLog[]) => TimeLog[]), fromRemote?: boolean) => void;
    setChatMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[]), fromRemote?: boolean) => void;
    setNotifications: (notifications: Notification[], fromRemote?: boolean) => void;
    markNotificationAsRead: (notificationId: string) => void;
    clearAllNotifications: () => void;
    setIncidents: (updater: Incident[] | ((prev: Incident[]) => Incident[]), fromRemote?: boolean) => void;
    setTransport: (updater: TransportItem[] | ((prev: TransportItem[]) => TransportItem[]), fromRemote?: boolean) => void;
    setTransportObservations: (observations: string, fromRemote?: boolean) => void;
    setActivityLog: (log: ActivityLog[], fromRemote?: boolean) => void;
    setTasks: (updater: Task[] | ((prev: Task[]) => Task[]), fromRemote?: boolean) => void;
    setSummary: (summary: string, fromRemote?: boolean) => void;
    setMaterialListPdf: (updater: { name: string; url: string; type: 'pdf' } | null | ((prev: { name: string; url: string; type: 'pdf' } | null) => { name: string; url: string; type: 'pdf' } | null), fromRemote?: boolean) => void;

    // Diagram History Actions
    setDiagramState: (newState: DiagramState, fromRemote?: boolean) => void;
    undoDiagram: () => void;
    redoDiagram: () => void;
    resetDiagramState: (state: DiagramState) => void;

    // Stageplot History Actions
    setStageplotState: (newState: StagePlotState) => void;
    undoStageplot: () => void;
    redoStageplot: () => void;
    resetStageplotState: (state: StagePlotState) => void;

    // Other high-level actions
    selectProject: (projectId: string) => Promise<void>;
    createProject: (template?: ProjectTemplate) => Promise<void>;
    deleteProject: (projectId: string) => Promise<void>;
    archiveProject: (projectId: string) => Promise<void>;
    unarchiveProject: (projectId: string) => Promise<void>;
    addRack: (rack: Omit<Rack, 'id' | 'equipmentFront' | 'equipmentBack'>) => void;
    updateRack: (updatedRack: Rack) => void;
    deleteRack: (rackId: number) => void;
    deleteTechnician: (userId: string) => Promise<void>;
    updateTechnicianProfile: (technicianId: string, data: Partial<Technician>) => Promise<void>;
    saveProjectAsTemplate: (templateName: string) => Promise<void>;
    updateMyPresence: (data: Partial<Omit<PresenceData, 'id'>>) => void;
    updateProjectAccessCode: (projectId: string, newCode: string) => Promise<void>;
    saveProject: (immediate?: boolean) => Promise<void>;
}

const useStore = create<AppState>()(devtools((set, get) => {
    let debounceTimeout: NodeJS.Timeout | null = null;

    /**
     * Saves the entire active project state to Firestore.
     * This function is debounced by default via `scheduleSave` but can be called immediately.
     * It constructs the complete project data object and updates the corresponding Firestore document.
     * @param {boolean} [immediate=false] - If true, saves immediately and shows a toast notification.
     */
    const saveDataToFirestore = async (immediate = false) => {
        const {
            activeProjectId, projects, currentUser, addToast,
            eventData, equipment, diagramHistory, racks, attachments,
            stageplotHistory, contacts, staff, timeLogs, chatMessages,
            notifications, incidents, transport, transportObservations,
            activityLog, tasks, summary, materialListPdf
        } = get();

        if (!activeProjectId || !currentUser) {
            if (immediate) addToast('No active project or user to save.', 'error');
            return;
        }

        const projectToSave = projects.find(p => p.id === activeProjectId);
        if (!projectToSave) {
            if (immediate) addToast('Could not find the active project to save.', 'error');
            return;
        }

        const newActivityLog: ActivityLog = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            userId: currentUser.uid,
            userEmail: currentUser.email || 'Unknown',
            action: 'updated the project.',
        };

        const projectData: ProjectState = {
            eventData, equipment, diagramState: diagramHistory.present, racks, attachments,
            stageplotState: stageplotHistory.present, contacts, staff, timeLogs, chatMessages,
            notifications, incidents, transport, transportObservations,
            activityLog: [...(activityLog || []), newActivityLog], tasks, summary, materialListPdf,
        };

        const sanitizedData = JSON.parse(JSON.stringify(projectData));

        const projectRef = doc(db, 'projects', activeProjectId);
        try {
            await updateDoc(projectRef, {
                'data': sanitizedData,
                'name': projectData.eventData.name,
                'lastModified': Date.now(),
            });
            if (immediate) addToast('Project saved successfully!', 'success');
        } catch (error) {
            console.error("Error saving project:", error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
            addToast(`Failed to save project: ${errorMessage}`, 'error');
        }
    };

    /**
     * Schedules a debounced save operation to Firestore.
     * Clears any pending save and sets a new one, preventing excessive writes during rapid changes.
     */
    const scheduleSave = () => {
        if (debounceTimeout) clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => saveDataToFirestore(false), 1500);
    };

    return {
        // Initial State
        currentUser: null,
        isLoadingAuth: true,
        projects: [],
        activeProjectId: null,
        theme: 'light',
        pendingProjectAccess: null,
        toasts: [],
        projectTemplates: [],
        presence: [],
        grantedAccessProjects: getInitialGrantedProjects(),
        isCurrentUserAdmin: false,
        currentGlobalView: 'projects',
        mainView: 'projects',
        technicians: [],
        currentUserTechnician: null,
        viewingTechnicianId: null,
        lastChatViewTimestamp: null,
        eventData: {} as EventDetails,
        equipment: {} as Equipment,
        racks: [],
        attachments: [],
        contacts: [],
        staff: [],
        timeLogs: [],
        chatMessages: [],
        notifications: [],
        incidents: [],
        transport: [],
        transportObservations: '',
        activityLog: [],
        tasks: [],
        summary: '',
        materialListPdf: null,
        diagramHistory: { past: [], present: initialDiagramState, future: [] },
        stageplotHistory: { past: [], present: initialStageplotState, future: [] },

        // --- ACTIONS ---
        setCurrentUser: (user) => set({ currentUser: user }),
        setIsLoadingAuth: (loading) => set({ isLoadingAuth: loading }),
        setProjects: (projects) => set({ projects }),
        setActiveProjectId: (projectId) => set({ activeProjectId: projectId }),
        setTheme: (theme) => set({ theme }),
        setPendingProjectAccess: (projectAccess) => set({ pendingProjectAccess: projectAccess }),
        addToast: (message, type = 'info') => {
            const id = Date.now();
            set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
            setTimeout(() => {
                set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
            }, 5000);
        },
        setProjectTemplates: (templates) => set({ projectTemplates: templates }),
        setPresence: (presence) => set({ presence }),
        setGrantedAccessProjects: (projects) => {
            try {
                localStorage.setItem('grantedAccessProjects', JSON.stringify(Array.from(projects)));
            } catch (error) {
                console.error("Failed to save to localStorage", error);
            }
            set({ grantedAccessProjects: projects });
        },
        setIsCurrentUserAdmin: (isAdmin) => set({ isCurrentUserAdmin: isAdmin }),
        setCurrentGlobalView: (view) => set({ currentGlobalView: view }),
        setMainView: (view) => set({ mainView: view }),
        setTechnicians: (technicians) => set({ technicians }),
        setCurrentUserTechnician: (technician) => set({ currentUserTechnician: technician }),
        setViewingTechnicianId: (id) => set({ viewingTechnicianId: id }),
        setLastChatViewTimestamp: (timestamp) => set({ lastChatViewTimestamp: timestamp }),

        // Active Project Actions with Auto-Save
        setEventData: (updater, fromRemote) => {
            set(state => ({ eventData: typeof updater === 'function' ? updater(state.eventData) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setEquipment: (updater, fromRemote) => {
            set(state => ({ equipment: typeof updater === 'function' ? updater(state.equipment) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setRacks: (updater, fromRemote) => {
            set(state => ({ racks: typeof updater === 'function' ? updater(state.racks) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setAttachments: (updater, fromRemote) => {
            set(state => ({ attachments: typeof updater === 'function' ? updater(state.attachments) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setContacts: (updater, fromRemote) => {
            set(state => ({ contacts: typeof updater === 'function' ? updater(state.contacts) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setStaff: (updater, fromRemote) => {
            set(state => ({ staff: typeof updater === 'function' ? updater(state.staff) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setTimeLogs: (updater, fromRemote) => {
            set(state => ({ timeLogs: typeof updater === 'function' ? updater(state.timeLogs) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setChatMessages: (updater, fromRemote) => {
            set(state => ({ chatMessages: typeof updater === 'function' ? updater(state.chatMessages) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setNotifications: (notifications, fromRemote) => {
            set({ notifications });
            if (!fromRemote) scheduleSave();
        },
        markNotificationAsRead: (notificationId) => {
            set((state) => ({ notifications: state.notifications.map(n => n.id === notificationId ? { ...n, read: true } : n) }));
            scheduleSave();
        },
        clearAllNotifications: () => {
            set({ notifications: [] });
            scheduleSave();
        },
        setIncidents: (updater, fromRemote) => {
            set(state => ({ incidents: typeof updater === 'function' ? updater(state.incidents) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setTransport: (updater, fromRemote) => {
            set(state => ({ transport: typeof updater === 'function' ? updater(state.transport) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setTransportObservations: (observations, fromRemote) => {
            set({ transportObservations: observations });
            if (!fromRemote) scheduleSave();
        },
        setActivityLog: (log, fromRemote) => {
            set({ activityLog: log });
            if (!fromRemote) scheduleSave();
        },
        setTasks: (updater, fromRemote) => {
            set(state => ({ tasks: typeof updater === 'function' ? updater(state.tasks) : updater }));
            if (!fromRemote) scheduleSave();
        },
        setSummary: (summary, fromRemote) => {
            set({ summary });
            if (!fromRemote) scheduleSave();
        },
        setMaterialListPdf: (updater, fromRemote) => {
            set(state => ({ materialListPdf: typeof updater === 'function' ? updater(state.materialListPdf) : updater }));
            if (!fromRemote) scheduleSave();
        },

        // Diagram History Actions
        setDiagramState: (newState, fromRemote) => {
            set(state => {
                if (!fromRemote && JSON.stringify(newState) === JSON.stringify(state.diagramHistory.present)) return {};
                const newHistory = fromRemote ? { ...state.diagramHistory, present: newState } : { past: [...state.diagramHistory.past, state.diagramHistory.present], present: newState, future: [] };
                return { diagramHistory: newHistory };
            });
            if (!fromRemote) scheduleSave();
        },
        undoDiagram: () => {
            set(state => {
                const { past, future, present } = state.diagramHistory;
                if (past.length === 0) return {};
                const previous = past[past.length - 1];
                const newPast = past.slice(0, past.length - 1);
                return { diagramHistory: { past: newPast, present: previous, future: [present, ...future] } };
            });
            scheduleSave();
        },
        redoDiagram: () => {
            set(state => {
                const { past, future, present } = state.diagramHistory;
                if (future.length === 0) return {};
                const next = future[0];
                const newFuture = future.slice(1);
                return { diagramHistory: { past: [...past, present], present: next, future: newFuture } };
            });
            scheduleSave();
        },
        resetDiagramState: (state) => set({ diagramHistory: { past: [], present: state, future: [] } }),

        // Stageplot History Actions
        setStageplotState: (newState, fromRemote) => {
            set(state => {
                if (!fromRemote && JSON.stringify(newState) === JSON.stringify(state.stageplotHistory.present)) return {};
                const newHistory = fromRemote ? { ...state.stageplotHistory, present: newState } : { past: [...state.stageplotHistory.past, state.stageplotHistory.present], present: newState, future: [] };
                return { stageplotHistory: newHistory };
            });
            if (!fromRemote) scheduleSave();
        },
        undoStageplot: () => {
            set(state => {
                const { past, future, present } = state.stageplotHistory;
                if (past.length === 0) return {};
                const previous = past[past.length - 1];
                const newPast = past.slice(0, past.length - 1);
                return { stageplotHistory: { past: newPast, present: previous, future: [present, ...future] } };
            });
            scheduleSave();
        },
        redoStageplot: () => {
            set(state => {
                const { past, future, present } = state.stageplotHistory;
                if (future.length === 0) return {};
                const next = future[0];
                const newFuture = future.slice(1);
                return { stageplotHistory: { past: [...past, present], present: next, future: newFuture } };
            });
            scheduleSave();
        },
        resetStageplotState: (state) => set({ stageplotHistory: { past: [], present: state, future: [] } }),

        // Other high-level actions
        /**
         * Sets the active project, handling access control.
         * Checks if the user is an admin or owner, or if they have a valid access code.
         * Prompts for an access code if required and not already granted.
         * @param {string} projectId The ID of the project to select.
         */
        selectProject: async (projectId) => {
            const { projects, grantedAccessProjects, setGrantedAccessProjects, setPendingProjectAccess, addToast, isCurrentUserAdmin, currentUser } = get();
            const project = projects.find(p => p.id === projectId);

            if (!project) {
                addToast("Project not found.", "error");
                return;
            }

            // Admins and owners can bypass the access code
            if (isCurrentUserAdmin || project.ownerId === currentUser?.uid) {
                set({ activeProjectId: projectId });
                return;
            }

            // For normal users, an access code is required.
            if (!project.accessCode) {
                addToast("This project is not accessible. Please contact an administrator.", "error");
                return;
            }

            // Check for access code
            if (!grantedAccessProjects.has(projectId)) {
                setPendingProjectAccess({
                    projectId,
                    callback: (enteredCode) => {
                        if (enteredCode === project.accessCode) {
                            const newGranted = new Set(grantedAccessProjects);
                            newGranted.add(projectId);
                            setGrantedAccessProjects(newGranted);
                            set({ activeProjectId: projectId, pendingProjectAccess: null });
                            addToast('Access granted!', 'success');
                        } else {
                            addToast('Incorrect access code.', 'error');
                        }
                    }
                });
            } else {
                set({ activeProjectId: projectId });
            }
        },
        /**
         * Creates a new project in Firestore.
         * Admins can create a blank project or one based on a selected template.
         * A unique 6-character access code is automatically generated.
         * @param {ProjectTemplate} [template] - An optional template to base the new project on.
         */
        createProject: async (template) => {
            const { currentUser, addToast, isCurrentUserAdmin } = get();
            if (!currentUser || !isCurrentUserAdmin) {
                addToast("Only admins can create projects.", "error");
                return;
            }
            const newProjectData = template ? JSON.parse(JSON.stringify(template.data)) : createNewProjectState();
            if (template) {
                newProjectData.eventData.name = `${template.name} (copy)`;
            }

            const generateAccessCode = () => {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                let result = '';
                for (let i = 0; i < 6; i++) {
                    result += chars.charAt(Math.floor(Math.random() * chars.length));
                }
                return result;
            };

            const projectDoc = {
                name: newProjectData.eventData.name,
                lastModified: Date.now(),
                ownerId: currentUser.uid,
                ownerEmail: currentUser.email || 'Unknown',
                data: newProjectData,
                isArchived: false,
                accessCode: generateAccessCode(),
            };
            try {
                const docRef = await addDoc(collection(db, 'projects'), projectDoc);
                set({ activeProjectId: docRef.id });
                addToast('New project created for everyone!', 'success');
                console.log('New project created with access code:', projectDoc.accessCode);
            } catch (error) {
                console.error("Error creating project:", error);
                addToast("Could not create project.", "error");
            }
        },
        deleteProject: async (projectId) => {
            const { addToast, isCurrentUserAdmin, activeProjectId } = get();
            if (!isCurrentUserAdmin) {
                addToast("Only admins can delete projects.", "error");
                return;
            }
            if (activeProjectId === projectId) {
                set({ activeProjectId: null });
            }
            try {
                await deleteDoc(doc(db, 'projects', projectId));
                addToast('Project deleted successfully.', 'info');
            } catch (error) {
                console.error("Error deleting project:", error);
                addToast("Could not delete project.", "error");
            }
        },
        archiveProject: async (projectId) => {
            const { addToast, isCurrentUserAdmin } = get();
            if (!isCurrentUserAdmin) {
                addToast("Only admins can archive projects.", "error");
                return;
            }
            try {
                await updateDoc(doc(db, 'projects', projectId), { isArchived: true, archivedAt: Date.now() });
                addToast('Project archived.', 'info');
            } catch (error) {
                console.error("Error archiving project:", error);
                addToast("Could not archive project.", "error");
            }
        },
        unarchiveProject: async (projectId) => {
            const { addToast, isCurrentUserAdmin } = get();
            if (!isCurrentUserAdmin) {
                addToast("Only admins can unarchive projects.", "error");
                return;
            }
            try {
                await updateDoc(doc(db, 'projects', projectId), { isArchived: false, archivedAt: deleteField() });
                addToast('Project restored from archive.', 'info');
            } catch (error) {
                console.error("Error unarchiving project:", error);
                addToast("Could not unarchive project.", "error");
            }
        },
        addRack: (rack) => {
            get().setRacks(prev => [...prev, { ...rack, id: Date.now(), equipmentFront: [], equipmentBack: [] }]);
        },
        updateRack: (updatedRack) => {
            get().setRacks(prev => prev.map(r => r.id === updatedRack.id ? updatedRack : r));
        },
        deleteRack: (rackId) => {
            get().setRacks(prev => prev.filter(r => r.id !== rackId));
        },
        saveProjectAsTemplate: async (templateName) => {
            const { currentUser, projects, activeProjectId, addToast } = get();
            const activeProject = projects.find(p => p.id === activeProjectId);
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
        },
        updateMyPresence: (data) => {
            const { currentUser, activeProjectId } = get();
            if (!currentUser || !activeProjectId) return;
            const presenceRef = doc(db, 'projects', activeProjectId, 'presence', currentUser.uid);
            setDoc(presenceRef, {
                ...data,
                name: currentUser.displayName || currentUser.email,
                lastSeen: Date.now(),
            }, { merge: true });
        },

        deleteTechnician: async (userId: string) => {
            const { addToast, isCurrentUserAdmin } = get();
            if (!isCurrentUserAdmin) {
                addToast("Only admins can delete technician profiles.", "error");
                return;
            }
            try {
                await deleteDoc(doc(db, 'technicians', userId));
                addToast('Technician profile deleted successfully.', 'info');
            } catch (error) {
                console.error("Error deleting technician profile:", error);
                addToast("Could not delete technician profile.", "error");
            }
        },
        updateTechnicianProfile: async (technicianId, data) => {
            const { addToast } = get();
            const techDocRef = doc(db, 'technicians', technicianId);
            try {
                await updateDoc(techDocRef, data);
                addToast('Profile updated successfully!', 'success');
            } catch (error) {
                console.error("Error updating technician profile:", error);
                addToast('Failed to update profile.', 'error');
            }
        },
        saveProject: () => saveDataToFirestore(true),
    }
}));

export default useStore;