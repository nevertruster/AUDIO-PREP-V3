import React, { useState, useEffect } from 'react';
import type { StaffMember, TimeLog } from '../../types';
import Modal from '../common/Modal';
import Button from '../common/Button';

interface TimeLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (logs: { staffId: string; hours: number }[]) => void;
    selectedDate: string;
    staff: StaffMember[];
    existingLogs: TimeLog[];
}

const TimeLogModal: React.FC<TimeLogModalProps> = ({ isOpen, onClose, onSave, selectedDate, staff, existingLogs }) => {
    const [hours, setHours] = useState<{[staffId: string]: number}>({});

    useEffect(() => {
        if (isOpen) {
            const initialHours: {[staffId: string]: number} = {};
            staff.forEach(member => {
                const log = existingLogs.find(l => l.staffId === member.id && l.date === selectedDate);
                initialHours[member.id] = log ? log.hours : 0;
            });
            setHours(initialHours);
        }
    }, [isOpen, selectedDate, staff, existingLogs]);

    const handleHourChange = (staffId: string, value: string) => {
        setHours(prev => ({ ...prev, [staffId]: Number(value) || 0 }));
    };

    const handleSave = () => {
        const logsToSave = Object.entries(hours).map(([staffId, hours]) => ({ staffId, hours }));
        onSave(logsToSave);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Log Hours for ${selectedDate}`}>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                {staff.map(member => (
                    <div key={member.id} className="flex items-center justify-between">
                        <div>
                            <p className="font-bold text-primary">{member.name}</p>
                            <p className="text-sm text-secondary">{member.role}</p>
                        </div>
                        <input 
                            type="number"
                            min="0"
                            step="0.5"
                            value={hours[member.id] || 0}
                            onChange={(e) => handleHourChange(member.id, e.target.value)}
                            className="w-24 input-field"
                        />
                    </div>
                ))}
            </div>
            <div className="mt-6 text-right">
                <Button onClick={handleSave}>Save Hours</Button>
            </div>
        </Modal>
    );
};

export default TimeLogModal;
