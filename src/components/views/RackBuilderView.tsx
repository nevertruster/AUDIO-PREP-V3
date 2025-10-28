import React, { useState } from 'react';
import type { Rack as RackType } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Rack from '../rack/Rack';
import useStore from '../../store/useStore';
import EmptyState from '../common/EmptyState';

const RackIconSVG = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="h-full w-full">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0021 18V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v12a2.25 2.25 0 002.25 2.25z" />
    </svg>
);


const RackBuilderView: React.FC = () => {
    const { racks, addRack, updateRack, deleteRack } = useStore();
    const [isRackModalOpen, setRackModalOpen] = useState(false);

    const hasDoubleRack = racks.some(rack => rack.type === 'double');

    const gridClasses = hasDoubleRack
        ? "grid grid-cols-1 gap-8 items-start"
        : "grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-8 items-start";

    return (
        <div className="space-y-8">
            <Card>
                <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold neon-accent">Rack Builder</h2>
                    <Button onClick={() => setRackModalOpen(true)}>Add New Rack</Button>
                </div>
            </Card>
            
            {racks.length === 0 ? (
                <EmptyState
                    icon={<RackIconSVG />}
                    title="No Racks Created Yet"
                    message="Get started by creating your first equipment rack."
                    actionText="Add New Rack"
                    onActionClick={() => setRackModalOpen(true)}
                />
            ) : (
                <div className={gridClasses}>
                    {racks.map(rack => (
                        <div className={`overflow-x-auto ${rack.type === 'double' ? 'min-w-[620px]' : ''}`}>
                        <Rack
                            key={rack.id}
                            rack={rack}
                            onUpdate={updateRack}
                            onDeleteRack={deleteRack}
                        />
                    </div>
                    ))}
                </div>
            )}


            <AddRackModal 
                isOpen={isRackModalOpen} 
                onClose={() => setRackModalOpen(false)} 
                onAddRack={addRack}
                title="Create New Rack"
            />
        </div>
    );
};


interface AddRackModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddRack: (rack: Omit<RackType, 'id' | 'equipmentFront' | 'equipmentBack'>) => void;
    title: string;
}

const AddRackModal: React.FC<AddRackModalProps> = ({ isOpen, onClose, onAddRack, title }) => {
    const [name, setName] = useState('FOH Rack');
    const [type, setType] = useState<'single' | 'double'>('single');
    const [height, setHeight] = useState(16);

    const handleAdd = () => {
        onAddRack({ name, type, height: parseInt(String(height), 10) });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-4">
                <Input label="Rack Name" value={name} onChange={e => setName(e.target.value)} />
                <div>
                    <label className="block text-sm font-medium text-secondary mb-1">Type</label>
                    <select value={type} onChange={e => setType(e.target.value as 'single' | 'double')} className="w-full input-field">
                        <option value="single">Single</option>
                        <option value="double">Double</option>
                    </select>
                </div>
                <Input label={`Height (1-48U)`} type="number" value={height} onChange={e => setHeight(Math.max(1, Math.min(48, parseInt(e.target.value, 10) || 1)))} />
            </div>
            <div className="mt-6 text-right">
                <Button onClick={handleAdd}>Create Rack</Button>
            </div>
        </Modal>
    );
};

export default RackBuilderView;