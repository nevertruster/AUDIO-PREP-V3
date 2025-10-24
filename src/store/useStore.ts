import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
    Project, ProjectState, EventDetails, Equipment, Rack, DiagramState, Attachment, StagePlotState, Contact, ToastMessage, ToastType, Notification, ProjectTemplate, PresenceData, StaffMember, TimeLog, ChatMessage, Incident, TransportItem, ActivityLog, Technician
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

const initialDiagramState: DiagramState = { shapes: [], arrows: [] };
const initialStageplotState: StagePlotState = [];

interface AppState {
    currentUser: User | null;
    isLoadingAuth: boolean;
    projects: Project[];
    activeProjectId: string | null;
    theme: 'light' | 'dark' | 'arcadia';
    pendingProjectAccess: { projectId: string; callback: (code: string) => void } | null;
    toasts: ToastMessage[];
    projectTemplates: ProjectTemplate[];
    presence: PresenceData[];
    grantedAccessProjects: Set<string>;
    isCurrentUserAdmin: boolean;
    currentGlobalView: 'projects' | 'technicians';
    technicians: Technician[];
    currentUserTechnician: Technician | null;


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

    // History states
    diagramHistory: History<DiagramState>;
    stageplotHistory: History<StagePlotState>;

    // Actions
    setCurrentUser: (user: User | null) => void;
    setIsLoadingAuth: (loading: boolean) => void;
    setProjects: (projects: Project[]) => void;
    setActiveProjectId: (projectId: string | null) => void;
    toggleTheme: () => void;
    addToast: (message: string, type?: ToastType) => void;
    setProjectTemplates: (templates: ProjectTemplate[]) => void;
    setPresence: (presence: PresenceData[]) => void;
    setGrantedAccessProjects: (projects: Set<string>) => void;
    setIsCurrentUserAdmin: (isAdmin: boolean) => void;
    setCurrentGlobalView: (view: 'projects' | 'technicians') => void;
    setTechnicians: (technicians: Technician[]) => void;
    setCurrentUserTechnician: (technician: Technician | null) => void;

    // Active Project Actions
    setEventData: (updater: EventDetails | ((prev: EventDetails) => EventDetails)) => void;
    setEquipment: (updater: Equipment | ((prev: Equipment) => Equipment)) => void;
    setRacks: (updater: Rack[] | ((prev: Rack[]) => Rack[])) => void;
    setAttachments: (updater: Attachment[] | ((prev: Attachment[]) => Attachment[])) => void;
    setContacts: (updater: Contact[] | ((prev: Contact[]) => Contact[])) => void;
    setStaff: (updater: StaffMember[] | ((prev: StaffMember[]) => StaffMember[])) => void;
    setTimeLogs: (updater: TimeLog[] | ((prev: TimeLog[]) => TimeLog[])) => void;
    setChatMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
    setNotifications: (notifications: Notification[]) => void;
    markNotificationAsRead: (notificationId: string) => void;
    clearAllNotifications: () => void;
    setIncidents: (updater: Incident[] | ((prev: Incident[]) => Incident[])) => void;
    setTransport: (updater: TransportItem[] | ((prev: TransportItem[]) => TransportItem[])) => void;
    setTransportObservations: (observations: string) => void;
    setActivityLog: (log: ActivityLog[]) => void;

    // Diagram History Actions
    setDiagramState: (newState: DiagramState) => void;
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
    saveProjectAsTemplate: (templateName: string) => Promise<void>;
    updateMyPresence: (data: Partial<Omit<PresenceData, 'id'>>) => void;
    updateProjectAccessCode: (projectId: string, newCode: string) => Promise<void>;
}

