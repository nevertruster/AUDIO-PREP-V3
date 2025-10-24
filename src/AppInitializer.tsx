import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, onSnapshot, orderBy, doc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import useStore from './store/useStore';
import type { Project, ProjectTemplate, PresenceData, Technician } from './types';
import { ADMIN_EMAILS } from './constants';
import { initialEventDetails, initialEquipment } from './appData';

// This component's sole purpose is to initialize and synchronize the Zustand store with Firebase.
export const AppInitializer = () => {
    // Select actions and state needed for effects from the store
    const setCurrentUser = useStore(state => state.setCurrentUser);
    const setIsLoadingAuth = useStore(state => state.setIsLoadingAuth);
    const setProjects = useStore(state => state.setProjects);
    const setActiveProjectId = useStore(state => state.setActiveProjectId);
    const addToast = useStore(state => state.addToast);
    const setProjectTemplates = useStore(state => state.setProjectTemplates);
    const setPresence = useStore(state => state.setPresence);
    const setIsCurrentUserAdmin = useStore(state => state.setIsCurrentUserAdmin);
    const setCurrentUserTechnician = useStore(state => state.setCurrentUserTechnician);
    const setTechnicians = useStore(state => state.setTechnicians);

    const currentUser = useStore(state => state.currentUser);
    const activeProjectId = useStore(state => state.activeProjectId);
    const projects = useStore(state => state.projects);
    const isCurrentUserAdmin = useStore(state => state.isCurrentUserAdmin);

    const setEventData = useStore(state => state.setEventData);
    const setEquipment = useStore(state => state.setEquipment);
    const setRacks = useStore(state => state.setRacks);
    const setAttachments = useStore(state => state.setAttachments);
    const setContacts = useStore(state => state.setContacts);
    const setStaff = useStore(state => state.setStaff);
    const setTimeLogs = useStore(state => state.setTimeLogs);
    const setChatMessages = useStore(state => state.setChatMessages);
    const setNotifications = useStore(state => state.setNotifications);
    const setIncidents = useStore(state => state.setIncidents);
    const setTransport = useStore(state => state.setTransport);
    const setTransportObservations = useStore(state => state.setTransportObservations);
    const setActivityLog = useStore(state => state.setActivityLog);
    const resetDiagramState = useStore(state => state.resetDiagramState);
    const resetStageplotState = useStore(state => state.resetStageplotState);

    const theme = useStore(state => state.theme);

    // Effect for applying the theme
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        try {
            localStorage.setItem('app-theme', theme);
        } catch (e) {
            console.error("Failed to save theme to localStorage", e);
        }
    }, [theme]);

    // Effect for handling authentication state and user-specific data
    useEffect(() => {
        let unsubscribeTechnician: (() => void) | null = null;

        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            if (unsubscribeTechnician) {
                unsubscribeTechnician();
                unsubscribeTechnician = null;
            }
            setCurrentUser(user);

            if (user) {
                setIsCurrentUserAdmin(ADMIN_EMAILS.includes(user.email || ''));

                const techDocRef = doc(db, 'technicians', user.uid);
                unsubscribeTechnician = onSnapshot(techDocRef, 
                    (docSnap) => { // Success callback
                        if (docSnap.exists()) {
                            setCurrentUserTechnician({ id: docSnap.id, ...docSnap.data() } as Technician);
                        } else {
                            setCurrentUserTechnician(null);
                        }
                        setIsLoadingAuth(false); // Set loading to false AFTER check is complete
                    },
                    (error) => { // Error callback
                        console.error("Error fetching technician profile:", error);
                        addToast("Could not check technician profile.", "error");
                        setCurrentUserTechnician(null); // Assume no profile on error
                        setIsLoadingAuth(false); // Also set loading to false on error
                    }
                );
            } else {
                // No user, so we are done loading for this state.
                setProjects([]);
                setActiveProjectId(null);
                setCurrentUserTechnician(null);
                setIsLoadingAuth(false);
            }
        });

        return () => {
            unsubscribeAuth();
            if (unsubscribeTechnician) {
                unsubscribeTechnician();
            }
        };
    }, [setCurrentUser, setIsLoadingAuth, setProjects, setActiveProjectId, setIsCurrentUserAdmin, setCurrentUserTechnician, addToast]);

    // Effect for fetching global data like projects, templates, and all technicians
    useEffect(() => {
        if (!currentUser) {
            setProjects([]);
            setProjectTemplates([]);
            setTechnicians([]);
            return;
        }

        const projectsQuery = query(collection(db, 'projects'), orderBy('lastModified', 'desc'));
        const unsubscribeProjects = onSnapshot(projectsQuery, (snapshot) => {
            const allProjects = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
            setProjects(allProjects);
        }, (error) => {
            console.error("Error fetching projects:", error);
            addToast("Could not fetch projects.", "error");
        });

        const templatesQuery = query(collection(db, 'projectTemplates'), orderBy('createdAt', 'desc'));
        const unsubscribeTemplates = onSnapshot(templatesQuery, (snapshot) => {
            const allTemplates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectTemplate));
            setProjectTemplates(allTemplates);
        }, (error) => {
            console.error("Error fetching templates:", error);
        });

        const techniciansQuery = query(collection(db, 'technicians'));
        const unsubscribeTechnicians = onSnapshot(techniciansQuery, (snapshot) => {
            const allTechnicians = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Technician));
            setTechnicians(allTechnicians);
        }, (error) => {
            console.error("Error fetching technicians:", error);
            addToast("Could not fetch technicians.", "error");
        });

        return () => {
            unsubscribeProjects();
            unsubscribeTemplates();
            unsubscribeTechnicians();
        };
    }, [currentUser, setProjects, setProjectTemplates, setTechnicians, addToast]);

    // Effect for loading active project data into the store
    useEffect(() => {
        const project = projects.find(p => p.id === activeProjectId);
        if (project && project.data) {
            setEventData(project.data.eventData || initialEventDetails);
            setEquipment(project.data.equipment || initialEquipment);
            resetDiagramState(project.data.diagramState || { shapes: [], arrows: [] });
            setRacks(project.data.racks || []);
            setAttachments(project.data.attachments || []);
            resetStageplotState(project.data.stageplotState || []);
            setContacts(project.data.contacts || []);
            setStaff(project.data.staff || []);
            setTimeLogs(project.data.timeLogs || []);
            setChatMessages(project.data.chatMessages || []);
            setNotifications(project.data.notifications || []);
            setIncidents(project.data.incidents || []);
            setTransport(project.data.transport || []);
            setTransportObservations(project.data.transportObservations || '');
            setActivityLog(project.data.activityLog || []);
        }
    }, [activeProjectId, projects, setEventData, setEquipment, resetDiagramState, setRacks, setAttachments, resetStageplotState, setContacts, setStaff, setTimeLogs, setChatMessages, setNotifications, setIncidents, setTransport, setTransportObservations, setActivityLog]);

    // Effect for real-time presence updates
    useEffect(() => {
        if (!activeProjectId) return;

        const presenceQuery = query(collection(db, 'projects', activeProjectId, 'presence'));
        const unsubscribePresence = onSnapshot(presenceQuery, (snapshot) => {
            const presenceList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PresenceData));
            setPresence(presenceList);
        });

        return () => unsubscribePresence();
    }, [activeProjectId, setPresence]);

    return null; // This component does not render anything visible.
};