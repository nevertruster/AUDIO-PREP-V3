import type { User } from 'firebase/auth';
import { HistoryState } from './hooks/useHistoryState';

// For App.tsx
export type ViewType =
  | 'dashboard'
  | 'cabling'
  | 'coordination'
  | 'rack_builder'
  | 'attachments'
  | 'stageplot'
  | 'summary'
  | 'save_export'
  | 'personnel'
  | 'incidents'
  | 'transport'
  | 'tasks'
  | 'admin_log'
  | 'technicians'
  | 'chat';

// For AppContext.tsx and others
export interface Project {
  id: string;
  name: string;
  lastModified: number;
  ownerId: string;
  ownerEmail: string;
  isArchived?: boolean;
  archivedAt?: number;
  accessCode?: string;
  data: ProjectState;
}

export interface CalendarEvent {
    id: string;
    title: string;
    startDate: string;
    endDate: string;
    isInternal?: boolean;
}

export interface Technician {
    id: string; // Corresponds to user UID
    firstName: string;
    lastName: string;
    dob: string; // Date of birth
    dni: string;
    city: string;
    phoneNumber: string;
    heightCertification: boolean;
    drivingLicense: boolean;
    forkliftLicense: boolean;
    liftLicense: boolean;
    willingToDrive: boolean;
    email: string;
    photoURL?: string;
    externalEvents?: CalendarEvent[];
}

export interface Incident {
  id: number;
  description: string;
  images: string[]; // Array of base64 data URLs
}

export type TransportType = 'FURGO' | 'CARROZADO' | 'CAMION 4M' | 'CAMION 6M' | 'CAMION 9M' | 'TRAILER' | 'FASTVAN';

export interface TransportItem {
  id: number;
  type: TransportType;
  loadingTime: string;
  unloadingOrder: string;
  licensePlate: string;
}

export interface ActivityLog {
  id: string;
  timestamp: number;
  userId: string;
  userEmail: string;
  action: string;
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Done';

export interface Task {
  id: string;
  title: string;
  assigneeId: string;
  assigneeName: string;
  status: TaskStatus;
  createdAt: number;
  dueDate?: string;
}

export interface ProjectState {
  eventData: EventDetails;
  equipment: Equipment;
  diagramState: DiagramState;
  racks: Rack[];
  attachments: Attachment[];
  stageplotState: StagePlotState;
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
  materialListPdf?: { name: string; url: string; type: 'pdf' } | null;
}

export interface AppContextType {
    // Auth State
    currentUser: User | null;
    isLoadingAuth: boolean;
    isCurrentUserAdmin: boolean;

    // Project Management
    projects: Project[];
    activeProjectId: string | null;
    selectProject: (projectId: string) => void;
    deselectProject: () => void;
    createProject: (template?: ProjectTemplate) => void;
    deleteProject: (projectId: string) => void;
    archiveProject: (projectId: string) => void;
    unarchiveProject: (projectId: string) => void;
    updateProjectAccessCode: (projectId: string, newCode: string) => Promise<void>;
    grantedAccessProjects: Set<string>;
    setGrantedAccessProjects: React.Dispatch<React.SetStateAction<Set<string>>>;

    // Active Project Data (if a project is selected)
    eventData: EventDetails;
    setEventData: (updater: React.SetStateAction<EventDetails>) => void;
    equipment: Equipment;
    setEquipment: (updater: React.SetStateAction<Equipment>) => void;
    diagramHistory: HistoryState<DiagramState>;
    racks: Rack[];
    setRacks: (updater: React.SetStateAction<Rack[]>) => void;
    addRack: (rack: Omit<Rack, 'id' | 'equipmentFront' | 'equipmentBack'>) => void;
    updateRack: (updatedRack: Rack) => void;
    deleteRack: (rackId: number) => void;
    attachments: Attachment[];
    setAttachments: (updater: React.SetStateAction<Attachment[]>) => void;
    stageplotHistory: HistoryState<StagePlotState>;
    contacts: Contact[];
    setContacts: (updater: React.SetStateAction<Contact[]>) => void;
    staff: StaffMember[];
    setStaff: (updater: React.SetStateAction<StaffMember[]>) => void;
    timeLogs: TimeLog[];
    setTimeLogs: (updater: React.SetStateAction<TimeLog[]>) => void;
    chatMessages: ChatMessage[];
    setChatMessages: (updater: React.SetStateAction<ChatMessage[]>) => void;
    incidents: Incident[];
    setIncidents: (updater: React.SetStateAction<Incident[]>) => void;
    transport: TransportItem[];
    setTransport: (updater: React.SetStateAction<TransportItem[]>) => void;
    transportObservations: string;
    setTransportObservations: (updater: React.SetStateAction<string>) => void;
    activityLog: ActivityLog[];
    setActivityLog: (updater: React.SetStateAction<ActivityLog[]>) => void;
    
