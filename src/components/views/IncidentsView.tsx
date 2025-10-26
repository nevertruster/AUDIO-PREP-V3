import React, { useState } from 'react';
import useStore from '../../store/useStore';
import type { Incident } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import EmptyState from '../common/EmptyState';
import ConfirmationModal from '../common/ConfirmationModal';

const IncidentIconSVG = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="h-full w-full">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
);

const IncidentsView: React.FC = () => {
    const { incidents, setIncidents, addToast } = useStore();
    const [isModalOpen, setModalOpen] = useState(false);
    const [newIncidentDescription, setNewIncidentDescription] = useState('');
    const [newIncidentImages, setNewIncidentImages] = useState<string[]>([]);
    const [incidentToDelete, setIncidentToDelete] = useState<Incident | null>(null);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const imagePromises = files.map(file => {
                return new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = event => {
                        if (event.target?.result) {
                            resolve(event.target.result as string);
                        } else {
                            reject(new Error("Failed to read file"));
                        }
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
            });

            Promise.all(imagePromises)
                .then(base64Images => {
                    setNewIncidentImages(prev => [...prev, ...base64Images]);
                })
                .catch(error => {
                    addToast(`Error reading images: ${error.message}`, 'error');
                });
        }
    };

    const handleAddIncident = () => {
        if (!newIncidentDescription) {
            addToast('Please provide a description for the incident.', 'error');
            return;
        }
        const newIncident: Incident = {
            id: Date.now(),
            description: newIncidentDescription,
            images: newIncidentImages,
        };
        setIncidents(prev => [...prev, newIncident]);
        setModalOpen(false);
        setNewIncidentDescription('');
        setNewIncidentImages([]);
    };

    const handleConfirmDelete = () => {
        if (incidentToDelete) {
            setIncidents(prev => prev.filter(inc => inc.id !== incidentToDelete.id));
            setIncidentToDelete(null);
            addToast('Incident deleted.', 'info');
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold neon-accent">Incidents</h2>
                <Button onClick={() => setModalOpen(true)}>Report New Incident</Button>
            </div>

            {incidents.length === 0 ? (
                <EmptyState
                    icon={<IncidentIconSVG />}
                    title="No Incidents Reported"
                    message="This is a good thing! If something goes wrong, you can report it here."
                    actionText="Report First Incident"
                    onActionClick={() => setModalOpen(true)}
                />
            ) : (
                <div className="space-y-6">
                    {incidents.map(incident => (
                        <div key={incident.id} className="bg-inner-component p-4 rounded-lg group relative">
                            <button
                                onClick={() => setIncidentToDelete(incident)}
                                className="absolute top-2 right-2 p-1 rounded-full text-secondary bg-inner-component hover:bg-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Delete Incident"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                            <p className="text-secondary mb-4">{incident.description}</p>
                            {incident.images.length > 0 && (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {incident.images.map((image, index) => (
                                        <a href={image} target="_blank" rel="noopener noreferrer" key={index}>
                                            <img src={image} alt={`Incident image ${index + 1}`} className="rounded-md object-cover h-40 w-full" />
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Report a New Incident">
                <div className="space-y-4">
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-secondary mb-1">Description</label>
                        <textarea
                            id="description"
                            value={newIncidentDescription}
                            onChange={e => setNewIncidentDescription(e.target.value)}
                            rows={4}
                            className="w-full input-field"
                            placeholder="Describe what happened..."
                        />
                    </div>
                    <div>
                        <label htmlFor="images" className="block text-sm font-medium text-secondary mb-1">Upload Photos</label>
                        <input
                            id="images"
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-accent hover:file:bg-violet-100"
                        />
                    </div>
                    {newIncidentImages.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                            {newIncidentImages.map((image, index) => (
                                <img key={index} src={image} className="rounded-md object-cover h-24 w-full" />
                            ))}
                        </div>
                    )}
                </div>
                <div className="mt-6 text-right">
                    <Button onClick={handleAddIncident}>Submit Incident</Button>
                </div>
            </Modal>

            <ConfirmationModal
                isOpen={!!incidentToDelete}
                onClose={() => setIncidentToDelete(null)}
                onConfirm={handleConfirmDelete}
                title="Delete Incident"
            >
                Are you sure you want to delete this incident? This action cannot be undone.
            </ConfirmationModal>
        </Card>
    );
};

export default IncidentsView;