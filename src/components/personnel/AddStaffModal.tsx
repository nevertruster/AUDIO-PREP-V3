import React, { useState } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';

interface AddStaffModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddStaff: (name: string, role: string) => void;
}

const AddStaffModal: React.FC<AddStaffModalProps> = ({ isOpen, onClose, onAddStaff }) => {
    const [name, setName] = useState('');
    const [role, setRole] = useState('Technician');

    const handleAdd = () => {
        if (name && role) {
            onAddStaff(name, role);
            onClose();
            setName('');
            setRole('Technician');
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Add Staff Member">
            <div className="space-y-4">
                <Input label="Name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Jane Doe" />
                <Input label="Role" value={role} onChange={e => setRole(e.target.value)} placeholder="e.g., FOH Engineer" />
            </div>
            <div className="mt-6 text-right">
                <Button onClick={handleAdd}>Add Member</Button>
            </div>
        </Modal>
    );
};

export default AddStaffModal;