const useStore = create<AppState>()(devtools((set, get) => ({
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
    grantedAccessProjects: new Set(),
    isCurrentUserAdmin: false,
    currentGlobalView: 'projects',
    technicians: [],
    currentUserTechnician: null,

    // Active Project Initial State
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

    diagramHistory: { past: [], present: initialDiagramState, future: [] },
    stageplotHistory: { past: [], present: initialStageplotState, future: [] },

    // --- ACTIONS ---
    setCurrentUser: (user) => set({ currentUser: user }),
    setIsLoadingAuth: (loading) => set({ isLoadingAuth: loading }),
    setProjects: (projects) => set({ projects }),
    setActiveProjectId: (projectId) => set({ activeProjectId: projectId }),
    toggleTheme: () => set((state) => {
        if (state.theme === 'light') return { theme: 'dark' };
        if (state.theme === 'dark') return { theme: 'arcadia' };
        return { theme: 'light' };
    }),
    addToast: (message, type = 'info') => {
        const id = Date.now();
        set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
        setTimeout(() => {
            set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
        }, 5000);
    },
    setProjectTemplates: (templates) => set({ projectTemplates: templates }),
    setPresence: (presence) => set({ presence }),
    setGrantedAccessProjects: (projects) => set({ grantedAccessProjects: projects }),
    setIsCurrentUserAdmin: (isAdmin) => set({ isCurrentUserAdmin: isAdmin }),
    setCurrentGlobalView: (view) => set({ currentGlobalView: view }),
    setTechnicians: (technicians) => set({ technicians }),
    setCurrentUserTechnician: (technician) => set({ currentUserTechnician: technician }),


    // Active Project Actions
    setEventData: (updater) => set(state => ({ eventData: typeof updater === 'function' ? updater(state.eventData) : updater })),
    setEquipment: (updater) => set(state => ({ equipment: typeof updater === 'function' ? updater(state.equipment) : updater })),
    setRacks: (updater) => set(state => ({ racks: typeof updater === 'function' ? updater(state.racks) : updater })),
    setAttachments: (updater) => set(state => ({ attachments: typeof updater === 'function' ? updater(state.attachments) : updater })),
    setContacts: (updater) => set(state => ({ contacts: typeof updater === 'function' ? updater(state.contacts) : updater })),
    setStaff: (updater) => set(state => ({ staff: typeof updater === 'function' ? updater(state.staff) : updater })),
    setTimeLogs: (updater) => set(state => ({ timeLogs: typeof updater === 'function' ? updater(state.timeLogs) : updater })),
    setChatMessages: (updater) => set(state => ({ chatMessages: typeof updater === 'function' ? updater(state.chatMessages) : updater })),
    setNotifications: (notifications) => set({ notifications }),
    markNotificationAsRead: (notificationId) => set((state) => ({ notifications: state.notifications.map(n => n.id === notificationId ? { ...n, read: true } : n) })),
    clearAllNotifications: () => set({ notifications: [] }),
    setIncidents: (updater) => set(state => ({ incidents: typeof updater === 'function' ? updater(state.incidents) : updater })),
    setTransport: (updater) => set(state => ({ transport: typeof updater === 'function' ? updater(state.transport) : updater })),
    setTransportObservations: (observations) => set({ transportObservations: observations }),
    setActivityLog: (log) => set({ activityLog: log }),

    // Diagram History Actions
    setDiagramState: (newState) => set(state => {
        if (JSON.stringify(newState) === JSON.stringify(state.diagramHistory.present)) return {};
        return {
            diagramHistory: {
                past: [...state.diagramHistory.past, state.diagramHistory.present],
                present: newState,
                future: []
            }
        };
    }),
    undoDiagram: () => set(state => {
        const { past, future, present } = state.diagramHistory;
        if (past.length === 0) return {};
        const previous = past[past.length - 1];
        const newPast = past.slice(0, past.length - 1);
        return {
            diagramHistory: {
                past: newPast,
                present: previous,
                future: [present, ...future]
            }
        };
    }),
    redoDiagram: () => set(state => {
        const { past, future, present } = state.diagramHistory;
        if (future.length === 0) return {};
        const next = future[0];
        const newFuture = future.slice(1);
        return {
            diagramHistory: {
                past: [...past, present],
                present: next,
                future: newFuture
            }
        };
    }),
    resetDiagramState: (state) => set({ diagramHistory: { past: [], present: state, future: [] } }),

    // Stageplot History Actions
    setStageplotState: (newState) => set(state => {
        if (JSON.stringify(newState) === JSON.stringify(state.stageplotHistory.present)) return {};
        return {
            stageplotHistory: {
                past: [...state.stageplotHistory.past, state.stageplotHistory.present],
                present: newState,
                future: []
            }
        };
    }),
    undoStageplot: () => set(state => {
        const { past, future, present } = state.stageplotHistory;
        if (past.length === 0) return {};
        const previous = past[past.length - 1];
        const newPast = past.slice(0, past.length - 1);
        return {
            stageplotHistory: {
                past: newPast,
                present: previous,
                future: [present, ...future]
            }
        };
    }),
    redoStageplot: () => set(state => {
        const { past, future, present } = state.stageplotHistory;
        if (future.length === 0) return {};
        const next = future[0];
        const newFuture = future.slice(1);
        return {
            stageplotHistory: {
                past: [...past, present],
                present: next,
                future: newFuture
            }
        };
    }),
    resetStageplotState: (state) => set({ stageplotHistory: { past: [], present: state, future: [] } }),

    // Other high-level actions
    selectProject: async (projectId) => {
        const { projects, currentUser, addToast, setPendingProjectAccess, setGrantedAccessProjects, grantedAccessProjects } = get();
        const project = projects.find(p => p.id === projectId);
        if (!project) return;

        const isCurrentUserAdmin = currentUser?.email && ADMIN_EMAILS.includes(currentUser.email);

        if (currentUser?.uid === project.ownerId || (project.data && !project.data.accessCode) || isCurrentUserAdmin || grantedAccessProjects.has(projectId)) {
            set({ activeProjectId: projectId });
        } else {
            set({pendingProjectAccess: {
                projectId,
                callback: (code: string) => {
                    if (project.data.accessCode === code) {
                        set({ activeProjectId: projectId });
                        set({grantedAccessProjects: new Set(grantedAccessProjects).add(projectId)});
                        addToast('Project accessed successfully!', 'success');
                    } else {
                        addToast('Incorrect access code.', 'error');
                    }
                    set({pendingProjectAccess: null});
                }
            }});
        }
    },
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
        const accessCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        newProjectData.accessCode = accessCode;

        const projectDoc = {
            name: newProjectData.eventData.name,
            lastModified: Date.now(),
            ownerId: currentUser.uid,
            ownerEmail: currentUser.email || 'Unknown',
            data: newProjectData,
            isArchived: false,
        };
        try {
            const docRef = await addDoc(collection(db, 'projects'), projectDoc);
            set({ activeProjectId: docRef.id });
            addToast('New project created for everyone!', 'success');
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
        const { racks } = get();
        const newRack = { ...rack, id: Date.now(), equipmentFront: [], equipmentBack: [] };
        set({ racks: [...racks, newRack] });
    },
    updateRack: (updatedRack) => {
        const { racks } = get();
        const newRacks = racks.map(r => r.id === updatedRack.id ? updatedRack : r);
        set({ racks: newRacks });
    },
    deleteRack: (rackId) => {
        const { racks } = get();
        const newRacks = racks.filter(r => r.id !== rackId);
        set({ racks: newRacks });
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
    updateProjectAccessCode: async (projectId, newCode) => {
        const { addToast } = get();
        const projectRef = doc(db, 'projects', projectId);
        try {
            await updateDoc(projectRef, { 'data.accessCode': newCode });
            addToast('Access code updated successfully!', 'success');
        } catch (error) {
            console.error("Error updating access code:", error);
            addToast(`Could not update access code: ${error.message}`, "error");
        }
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
})));

export default useStore;