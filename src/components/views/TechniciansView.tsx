import React, { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import Card from '../common/Card';
import Input from '../common/Input';
import Button from '../common/Button';
import type { Technician } from '../../types';
import ConfirmationModal from '../common/ConfirmationModal';

const TechniciansView: React.FC = () => {
    const { technicians, setCurrentGlobalView, deleteTechnician } = useStore();
    const [searchTerm, setSearchTerm] = useState('');
    const [technicianToDelete, setTechnicianToDelete] = useState<Technician | null>(null);

    const filteredAndSortedTechnicians = useMemo(() => {
        return technicians
            .filter(tech =>
                `${tech.firstName} ${tech.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                tech.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                tech.dni.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .sort((a, b) => a.lastName.localeCompare(b.lastName));
    }, [technicians, searchTerm]);

    const handleConfirmDelete = () => {
        if (technicianToDelete) {
            deleteTechnician(technicianToDelete.id);
            setTechnicianToDelete(null);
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
                        <div key={tech.id} className="bg-inner-component p-4 rounded-lg">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-xl font-bold text-primary">{tech.firstName} {tech.lastName}</h3>
                                    <p className="text-secondary text-sm">{tech.email}</p>
                                </div>
                                <div className="text-right">
                                    <Button onClick={() => setTechnicianToDelete(tech)} className="!bg-red-600 hover:!bg-red-700 text-xs py-1">Delete</Button>
                                </div>
                            </div>
                            <div className="mt-4 pt-4 border-t border-component grid grid-cols-2 md:grid-cols-3 gap-2">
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
        </div>
    );
};

export default TechniciansView;