    // UI State
    theme: 'light' | 'dark';
    toggleTheme: () => void;
    toasts: ToastMessage[];
    addToast: (message: string, type?: ToastType) => void;
    notifications: Notification[];
    addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
    markNotificationAsRead: (notificationId: string) => void;
    projectTemplates: ProjectTemplate[];
    saveProjectAsTemplate: (templateName: string) => Promise<void>;
    presence: PresenceData[];
    updateMyPresence: (data: Partial<Omit<PresenceData, 'id'>>) => void;
}


export interface EventDetails {
  name: string;
  location: string;
  teamLead: string;
  prodManager: string;
  billingCompany: string;
  prepDate: string;
  loadInDate: string;
  showDate: string;
  eventStartDate: string;
  eventEndDate: string;
}

export interface StaffMember {
  id: string; // Using string for uid from Firebase Auth
  name: string;
  role: string;
  email?: string;
  color?: string;
  photoURL?: string;
}

export interface TimeLog {
  id: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  hours: number;
}

export interface ChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  timestamp: number;
  mentions?: string[];
}

export type Units = {
  [key: string]: number;
  pa: number;
  foh: number;
  mon: number;
  esc: number;
  rec: number;
  rf: number;
};

export interface EquipmentItem {
  id: number;
  name: string;
  units: number | Units;
}

export interface Equipment {
  [mainCategory: string]: {
    [subCategory: string]: EquipmentItem[];
  };
}

export interface RackEquipmentItem {
  id: number;
  name: string;
  sizeU: number;
  startU: number;
  color: string;
  column: 'left' | 'right';
  slot: 'full' | 'left' | 'right';
  // New properties for schematic rendering
  brand?: string;
  model?: string;
  hasScreen?: boolean;
  knobCount?: number;
  buttonCount?: number;
  hasVents?: boolean;
}

export interface Rack {
  id: number;
  name: string;
  type: 'single' | 'double';
  height: number;
  equipmentFront: RackEquipmentItem[];
  equipmentBack: RackEquipmentItem[];
}

export type ShapeType = 'rect' | 'circle' | 'mic' | 'mixer' | 'rack' | 'broadcast' | 'intercom' | 'power';

export interface DiagramShape {
    id: number;
    type: ShapeType;
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
    color: string;
}

export interface DiagramArrow {
    id: number;
    from: number;
    to: number;
    direction: 'forward' | 'backward' | 'both' | 'none';
}

export interface DiagramState {
    shapes: DiagramShape[];
    arrows: DiagramArrow[];
}

export interface Attachment {
    id: number;
    name: string;
    url: string;
}

// For Stageplot
export type StagePlotElementType = 'rect' | 'circle' | 'wedge' | 'amp' | 'keyboard' | 'drums' | 'subbox8' | 'subbox16';

export interface StagePlotElement {
    id: number;
    type: StagePlotElementType;
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
    color: string;
    subboxDefinitionId?: number;
}

export interface StagePlotPatchConfig {
    count: 1 | 2;
    size: 32 | 48 | 64;
}

export interface StagePlotChannel {
    id: number;
    patch: 1 | 2;
    instrument: string;
    micOrDi: string;
    subboxId: number | null;
}

export interface StagePlotSubboxDefinition {
    id: number;
    name: string;
    size: 8 | 16;
    color: string;
}

export interface BandStagePlot {
    id: number;
    name: string;
    patchConfig: StagePlotPatchConfig;
    channels: StagePlotChannel[];
    subboxes: StagePlotSubboxDefinition[];
    elements: StagePlotElement[];
    referenceFile?: {
        name: string;
        url: string;
        type: 'image' | 'pdf';
    };
}

export type StagePlotState = BandStagePlot[];

export interface Contact {
    id: number;
    name: string;
    role: string;
    phone: string;
    email: string;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

export interface Notification {
  id: string;
  message: string;
  timestamp: number;
  read: boolean;
  projectId: string;
  link?: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  data: ProjectState;
  createdAt: number;
  ownerId: string;
  ownerEmail: string;
}

export interface PresenceData {
  id: string; // user UID
  name: string;
  cursor?: { x: number; y: number };
  lastSeen: number;
}

export interface PdfExportOptions {
    details: boolean;
    equipment: boolean;
    racks: boolean;
    stageplot: boolean;
    channels: boolean;
    diagram: boolean;
    contacts: boolean;
}

export interface Visuals {
    racks: { name: string; image: string }[];
    stagePlots: { name: string; image: string }[];
    diagram: string | null;
}

// Type guard to check if an object is of type Units
export const isUnits = (units: any): units is Units => {
  return (
    typeof units === 'object' &&
    units !== null &&
    'pa' in units &&
    'foh' in units &&
    'mon' in units &&
    'esc' in units &&
    'rec' in units &&
    'rf' in units
  );
};