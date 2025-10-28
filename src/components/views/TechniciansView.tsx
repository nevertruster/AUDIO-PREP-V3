import React, { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import Card from '../common/Card';
import Input from '../common/Input';
import Button from '../common/Button';
import type { Technician } from '../../types';
import ConfirmationModal from '../common/ConfirmationModal';
import Modal from '../common/Modal';
import TechnicianForm from './TechnicianForm';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';

const TechniciansView: React.FC = () => {
    const { technicians, setCurrentGlobalView, deleteTechnician, addToast, setViewingTechnicianId, setMainView } = useStore();
    const [searchTerm, setSearchTerm] = useState('');
    const [technicianToDelete, setTechnicianToDelete] = useState<Technician | null>(null);
    const [editingTechnician, setEditingTechnician] = useState<Technician | null>(null);

    const filteredAndSortedTechnicians = useMemo(() => {
        return technicians
            .filter(tech =>
                `${tech.firstName} ${tech.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                tech.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (tech.dni && tech.dni.toLowerCase().includes(searchTerm.toLowerCase()))
            )
            .sort((a, b) => a.lastName.localeCompare(b.lastName));
    }, [technicians, searchTerm]);

    const handleConfirmDelete = () => {
        if (technicianToDelete) {
            deleteTechnician(technicianToDelete.id);
            setTechnicianToDelete(null);
        }
    };

    const handleSave = async (data: Partial<Technician>) => {
        if (!editingTechnician) return;
        try {
            await setDoc(doc(db, 'technicians', editingTechnician.id), data, { merge: true });
            addToast('Technician profile updated!', 'success');
            setEditingTechnician(null);
        } catch (error) {
            console.error(error);
            addToast('Failed to update profile.', 'error');
        }
    };

    const DetailItem: React.FC<{ label: string; value: string | boolean }> = ({ label, value }) => (
        <div className="text-sm">
            <span className="font-semibold text-secondary">{label}: </span>
            {typeof value === 'boolean' ? (
                <span className={value ? 'text-green-500 font-bold' : 'text-red-500 font-bold'}>{value ? 'Yes' : 'No'}</span>
            ) : (
                <span className="text-primary">{value}</span>
            )}
        </div>
    );

    return (
        <div className="p-8">
            <Card>
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold text-primary mb-4">Technician Database</h1>
                    <Button onClick={() => setCurrentGlobalView('projects')}>Back to Projects</Button>
                </div>
                <div className="mb-6">
                    <Input
                        label="Search Technicians"
                        name="search"
                        placeholder="Search by name, email, or DNI..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="space-y-4">
                    {filteredAndSortedTechnicians.map(tech => (
                        <div key={tech.id} className="bg-inner-component p-4 rounded-lg flex items-start gap-4">
                            {tech.photoURL ? (
                                <img src={tech.photoURL} alt={`${tech.firstName} ${tech.lastName}`} className="w-24 h-24 rounded-full object-cover border-2 border-component" />
                            ) : (
                                <div className="w-24 h-24 rounded-full bg-component flex items-center justify-center text-secondary text-xs">No Photo</div>
                            )}
                            <div className="flex-grow min-w-0">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-xl font-bold text-primary">{tech.firstName} {tech.lastName}</h3>
                                        <p className="text-secondary text-sm">{tech.email}</p>
                                    </div>
                                    <div className="text-right flex gap-2">
                                        <Button onClick={() => { setViewingTechnicianId(tech.id); setMainView('profile'); }} className="text-xs py-1 !bg-blue-500 hover:!bg-blue-600">View Profile</Button>
                                        <Button onClick={() => setEditingTechnician(tech)} className="text-xs py-1">Edit</Button>
                                        <Button onClick={() => setTechnicianToDelete(tech)} className="!bg-red-600 hover:!bg-red-700 text-xs py-1">Delete</Button>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-component grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                    <DetailItem label="DNI" value={tech.dni} />
                                    <DetailItem label="Phone" value={tech.phoneNumber} />
                                    <DetailItem label="City" value={tech.city} />
                                    <DetailItem label="DOB" value={tech.dob} />
                                    <DetailItem label="Heights Cert." value={tech.heightCertification} />
                                    <DetailItem label="Driving License" value={tech.drivingLicense} />
                                    <DetailItem label="Forklift" value={tech.forkliftLicense} />
                                    <DetailItem label="Aerial Lift" value={tech.liftLicense} />
                                    <DetailItem label="Willing to Drive" value={tech.willingToDrive} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </Card>
            <ConfirmationModal
                isOpen={!!technicianToDelete}
                onClose={() => setTechnicianToDelete(null)}
                onConfirm={handleConfirmDelete}
                title="Delete Technician Profile"
            >
                Are you sure you want to permanently delete the profile for <strong>{technicianToDelete?.firstName} {technicianToDelete?.lastName}</strong>? This action cannot be undone.
            </ConfirmationModal>
            {editingTechnician && (
                <Modal isOpen={!!editingTechnician} onClose={() => setEditingTechnician(null)} title={`Edit Profile: ${editingTechnician.firstName} ${editingTechnician.lastName}`}>
                    <TechnicianForm 
                        technician={editingTechnician}
                        onSave={handleSave}
                        onClose={() => setEditingTechnician(null)}
                    />
                </Modal>
            )}
        </div>
    );
};

export default TechniciansView;