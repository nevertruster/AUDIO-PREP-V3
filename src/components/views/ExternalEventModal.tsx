import React, { useState, useEffect } from 'react';
import type { CalendarEvent } from '../../types';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import useStore from '../../store/useStore';

interface ExternalEventModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (event: Omit<CalendarEvent, 'id'> & { id?: string }) => void;
    event: Partial<CalendarEvent> | null;
}

const ExternalEventModal: React.FC<ExternalEventModalProps> = ({ isOpen, onClose, onSave, event }) => {
    const [title, setTitle] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    useEffect(() => {
        if (event) {
            setTitle(event.title || '');
            setStartDate(event.startDate || '');
            setEndDate(event.endDate || '');
        } else {
            setTitle('');
            setStartDate('');
            setEndDate('');
        }
    }, [event, isOpen]);

    const handleSave = () => {
        if (!title || !startDate || !endDate) {
            // Basic validation
            useStore.getState().addToast('Please fill all fields.', 'error');
            return;
        }
        onSave({ id: event?.id, title, startDate, endDate });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={event?.id ? 'Edit External Event' : 'Add External Event'}>
            <div className="space-y-4">
                <Input 
                    label="Event Title" 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    required 
                />
                <Input 
                    label="Start Date" 
                    type="date" 
                    value={startDate} 
                    onChange={e => setStartDate(e.target.value)} 
                    required 
                />
                <Input 
                    label="End Date" 
                    type="date" 
                    value={endDate} 
                    onChange={e => setEndDate(e.target.value)} 
                    required 
                />
            </div>
            <div className="mt-6 flex justify-end">
                <Button onClick={handleSave}>Save Event</Button>
            </div>
        </Modal>
    );
};

export default ExternalEventModal;
