import React, { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import Modal from '../common/Modal';
import Input from '../common/Input';
import type { Technician } from '../../types';

interface AddStaffFromDbModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddStaff: (technician: Technician) => void;
}

const AddStaffFromDbModal: React.FC<AddStaffFromDbModalProps> = ({ isOpen, onClose, onAddStaff }) => {
    const { technicians, staff: currentStaff } = useStore();
    const [searchTerm, setSearchTerm] = useState('');

    const availableTechnicians = useMemo(() => {
        const currentStaffIds = new Set(currentStaff.map(s => s.id));
        return technicians.filter(
            tech =>
                !currentStaffIds.has(tech.id) &&
                (`${tech.firstName} ${tech.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                tech.email.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [technicians, currentStaff, searchTerm]);

    const handleSelect = (tech: Technician) => {
        onAddStaff(tech);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Add Staff from Database">
            <div className="mb-4">
                <Input label="Search Technicians" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by name or email..." />
            </div>
            <div className="max-h-96 overflow-y-auto space-y-2">
                {availableTechnicians.map(tech => (
                    <div key={tech.id} onClick={() => handleSelect(tech)} className="p-3 bg-inner-component rounded-lg cursor-pointer hover:bg-accent hover:text-white">
                        <p className="font-bold">{tech.firstName} {tech.lastName}</p>
                        <p className="text-sm">{tech.email}</p>
                    </div>
                ))}
                {availableTechnicians.length === 0 && (
                    <p className="text-center text-secondary py-4">No available technicians found.</p>
                )}
            </div>
        </Modal>
    );
};

export default AddStaffFromDbModal;