import React, { useState } from 'react';
import type { BandStagePlot } from '../../types';
import Modal from '../common/Modal';
import Button from '../common/Button';

interface AiStageplotModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (text: string, currentBand: BandStagePlot) => Promise<void>;
    activeBand: BandStagePlot | undefined;
}

const sampleInput = `DRUMS
1. Kick - Beta91
2. Snare - SM57
3. Hi-Hat - KM184
4. Tom 1 - e604
5. Tom 2 - e604
6. Floor Tom - e604
7. OH L - C414
8. OH R - C414
(All to Drum Subbox)

BASS
9. Bass DI - J48

GUITAR
10. GTR L - SM57
11. GTR R - SM57

KEYS
12. Keys L - JDI
13. Keys R - JDI

VOCALS
14. Lead Vox - SM58
15. BGV 1 - Beta58
16. BGV 2 - Beta58
`;

const AiStageplotModal: React.FC<AiStageplotModalProps> = ({ isOpen, onClose, onGenerate, activeBand }) => {
    const [text, setText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleGenerateClick = async () => {
        if (!activeBand || !text) return;
        setIsLoading(true);
        setError('');
        try {
            await onGenerate(text, activeBand);
            onClose();
        } catch (e: any) {
            setError(e.message || 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    // Reset state when modal opens
    React.useEffect(() => {
        if (isOpen) {
            setText('');
            setIsLoading(false);
            setError('');
        }
    }, [isOpen]);

    return (
        // FIX: Pass title prop to Modal and remove redundant h3 from children.
        <Modal isOpen={isOpen} onClose={onClose} title="✨ Generate Stageplot with AI">
            <p className="text-secondary mb-4 text-sm">Paste your text-based input list below. The AI will parse it to create a full channel list, subboxes, and a basic stage layout.</p>
            
            <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder={sampleInput}
                className="w-full h-64 p-2 border border-component rounded-md bg-inner-component font-mono text-xs"
                disabled={isLoading}
            />

            {error && (
                <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md text-sm">
                    <strong>Error:</strong> {error}
                </div>
            )}

            <div className="mt-6 text-right">
                <Button onClick={handleGenerateClick} disabled={isLoading || !text}>
                    {isLoading ? 'Generating...' : 'Generate Stageplot'}
                </Button>
            </div>
        </Modal>
    );
};

export default AiStageplotModal;
