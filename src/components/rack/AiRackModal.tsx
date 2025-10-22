import React, { useState, useEffect } from 'react';
import type { Rack as RackType } from '../../types';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { useAppContext } from '../../contexts/AppContext';

interface AiRackModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (prompt: string) => Promise<void>;
    rack: RackType;
}

const samplePrompts = [
    "3 systems of PSM1000",
    "4 channels of Shure Axient wireless and a power conditioner",
    "A drawer, a network switch, and a small patch panel"
];

const AiRackModal: React.FC<AiRackModalProps> = ({ isOpen, onClose, onGenerate, rack }) => {
    const { addToast } = useAppContext();
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setPrompt('');
            setIsLoading(false);
            setError('');
        }
    }, [isOpen]);

    const handleGenerateClick = async () => {
        if (!prompt) return;
        setIsLoading(true);
        setError('');
        try {
            await onGenerate(prompt);
            addToast('AI generated equipment successfully!', 'success');
            onClose();
        } catch (e: any) {
            const errorMessage = e.message || 'An unknown error occurred during generation.';
            setError(errorMessage);
            addToast(errorMessage, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`✨ Generate Equipment for "${rack.name}" with AI`}>
            <p className="text-secondary mb-4 text-sm">
                Describe the equipment you want to add. The AI will try to place it intelligently in the rack.
            </p>
            
            <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="e.g., 4 channels of wireless microphones and a 2U drawer"
                className="w-full h-24 p-2 border border-component rounded-md bg-inner-component font-sans"
                disabled={isLoading}
            />
            <div className="text-xs text-secondary mt-2 mb-4">
                Examples:
                <ul className="list-disc list-inside">
                    {samplePrompts.map(p => <li key={p}>{p}</li>)}
                </ul>
            </div>

            {error && (
                <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md text-sm">
                    <strong>Error:</strong> {error}
                </div>
            )}

            <div className="mt-6 flex justify-end items-center gap-4">
                <Button onClick={onClose} className="!bg-gray-500 hover:!bg-gray-600" disabled={isLoading}>
                  Cancel
                </Button>
                <Button onClick={handleGenerateClick} disabled={isLoading || !prompt}>
                    {isLoading ? 'Generating...' : 'Generate Equipment'}
                </Button>
            </div>
        </Modal>
    );
};

export default AiRackModal;