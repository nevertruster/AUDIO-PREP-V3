import React, { useState } from 'react';
import useStore from '../../store/useStore';
import type { TransportItem, TransportType } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';

const TransportView: React.FC = () => {
    const { transport, setTransport, transportObservations, setTransportObservations } = useStore();
    const [isModalOpen, setModalOpen] = useState(false);
    const [editingTransport, setEditingTransport] = useState<Partial<TransportItem> | null>(null);

    const transportTypes: TransportType[] = ['FURGO', 'CARROZADO', 'CAMION 4M', 'CAMION 6M', 'CAMION 9M', 'TRAILER', 'FASTVAN'];

    const handleSave = (item: Omit<TransportItem, 'id'> & { id?: number }) => {
        if (item.id) {
            setTransport(prev => prev.map(t => t.id === item.id ? { ...t, ...item } as TransportItem : t));
        } else {
            setTransport(prev => [...prev, { ...item, id: Date.now() } as TransportItem]);
        }
    };

    const handleDelete = (id: number) => {
        setTransport(prev => prev.filter(t => t.id !== id));
    };

    return (
        <Card>
            <h2 className="text-2xl font-bold mb-4 neon-accent">Transport</h2>
            <Button onClick={() => { setEditingTransport(null); setModalOpen(true); }}>Add Transport</Button>

            <div className="mt-6 space-y-4">
                {transport.map(item => (
                    <div key={item.id} className="bg-inner-component p-4 rounded-lg">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-bold text-primary">{item.type}</p>
                                <p className="text-sm text-secondary">Matrícula: {item.licensePlate}</p>
                                <p className="text-sm text-secondary">Hora de carga: {item.loadingTime}</p>
                                <p className="text-sm text-secondary">Orden de descarga: {item.unloadingOrder}</p>
                            </div>
                            <div>
                                <Button onClick={() => { setEditingTransport(item); setModalOpen(true); }} className="text-xs py-1 mr-2">Edit</Button>
                                <Button onClick={() => handleDelete(item.id)} className="text-xs py-1 !bg-red-600 hover:!bg-red-700">Delete</Button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-8">
                <h3 className="text-xl font-bold mb-2 text-primary">Observaciones</h3>
                <textarea
                    value={transportObservations}
                    onChange={e => setTransportObservations(e.target.value)}
                    rows={5}
                    className="w-full input-field"
                    placeholder="Añade aquí tus observaciones..."
                />
            </div>

            {isModalOpen && (
                <TransportModal
                    isOpen={isModalOpen}
                    onClose={() => setModalOpen(false)}
                    onSave={handleSave}
                    transport={editingTransport}
                    transportTypes={transportTypes}
                    title={editingTransport ? 'Edit Transport' : 'Add Transport'}
                />
            )}
        </Card>
    );
};

interface TransportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (item: Omit<TransportItem, 'id'> & { id?: number }) => void;
    transport: Partial<TransportItem> | null;
    transportTypes: TransportType[];
    title: string;
}

const TransportModal: React.FC<TransportModalProps> = ({ isOpen, onClose, onSave, transport, transportTypes, title }) => {
    const [formData, setFormData] = useState<Partial<TransportItem>>({});

    React.useEffect(() => {
        setFormData(transport || { type: transportTypes[0], loadingTime: '', unloadingOrder: '', licensePlate: '' });
    }, [transport, transportTypes]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSaveClick = () => {
        onSave(formData as Omit<TransportItem, 'id'> & { id?: number });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-secondary mb-1">Type</label>
                    <select name="type" value={formData.type} onChange={handleChange} className="w-full input-field">
                        {transportTypes.map(type => <option key={type} value={type}>{type}</option>)}
                    </select>
                </div>
                <Input label="Matrícula" name="licensePlate" value={formData.licensePlate || ''} onChange={handleChange} />
                <Input label="Hora de carga" name="loadingTime" value={formData.loadingTime || ''} onChange={handleChange} />
                <Input label="Orden de descarga" name="unloadingOrder" value={formData.unloadingOrder || ''} onChange={handleChange} />
            </div>
            <div className="mt-6 text-right">
                <Button onClick={handleSaveClick}>Save</Button>
            </div>
        </Modal>
    );
};

export default TransportView;
