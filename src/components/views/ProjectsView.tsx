import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import Card from '../common/Card';
import Button from '../common/Button';
import Logo from '../common/Logo';
import ConfirmationModal from '../common/ConfirmationModal';
import Input from '../common/Input';
import Modal from '../common/Modal';
import { auth } from '../../firebase';
import { signOut } from 'firebase/auth';
import { ADMIN_EMAILS } from '../../constants';
import ThemeSwitcher from '../common/ThemeSwitcher';

import { signOut } from 'firebase/auth';

import { ADMIN_EMAILS } from '../../constants';

import TechnicianForm from './TechnicianForm';



const UserIcon = () => (

    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline-block mr-1.5 text-secondary" viewBox="0 0 20 20" fill="currentColor">

        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />

    </svg>

);



const LogoutIcon = () => (

    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" /></svg>

);



const FinishedIcon = () => (

    <div 

        className="absolute top-3 right-3" 

        title="Finished"

    >

        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 text-green-500">

          <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />

        </svg>

    </div>

);



const ProjectsView: React.FC = () => {

    const { t } = useTranslation();

    const { projects, selectProject, createProject, deleteProject, archiveProject, unarchiveProject, recoverProject, currentUser, projectTemplates, pendingProjectAccess, setPendingProjectAccess, addToast, setGrantedAccessProjects, deletedProjects, setCurrentGlobalView, setMainView } = useStore();

    const [projectToDelete, setProjectToDelete] = useState<string | null>(null);

    const [isCreateModalOpen, setCreateModalOpen] = useState(false);

        const [accessCodeInput, setAccessCodeInput] = useState('');

            const [searchTerm, setSearchTerm] = useState('');

        

            const { updateTechnicianProfile } = useStore();



    const isCurrentUserAdmin = currentUser?.email && ADMIN_EMAILS.includes(currentUser.email);



    const handleLogout = async () => {

        try {

            await signOut(auth);

            addToast('You have been logged out.', 'info');

            setGrantedAccessProjects(new Set()); // Clear granted access on logout

        } catch (error) {

            addToast('Error logging out.', 'error');

        }

    };





    const projectToConfirm = projects.find(p => p.id === projectToDelete);



    const activeProjects = projects.filter(p => 

        !p.isArchived && p.name.toLowerCase().includes(searchTerm.toLowerCase())

    );

    

    const archivedProjects = projects.filter(p => 

        p.isArchived && p.name.toLowerCase().includes(searchTerm.toLowerCase())

    );

    const groupedArchived = archivedProjects.reduce((acc, project) => {

        const month = new Date(project.archivedAt || 0).toLocaleString('es-ES', { year: 'numeric', month: 'long' });

        if (!acc[month]) {

            acc[month] = [];

        }

        acc[month].push(project);

        return acc;

    }, {} as Record<string, Project[]>);



    const sortedGroupKeys = Object.keys(groupedArchived).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());



    sortedGroupKeys.forEach(key => {

        groupedArchived[key].sort((a, b) => a.name.localeCompare(b.name));

    });





    return (

        <div className="min-h-screen p-4 md:p-8">

            <header className="relative text-center mb-12">

                                                                                                <div className="absolute top-0 right-0 flex items-center gap-4">

                                                                                                    <div className="w-40">

                                                                                                        <ThemeSwitcher direction="down" />

                                                                                                    </div>

                                                                                                    <Button onClick={() => setMainView('profile')} className="text-sm py-1">My Profile</Button>

                                                                                                    <button onClick={handleLogout} className="p-2 rounded-full text-secondary hover:bg-red-500 hover:text-white transition-colors" title="Logout">

                                                                                                        <LogoutIcon />

                                                                                                    </button>

                                                                                                </div>

                <Logo className="h-48 w-auto mx-auto" />

                <h1 className="text-4xl font-bold mt-4 text-primary">{t('projects.title')}</h1>

                <div className="flex justify-center gap-4 mt-2">

                    {isCurrentUserAdmin && <Button onClick={() => setCurrentGlobalView('technicians')}>{t('projects.technician_database')}</Button>}

                    <Button onClick={() => setMainView('calendar')}>Calendar</Button>

                </div>

                <p className="text-secondary mt-2">{t('projects.subtitle')}</p>

            </header>



            <div className="max-w-5xl mx-auto">

                <div className="mb-8 grid grid-cols-1 md:grid-cols-3 items-end gap-4">

                    <div className="md:col-span-2">

                        <Input 

                            label={t('projects.search_label')}

                            name="search"

                            placeholder={t('projects.search_placeholder')}

                            value={searchTerm}

                            onChange={e => setSearchTerm(e.target.value)}

                        />

                    </div>

                    <div className="text-center md:text-left">

                        {isCurrentUserAdmin && <Button onClick={() => setCreateModalOpen(true)}>{t('projects.create_new')}</Button>}

                    </div>

                </div>



                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                    {activeProjects.map(project => {

                        const today = new Date();

                        today.setHours(0, 0, 0, 0);

                        const showDate = new Date(project.data.eventData.showDate);

                        const isFinished = showDate < today;



                        return (

                            <div key={project.id} className={`relative bg-component rounded-lg shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col group ${isFinished ? 'opacity-70 !bg-inner-component' : ''}`}>

                                {isFinished && <FinishedIcon />}

                                <div className="p-6 flex-1 cursor-pointer min-w-0" onClick={() => selectProject(project.id)}>

                                    <h2 className="text-xl font-bold text-primary truncate" title={project.name}>{project.name}</h2>

                                    <p className="text-xs text-secondary mt-2">

                                        Last modified: {new Date(project.lastModified).toLocaleString('es-ES')}

                                    </p>

                                    <p className="text-xs text-secondary mt-1 flex items-center" title={`Created by ${project.ownerEmail}`}>

                                        <UserIcon /> {project.ownerEmail}

                                    </p>

                                </div>

                                <div className="p-3 bg-inner-component border-t border-component rounded-b-lg flex items-center gap-2">

                                     <button

                                        onClick={(e) => {

                                            e.stopPropagation();

                                            if(isCurrentUserAdmin) {

                                                archiveProject(project.id);

                                            } else {

                                                alert("Only admins can archive projects.");

                                            }

                                        }}

                                        className={`w-1/2 text-center text-xs font-semibold transition-opacity ${isCurrentUserAdmin ? 'text-accent hover:text-blue-400 opacity-70 hover:opacity-100' : 'text-gray-400 cursor-not-allowed opacity-50'}`}

                                        title={isCurrentUserAdmin ? "Archive Project" : "Only admins can archive"}

                                    >

                                        Archive

                                    </button>

                                    <div className="w-px h-4 bg-border-medium"></div>

                                    <button

                                        onClick={(e) => {

                                            e.stopPropagation();

                                            if(isCurrentUserAdmin) {

                                                setProjectToDelete(project.id);

                                            } else {

                                                alert("Only admins can delete projects.");

                                            }

                                        }}

                                        className={`w-1/2 text-center text-xs font-semibold transition-opacity ${isCurrentUserAdmin ? 'text-red-500 hover:text-red-700 opacity-70 hover:opacity-100' : 'text-gray-400 cursor-not-allowed opacity-50'}`}

                                        title={isCurrentUserAdmin ? "Delete Project" : "Only admins can delete"}

                                    >

                                        Delete

                                    </button>

                                </div>

                            </div>

                        );

                    })}

                </div>

                 {projects.length === 0 && (

                     <div className="text-center py-16 px-6 bg-inner-component rounded-lg border-2 border-dashed border-component mt-8">

                        <h3 className="text-lg font-semibold text-primary">No Projects Yet</h3>

                        <p className="mt-2 text-sm text-secondary">Click "Create New Project" to get started.</p>

                    </div>

                )}

                {activeProjects.length === 0 && projects.length > 0 && (

                     <div className="text-center py-16 px-6 bg-inner-component rounded-lg border-2 border-dashed border-component mt-8">

                        <h3 className="text-lg font-semibold text-primary">No Active Projects</h3>

                        <p className="mt-2 text-sm text-secondary">Create a new project or restore one from the archive.</p>

                    </div>

                )}



                {sortedGroupKeys.length > 0 && (

                    <div className="mt-16">

                        <h2 className="text-3xl font-bold text-primary mb-6 text-center">Archived Projects</h2>

                        {sortedGroupKeys.map(month => (

                            <div key={month} className="mb-8">

                                <h3 className="text-xl font-semibold text-secondary mb-4 border-b border-component pb-2">{month}</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                                    {groupedArchived[month].map(project => (

                                        <div key={project.id} className="bg-component rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col group opacity-70 hover:opacity-100">

                                            <div className="p-6 flex-1">

                                                <h2 className="text-lg font-bold text-primary truncate" title={project.name}>{project.name}</h2>

                                                <p className="text-xs text-secondary mt-2">

                                                    Archived: {new Date(project.archivedAt!).toLocaleDateString('es-ES')}

                                                </p>

                                                <p className="text-xs text-secondary mt-1 flex items-center" title={`Created by ${project.ownerEmail}`}>

                                                    <UserIcon /> {project.ownerEmail}

                                                </p>

                                            </div>

                                            <div className="p-3 bg-inner-component border-t border-component rounded-b-lg flex items-center gap-2">

                                                <button

                                                    onClick={(e) => {

                                                        e.stopPropagation();

                                                        if (isCurrentUserAdmin) {

                                                            unarchiveProject(project.id);

                                                        } else {

                                                            alert("Only admins can unarchive projects.");

                                                        }

                                                    }}

                                                    className={`w-1/2 text-center text-xs font-semibold transition-opacity ${isCurrentUserAdmin ? 'text-accent hover:text-blue-400 opacity-70 hover:opacity-100' : 'text-gray-400 cursor-not-allowed opacity-50'}`}

                                                    title={isCurrentUserAdmin ? "Unarchive Project" : "Only admins can unarchive"}

                                                >

                                                    Unarchive

                                                </button>

                                                <div className="w-px h-4 bg-border-medium"></div>

                                                <button

                                                    onClick={(e) => {

                                                        e.stopPropagation();

                                                        if(isCurrentUserAdmin) {

                                                            setProjectToDelete(project.id);

                                                        } else {

                                                            alert("Only admins can delete projects.");

                                                        }

                                                    }}

                                                    className={`w-1/2 text-center text-xs font-semibold transition-opacity ${isCurrentUserAdmin ? 'text-red-500 hover:text-red-700 opacity-70 hover:opacity-100' : 'text-gray-400 cursor-not-allowed opacity-50'}`}

                                                    title={isCurrentUserAdmin ? "Delete Project" : "Only admins can delete"}

                                                >

                                                    Delete

                                                </button>

                                            </div>

                                        </div>

                                    ))}

                                </div>

                            </div>

                        ))}

                    </div>

                )}



            </div>

             <ConfirmationModal

                isOpen={!!projectToDelete}

                onClose={() => setProjectToDelete(null)}

                onConfirm={() => {

                    if (projectToDelete) {

                        deleteProject(projectToDelete);

                    }

                    setProjectToDelete(null);

                }}

                title="Delete Project"

            >

                Are you sure you want to permanently delete the project "<strong>{projectToConfirm?.name}</strong>"? This action cannot be undone.

            </ConfirmationModal>



                        <Modal isOpen={isCreateModalOpen} onClose={() => setCreateModalOpen(false)} title="Create New Project">



                            <div className="space-y-4">



                                <Button onClick={() => { createProject(); setCreateModalOpen(false); }} className="w-full">Create Blank Project</Button>



                                <div className="my-4 text-center text-secondary">or</div>



                                <h3 className="text-lg font-bold text-primary">Create from Template</h3>



                                <div className="max-h-64 overflow-y-auto space-y-2">



                                    {projectTemplates.length === 0 ? (



                                        <p className="text-secondary text-center">No templates available.</p>



                                    ) : (



                                        projectTemplates.map(template => (



                                            <div key={template.id} onClick={() => { createProject(template); setCreateModalOpen(false); }} className="p-4 bg-inner-component rounded-lg cursor-pointer hover:bg-accent hover:text-white">



                                                <p className="font-bold">{template.name}</p>



                                                <p className="text-xs">Created by {template.ownerEmail} on {new Date(template.createdAt).toLocaleDateString()}</p>



                                            </div>



                                        ))



                                    )}



                                </div>



                            </div>



                        </Modal>



            



                        



            {pendingProjectAccess && (

                <Modal isOpen={true} onClose={() => setPendingProjectAccess(null)} title="Enter Access Code">

                    <p className="text-secondary mb-4">This project requires an access code.</p>

                    <Input

                        label="Access Code"

                        name="accessCode"

                        value={accessCodeInput}

                        onChange={e => setAccessCodeInput(e.target.value)}

                        onKeyPress={e => {

                            if (e.key === 'Enter') {

                                pendingProjectAccess.callback(accessCodeInput);

                                setAccessCodeInput('');

                            }

                        }}

                    />

                    <div className="mt-6 flex justify-end gap-4">

                        <Button onClick={() => setPendingProjectAccess(null)} className="!bg-gray-500 hover:!bg-gray-600">

                            Cancel

                        </Button>

                        <Button onClick={() => {

                            pendingProjectAccess.callback(accessCodeInput);

                            setAccessCodeInput('');

                        }}>Submit</Button>

                    </div>

                </Modal>

            )}

        </div>

    );

};



export default ProjectsView;