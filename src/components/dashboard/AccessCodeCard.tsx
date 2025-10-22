import React, { useState, useCallback, memo } from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { useAppContext } from '../../contexts/AppContext';

const AccessCodeCard = memo(() => {
    const { activeProjectId, projects, currentUser, addToast, updateProjectAccessCode } = useAppContext();
    const activeProject = projects.find(p => p.id === activeProjectId);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newAccessCode, setNewAccessCode] = useState('');
    const [confirmAccessCode, setConfirmAccessCode] = useState('');

    if (!activeProject || !currentUser) return null;

    const adminEmails = [
        'marcosmejiass@gmail.com',
        'a.aguilera@fluge.es',
        'mshang@fluge.es',
        'rares@fluge.es',
        'jruiz@fluge.es',
        'pgomezllusa@fluge.es',
        'sjabonero@fluge.es',
        'clamadrid@fluge.es',
        'mmejias@fluge.es'
    ];
    const isCurrentUserAdmin = currentUser?.email && adminEmails.includes(currentUser.email);
    const isOwner = currentUser?.uid === activeProject.ownerId;

    if (!isOwner && !isCurrentUserAdmin) return null;

    const handleChangeCode = useCallback(async () => {
        if (newAccessCode !== confirmAccessCode) {
            addToast('New access codes do not match.', 'error');
            return;
        }
        if (newAccessCode.length < 4) {
            addToast('Access code must be at least 4 characters long.', 'error');
            return;
        }

        if (activeProjectId) {
            await updateProjectAccessCode(activeProjectId, newAccessCode);
        }
        setIsModalOpen(false);
        setNewAccessCode('');
        setConfirmAccessCode('');
    }, [newAccessCode, confirmAccessCode, activeProjectId, updateProjectAccessCode, addToast]);

    return (
        <Card>
            <h2 className="text-xl font-bold mb-4 text-primary">Project Access Code</h2>
            <div className="flex justify-between items-center">
                <p className="text-3xl font-bold text-accent">{activeProject.data.accessCode || 'N/A'}</p>
                <Button onClick={() => setIsModalOpen(true)}>Change Code</Button>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Change Access Code">
                <div className="space-y-4">
                    <Input label="New Access Code" name="newCode" value={newAccessCode} onChange={e => setNewAccessCode(e.target.value)} />
                    <Input label="Confirm New Access Code" name="confirmCode" value={confirmAccessCode} onChange={e => setConfirmAccessCode(e.target.value)} />
                </div>
                <div className="mt-6 text-right">
                    <Button onClick={handleChangeCode}>Confirm Change</Button>
                </div>
            </Modal>
        </Card>
    );
});

export default AccessCodeCard;