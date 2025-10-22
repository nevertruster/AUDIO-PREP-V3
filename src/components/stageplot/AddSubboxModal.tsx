
import React, { useState } from 'react';
import type { StagePlotSubboxDefinition } from '../../types';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';

interface AddSubboxModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddSubbox: (subbox: Omit<StagePlotSubboxDefinition, 'id'>) => void;
    title: string;
}

const AddSubboxModal: React.FC<AddSubboxModalProps> = ({ isOpen, onClose, onAddSubbox, title }) => {
    const [name, setName] = useState('Stage Left');
    const [size, setSize] = useState<8|16>(8);
    const [color, setColor] = useState('#ef4444');
    const colors = { Red: '#ef4444', Blue: '#3b82f6', Yellow: '#f59e0b', Green: '#10b981', Orange: '#f97316', Gray: '#6b7280', Purple: '#8b5cf6' };

    const handleAdd = () => { onAddSubbox({ name, size, color }); onClose(); };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-4">
                <Input label="Subbox Name" value={name} onChange={e => setName(e.target.value)} />
                <div>
                    <label className="block text-sm font-medium text-secondary mb-1">Size</label>
                    <select value={size} onChange={e => setSize(Number(e.target.value) as 8|16)} className="w-full input-field">
                        <option value={8}>8 Channels</option>
                        <option value={16}>16 Channels</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-secondary mb-1">Color</label>
                    <div className="flex gap-2 flex-wrap">
                        {Object.entries(colors).map(([name, c]) => (
                            <button key={c} onClick={() => setColor(c)} className={`w-8 h-8 rounded-full transition-transform transform hover:scale-110 ${color === c ? 'ring-2 ring-offset-2 ring-offset-component ring-accent' : ''}`} title={name} style={{ backgroundColor: c }}></button>
                        ))}
                    </div>
                </div>
            </div>
            <div className="mt-6 text-right"><Button onClick={handleAdd}>Add Subbox</Button></div>
        </Modal>
    );
};

export default AddSubboxModal;
