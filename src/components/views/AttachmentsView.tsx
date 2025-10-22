import React, { useState } from 'react';
import type { Attachment } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import { useAppContext } from '../../contexts/AppContext';
import EmptyState from '../common/EmptyState';
import ConfirmationModal from '../common/ConfirmationModal';

const AttachmentIconSVG = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
    </svg>
);

const AttachmentsView: React.FC = () => {
    const { attachments, setAttachments } = useAppContext();
    const [isModalOpen, setModalOpen] = useState(false);
    const [formData, setFormData] = useState({ name: '', url: '' });
    const [attachmentToDelete, setAttachmentToDelete] = useState<Attachment | null>(null);

    const handleAdd = () => {
        if(formData.name && formData.url) {
            setAttachments([...attachments, { ...formData, id: Date.now() }]);
            setModalOpen(false);
            setFormData({ name: '', url: '' });
        }
    };

    const handleConfirmDelete = () => {
        if (attachmentToDelete) {
            setAttachments(prev => prev.filter(att => att.id !== attachmentToDelete.id));
            setAttachmentToDelete(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold neon-accent">Attachments</h2>
                <Button onClick={() => setModalOpen(true)}>Add Attachment</Button>
            </div>
            {attachments.length === 0 ? (
                 <EmptyState
                    icon={<AttachmentIconSVG />}
                    title="No Attachments Added"
                    message="Link to important documents like floor plans, run of show, or input lists."
                    actionText="Add Attachment"
                    onActionClick={() => setModalOpen(true)}
                />
            ) : (
                <ul className="space-y-2">
                    {attachments.map(att => (
                        <li key={att.id} className="flex justify-between items-center bg-inner-component p-3 rounded-md group">
                            <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline font-medium">{att.name}</a>
                            <button
                                onClick={() => setAttachmentToDelete(att)}
                                className="p-1 rounded-full text-secondary hover:bg-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Delete Attachment"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Add New Attachment">
                <div className="space-y-4">
                    <Input label="Name" name="name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                    <Input label="URL" name="url" value={formData.url} onChange={e => setFormData({ ...formData, url: e.target.value })} />
                </div>
                <div className="mt-6 text-right">
                    <Button onClick={handleAdd}>Add</Button>
                </div>
            </Modal>
            <ConfirmationModal
                isOpen={!!attachmentToDelete}
                onClose={() => setAttachmentToDelete(null)}
                onConfirm={handleConfirmDelete}
                title="Delete Attachment"
            >
                Are you sure you want to delete the attachment "{attachmentToDelete?.name}"? This action cannot be undone.
            </ConfirmationModal>
        </Card>
    );
};

export default AttachmentsView;