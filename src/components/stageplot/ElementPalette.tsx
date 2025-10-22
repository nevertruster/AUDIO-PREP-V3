
import React from 'react';
import type { StagePlotElement } from '../../types';

interface PaletteItemProps {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
}

const PaletteItem: React.FC<PaletteItemProps> = ({ icon, label, onClick }) => (
    <button
        onClick={onClick}
        className="w-full flex flex-col items-center p-2 rounded-md text-secondary hover:bg-accent hover:text-white transition-colors duration-200"
        title={`Add ${label}`}
    >
        <div className="w-10 h-10 mb-1">{icon}</div>
        <span className="text-xs font-semibold">{label}</span>
    </button>
);

// --- NEW IMPROVED ICONS ---
const RiserIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M21.71,9.29l-9-9C12.53,0.11,12.28,0,12,0s-0.53,0.11-0.71,0.29l-9,9c-0.39,0.39-0.39,1.02,0,1.41l9,9 C11.47,19.89,11.72,20,12,20s0.53-0.11,0.71-0.29l9-9C22.1,10.32,22.1,9.68,21.71,9.29z M12,17.59L5.41,11L12,4.41L18.59,11 L12,17.59z"/>
    </svg>
);
const WedgeIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M21.5,15.5 L12,9.5 L2.5,15.5 L12,20.5 L21.5,15.5 Z M12,4.5 L21.9,10.3 V12 L12,6.7 L2.1,12 V10.3 L12,4.5 Z"/>
    </svg>
);
const AmpIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M20,3H4C2.9,3,2,3.9,2,5v14c0,1.1,0.9,2,2,2h16c1.1,0,2-0.9,2-2V5C22,3.9,21.1,3,20,3z M6,19V5h12v14H6z"/>
        <path d="M12,6c-3.31,0-6,2.69-6,6s2.69,6,6,6s6-2.69,6-6S15.31,6,12,6z M12,16c-2.21,0-4-1.79-4-4s1.79-4,4-4s4,1.79,4,4 S14.21,16,12,16z"/>
        <circle cx="16.5" cy="7.5" r="1.5"/>
    </svg>
);
const KeyboardIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M20,4H4C2.9,4,2,4.9,2,6v12c0,1.1,0.9,2,2,2h16c1.1,0,2-0.9,2-2V6C22,4.9,21.1,4,20,4z M5,18V8h14v10H5z"/>
        <path d="M7.5,8H9v5H7.5V8z M10.5,8H12v5h-1.5V8z M13.5,8H15v5h-1.5V8z M16.5,8H18v5h-1.5V8z"/>
    </svg>
);
const DrumsIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M12,2C6.48,2,2,6.48,2,12s4.48,10,10,10s10-4.48,10-10S17.52,2,12,2z M12,20c-4.41,0-8-3.59-8-8s3.59-8,8-8 s8,3.59,8,8S16.41,20,12,20z"/>
        <circle cx="12" cy="7" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/>
    </svg>
);
const SquareIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M3,3v18h18V3H3z M19,19H5V5h14V19z"/>
    </svg>
);
const CircleIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M12,2C6.48,2,2,6.48,2,12s4.48,10,10,10s10-4.48,10-10S17.52,2,12,2z M12,20c-4.42,0-8-3.58-8-8s3.58-8,8-8 s8,3.58,8,8S16.42,20,12,20z"/>
    </svg>
);


interface ElementPaletteProps {
    onAddElement: (preset: Partial<StagePlotElement>) => void;
}

const PIXELS_PER_METER = 100;

const paletteItems = [
    { label: 'Riser', icon: <RiserIcon />, preset: { type: 'rect', label: 'RISER', width: 2 * PIXELS_PER_METER, height: 2 * PIXELS_PER_METER, color: '#4A5568' } },
    { label: 'Wedge', icon: <WedgeIcon />, preset: { type: 'wedge', label: 'Wedge', width: 0.8 * PIXELS_PER_METER, height: 0.6 * PIXELS_PER_METER, color: '#2D3748' } },
    { label: 'Amp', icon: <AmpIcon />, preset: { type: 'amp', label: 'Amp', width: 0.7 * PIXELS_PER_METER, height: 0.7 * PIXELS_PER_METER, color: '#2D3748' } },
    { label: 'Keyboard', icon: <KeyboardIcon />, preset: { type: 'keyboard', label: 'Keys', width: 1.5 * PIXELS_PER_METER, height: 0.6 * PIXELS_PER_METER, color: '#2D3748' } },
    { label: 'Drums', icon: <DrumsIcon />, preset: { type: 'drums', label: 'Drums', width: 2 * PIXELS_PER_METER, height: 1.5 * PIXELS_PER_METER, color: '#4A5568' } },
    { type: 'divider' },
    { label: 'Square', icon: <SquareIcon />, preset: { type: 'rect', label: 'Square', width: PIXELS_PER_METER, height: PIXELS_PER_METER, color: '#6b7280' } },
    { label: 'Circle', icon: <CircleIcon />, preset: { type: 'circle', label: 'Circle', width: PIXELS_PER_METER, height: PIXELS_PER_METER, color: '#6b7280' } },
// FIX: Add 'as const' to ensure TypeScript infers the narrowest possible types for the preset objects, making their 'type' property compatible with StagePlotElementType.
] as const;

const ElementPalette: React.FC<ElementPaletteProps> = ({ onAddElement }) => {
    return (
        <div className="w-24 bg-inner-component p-2 rounded-lg flex flex-col items-center space-y-2">
            {paletteItems.map((item, index) => 
                // FIX: Use a type guard ('in' operator) to correctly differentiate the divider object.
                // This allows TypeScript to correctly narrow the type of 'item' in each branch of the ternary expression, resolving property access errors.
                !('label' in item) ? 
                <div key={index} className="w-full h-px bg-border-medium my-2"></div> : 
                <PaletteItem key={item.label} icon={item.icon} label={item.label} onClick={() => onAddElement(item.preset)} />
            )}
        </div>
    );
};

export default ElementPalette;
