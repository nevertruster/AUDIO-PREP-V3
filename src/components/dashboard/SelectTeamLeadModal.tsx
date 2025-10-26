import React, { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import Modal from '../common/Modal';
import Input from '../common/Input';
import type { Technician } from '../../types';

interface SelectTeamLeadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (name: string) => void;
}

const SelectTeamLeadModal: React.FC<SelectTeamLeadModalProps> = ({ isOpen, onClose, onSelect }) => {
    const { technicians } = useStore();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredTechnicians = useMemo(() => {
        return technicians.filter(
            tech =>
                (`${tech.firstName} ${tech.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                tech.email.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [technicians, searchTerm]);

    const handleSelect = (tech: Technician) => {
        onSelect(`${tech.firstName} ${tech.lastName}`);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Select Team Lead">
            <div className="mb-4">
                <Input label="Search Technicians" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by name or email..." />
            </div>
            <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredTechnicians.map(tech => (
                    <div key={tech.id} onClick={() => handleSelect(tech)} className="p-3 bg-inner-component rounded-lg cursor-pointer hover:bg-accent hover:text-white">
                        <p className="font-bold">{tech.firstName} {tech.lastName}</p>
                        <p className="text-sm">{tech.email}</p>
                    </div>
                ))}
                {filteredTechnicians.length === 0 && (
                    <p className="text-center text-secondary py-4">No technicians found.</p>
                )}
            </div>
        </Modal>
    );
};

export default SelectTeamLeadModal;
