import React from 'react';
import useStore from '../../store/useStore';
import Button from '../common/Button';
import Card from '../common/Card';
import TechnicianForm from './TechnicianForm';
import PersonalCalendar from './PersonalCalendar';

const ProfileView: React.FC = () => {
    const { setMainView, currentUser, currentUserTechnician, updateTechnicianProfile, viewingTechnicianId, technicians, setViewingTechnicianId } = useStore();

    const technicianToDisplay = viewingTechnicianId ? technicians.find(tech => tech.id === viewingTechnicianId) : currentUserTechnician;

    const handleSaveProfile = async (data: Partial<Technician>) => {
        if (!currentUser || !technicianToDisplay) return;
        await updateTechnicianProfile(technicianToDisplay.id, data);
    };

    return (
        <div className="p-4 md:p-8">
            <header className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-primary">{viewingTechnicianId ? `${technicianToDisplay?.firstName} ${technicianToDisplay?.lastName}'s Profile` : 'My Profile'}</h1>
                {viewingTechnicianId ? (
                    <Button onClick={() => { setMainView('technicians'); setViewingTechnicianId(null); }}>Back to Technicians</Button>
                ) : (
                    <Button onClick={() => setMainView('projects')}>Back to Projects</Button>
                )}
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Card>
                        <h2 className="text-2xl font-bold mb-4 neon-accent">My Details</h2>
                        <TechnicianForm 
                            technician={technicianToDisplay}
                            onSave={handleSaveProfile}
                            onClose={() => {}} // No close button needed on a full page
                            isModal={false} // Important for styling
                        />
                    </Card>
                </div>
                <div className="lg:col-span-1">
                    <Card>
                        <h2 className="text-2xl font-bold mb-4 neon-accent">{viewingTechnicianId ? `${technicianToDisplay?.firstName}'s` : 'My'} Calendar</h2>
                        <PersonalCalendar technician={technicianToDisplay} />
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ProfileView;
