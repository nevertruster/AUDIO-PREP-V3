import React from 'react';
import type { StagePlotElement } from '../../types';

// --- NEW IMPROVED SVG Shape Components ---
const Wedge: React.FC<{ el: StagePlotElement }> = ({ el }) => (
    <g>
        <defs>
            <pattern id={`grille-${el.id}`} patternUnits="userSpaceOnUse" width="6" height="6">
                <circle cx="3" cy="3" r="1" fill="rgba(0,0,0,0.4)" />
            </pattern>
        </defs>
        {/* Main Body */}
        <polygon points={`${el.width * 0.1},${el.height} ${el.width * 0.9},${el.height} ${el.width},${el.height * 0.1} 0,${el.height * 0.1}`} fill={el.color} />
        {/* Grille */}
        <polygon points={`${el.width * 0.15},${el.height * 0.9} ${el.width * 0.85},${el.height * 0.9} ${el.width * 0.95},${el.height * 0.2} ${el.width * 0.05},${el.height * 0.2}`} fill={`url(#grille-${el.id})`} />
        {/* Grille Highlight */}
        <polygon points={`${el.width * 0.15},${el.height * 0.9} ${el.width * 0.85},${el.height * 0.9} ${el.width * 0.95},${el.height * 0.2} ${el.width * 0.05},${el.height * 0.2}`} fill="rgba(255,255,255,0.05)" />
    </g>
);

const Amp: React.FC<{ el: StagePlotElement }> = ({ el }) => (
    <g>
        <defs>
            <pattern id={`amp-grille-${el.id}`} patternUnits="userSpaceOnUse" width="8" height="8">
                 <path d="M0 0L8 8ZM8 0L0 8Z" stroke="rgba(0,0,0,0.3)" strokeWidth="1"/>
            </pattern>
        </defs>
        {/* Body */}
        <rect width={el.width} height={el.height} fill={el.color} rx="5" />
        {/* Grille */}
        <rect x={el.width * 0.05} y={el.height * 0.25} width={el.width * 0.9} height={el.height * 0.7} fill={`url(#amp-grille-${el.id})`} />
        {/* Control Panel */}
        <rect x={el.width * 0.05} y={el.height * 0.05} width={el.width * 0.9} height={el.height * 0.15} fill="rgba(0,0,0,0.2)" rx="2" />
        {/* Knobs */}
        <circle cx={el.width * 0.3} cy={el.height * 0.125} r={el.width * 0.04} fill="rgba(255,255,255,0.3)" />
        <circle cx={el.width * 0.5} cy={el.height * 0.125} r={el.width * 0.04} fill="rgba(255,255,255,0.3)" />
        <circle cx={el.width * 0.7} cy={el.height * 0.125} r={el.width * 0.04} fill="rgba(255,255,255,0.3)" />
    </g>
);

const Keyboard: React.FC<{ el: StagePlotElement }> = ({ el }) => (
    <g>
        {/* Body */}
        <rect width={el.width} height={el.height} fill={el.color} rx="5" />
        {/* White keys */}
        <rect x={el.width * 0.05} y={el.height * 0.1} width={el.width * 0.9} height={el.height * 0.8} fill="rgba(255,255,255,0.8)" rx="3" />
        {/* Black keys pattern */}
        {[0.18, 0.30, 0.55, 0.67, 0.79].map(pos =>
           <rect key={pos} x={el.width * pos} y={el.height * 0.1} width={el.width * 0.09} height={el.height * 0.45} fill="#374151" rx="1"/>
        )}
        {/* Outline */}
         <rect width={el.width} height={el.height} fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1" rx="5" />
    </g>
);

