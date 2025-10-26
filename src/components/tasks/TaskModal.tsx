import React, { useState, useEffect } from 'react';
import useStore from '../../store/useStore';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import type { Task, StaffMember } from '../../types';

interface TaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (task: Omit<Task, 'id' | 'createdAt' | 'status'>) => void;
    task?: Task | null;
}

const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, onSave, task }) => {
    const { staff } = useStore();
    const [title, setTitle] = useState('');
    const [assigneeId, setAssigneeId] = useState('');
    const [dueDate, setDueDate] = useState('');

    useEffect(() => {
        if (task) {
            setTitle(task.title);
            setAssigneeId(task.assigneeId);
            setDueDate(task.dueDate || '');
        } else {
            setTitle('');
            setAssigneeId('');
            setDueDate('');
        }
    }, [task, isOpen]);

    const handleSave = () => {
        if (!title || !assigneeId) {
            // Basic validation
            return;
        }
        const assignee = staff.find(s => s.id === assigneeId);
        if (!assignee) return;

        onSave({
            title,
            assigneeId,
            assigneeName: assignee.name,
            dueDate,
        });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={task ? 'Edit Task' : 'Add New Task'}>
            <div className="space-y-4">
                <Input
                    label="Task Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., 'Patch FOH'"
                    required
                />
                <div>
                    <label htmlFor="assignee" className="block text-sm font-medium text-secondary mb-1">Assign To</label>
                    <select
                        id="assignee"
                        value={assigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        className="w-full input-field"
                        required
                    >
                        <option value="" disabled>Select a staff member</option>
                        {staff.map(member => (
                            <option key={member.id} value={member.id}>
                                {member.name}
                            </option>
                        ))}
                    </select>
                </div>
                <Input
                    label="Due Date (Optional)"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                />
            </div>
            <div className="mt-6 flex justify-end">
                <Button onClick={handleSave}>
                    {task ? 'Save Changes' : 'Add Task'}
                </Button>
            </div>
        </Modal>
    );
};

export default TaskModal;
