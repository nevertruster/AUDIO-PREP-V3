import React from 'react';
import type { StagePlotElementType } from '../../types';
import Button from '../common/Button';

interface ToolbarProps {
    onAddElement: (type: StagePlotElementType) => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
}

const Toolbar: React.FC<ToolbarProps> = ({ onAddElement, onUndo, onRedo, canUndo, canRedo }) => (
    <div className="flex flex-wrap gap-2 p-2 rounded-md bg-inner-component mb-4">
        <Button onClick={onUndo} disabled={!canUndo} className="text-xs">Undo</Button>
        <Button onClick={onRedo} disabled={!canRedo} className="text-xs">Redo</Button>
        <Button onClick={() => onAddElement('rect')} className="text-xs ml-4">Add Square</Button>
        <Button onClick={() => onAddElement('circle')} className="text-xs">Add Circle</Button>
    </div>
);

export default Toolbar;