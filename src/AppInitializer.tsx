import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, onSnapshot, orderBy, doc } from 'firebase/firestore';
import { auth, db } from './firebase';
import useStore from './store/useStore';
import type { Project, ProjectTemplate, PresenceData, Technician } from './types';
import { ADMIN_EMAILS } from './constants';
import { initialEventDetails, initialEquipment } from './appData';

// This component's sole purpose is to initialize and synchronize the Zustand store with Firebase.
export const AppInitializer = () => {
    // Select actions and state needed for effects from the store
    const {
        setCurrentUser, setIsLoadingAuth, setProjects, setActiveProjectId, addToast,
        setProjectTemplates, setPresence, setIsCurrentUserAdmin, setCurrentUserTechnician,
        setTechnicians, setMaterialListPdf, setEventData, setEquipment, setRacks,
        setAttachments, setContacts, setStaff, setTimeLogs, setChatMessages,
        setNotifications, setIncidents, setTransport, setTransportObservations,
        setActivityLog, setTasks, setSummary, resetDiagramState, resetStageplotState,
        currentUser, activeProjectId, projects
    } = useStore();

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
            const allProjects = snapshot.docs.map(doc => {
                const project = { id: doc.id, ...doc.data() } as Project;
                console.log(`Project loaded: ${project.name}, ID: ${project.id}, Access Code: ${project.accessCode}`);
                return project;
            });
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

    // Effect for loading and subscribing to active project data
    useEffect(() => {
        if (!activeProjectId) return;

        const unsub = onSnapshot(doc(db, 'projects', activeProjectId), (snapshot) => {
            // Ignore updates from the local client to prevent overwriting the user's state
            if (snapshot.metadata.hasPendingWrites) {
                return;
            }

            const projectData = snapshot.data()?.data as ProjectState | undefined;
            if (projectData) {
                // Update the store with data from Firestore, marking it as a remote change
                setEventData(projectData.eventData || initialEventDetails, true);
                setEquipment(projectData.equipment || initialEquipment, true);
                resetDiagramState(projectData.diagramState || { shapes: [], arrows: [] });
                setRacks(projectData.racks || [], true);
                setAttachments(projectData.attachments || [], true);
                resetStageplotState(projectData.stageplotState || []);
                setContacts(projectData.contacts || [], true);
                setStaff(projectData.staff || [], true);
                setTimeLogs(projectData.timeLogs || [], true);
                setChatMessages(projectData.chatMessages || [], true);
                setNotifications(projectData.notifications || [], true);
                setIncidents(projectData.incidents || [], true);
                setTransport(projectData.transport || [], true);
                setTransportObservations(projectData.transportObservations || '', true);
                setActivityLog(projectData.activityLog || [], true);
                setTasks(projectData.tasks || [], true);
                setSummary(projectData.summary || '', true);
                setMaterialListPdf(projectData.materialListPdf || null, true);
            }
        }, (error) => {
            console.error("Error listening to project updates:", error);
            addToast("Lost connection to the project. Please refresh.", "error");
        });

        // Cleanup the listener when the component unmounts or the project ID changes
        return () => unsub();

    }, [activeProjectId, setEventData, setEquipment, resetDiagramState, setRacks, setAttachments, resetStageplotState, setContacts, setStaff, setTimeLogs, setChatMessages, setNotifications, setIncidents, setTransport, setTransportObservations, setActivityLog, setTasks, setSummary, setMaterialListPdf, addToast]);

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