const Drums: React.FC<{ el: StagePlotElement }> = ({ el }) => {
    const w = el.width, h = el.height;
    return (
        <g>
            {/* Rug */}
            <rect width={w} height={h} fill={el.color} opacity="0.6" rx={h * 0.1} />
            {/* Drums */}
            <circle cx={w/2} cy={h * 0.75} r={h*0.2} fill="rgba(255,255,255,0.4)" stroke="rgba(0,0,0,0.2)" strokeWidth="1" /> {/* Kick */}
            <circle cx={w*0.3} cy={h*0.55} r={h*0.12} fill="rgba(255,255,255,0.5)" stroke="rgba(0,0,0,0.2)" strokeWidth="1" /> {/* Snare */}
            <circle cx={w*0.7} cy={h*0.5} r={h*0.18} fill="rgba(255,255,255,0.4)" stroke="rgba(0,0,0,0.2)" strokeWidth="1" /> {/* Floor Tom */}
            <circle cx={w*0.5} cy={h*0.35} r={h*0.1} fill="rgba(255,255,255,0.4)" stroke="rgba(0,0,0,0.2)" strokeWidth="1" /> {/* Rack Tom */}
            {/* Cymbals */}
            <circle cx={w*0.15} cy={h*0.25} r={h*0.15} fill="none" stroke="rgba(220, 180, 0, 0.7)" strokeWidth="3" /> {/* Hi-Hat */}
            <circle cx={w*0.85} cy={h*0.2} r={h*0.18} fill="none" stroke="rgba(220, 180, 0, 0.7)" strokeWidth="3" /> {/* Ride/Crash */}
        </g>
    );
};


interface StageElementRendererProps {
    element: StagePlotElement;
    isSelected: boolean;
    onMouseDown: (e: React.MouseEvent, id: number) => void;
    onDoubleClick: (e: React.MouseEvent, el: StagePlotElement) => void;
    onResizeMouseDown: (e: React.MouseEvent, el: StagePlotElement) => void;
    getContrastingTextColor: (hex: string) => string;
}

const StageElementRenderer: React.FC<StageElementRendererProps> = ({ element: el, isSelected, onMouseDown, onDoubleClick, onResizeMouseDown, getContrastingTextColor }) => {

    const renderShape = () => {
        switch(el.type) {
            case 'wedge': return <Wedge el={el} />;
            case 'amp': return <Amp el={el} />;
            case 'keyboard': return <Keyboard el={el} />;
            case 'drums': return <Drums el={el} />;
            case 'circle': return <circle cx={el.width/2} cy={el.height/2} r={el.width/2} fill={el.color} />;
            case 'subbox8':
            case 'subbox16':
            case 'rect':
            default: return <rect width={el.width} height={el.height} fill={el.color} rx="5" />;
        }
    }
    
    const isSubbox = el.type === 'subbox8' || el.type === 'subbox16';
    const fontSize = isSubbox ? 28 : (el.type === 'drums' ? 50 : 40);

    return (
        <g 
            transform={`translate(${el.x}, ${el.y})`} 
            onMouseDown={(e) => onMouseDown(e, el.id)} 
            onDoubleClick={e => onDoubleClick(e, el)} 
            onClick={e => e.stopPropagation()} 
            className="cursor-pointer"
        >
            {renderShape()}
            <text 
                x={el.width/2} 
                y={el.height/2} 
                dy=".3em" 
                textAnchor="middle" 
                fill={getContrastingTextColor(el.color)} 
                className="pointer-events-none select-none" 
                fontSize={fontSize} 
                fontWeight="bold"
            >
                {el.label}
            </text>
            {isSelected && (
                <>
                    <rect 
                        width={el.width} 
                        height={el.height} 
                        fill="none" 
                        stroke="var(--accent)" 
                        strokeWidth="3" 
                        strokeDasharray="5 5" 
                        rx="5" 
                        className="pointer-events-none"
                    />
                    <rect 
                        x={el.width - 8} y={el.height - 8} width="16" height="16" 
                        fill="var(--accent)" stroke="white" strokeWidth="2" rx="2"
                        className="cursor-se-resize"
                        onMouseDown={(e) => onResizeMouseDown(e, el)}
                    />
                </>
            )}
        </g>
    );
};

export default StageElementRenderer;
