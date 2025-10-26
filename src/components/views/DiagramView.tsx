import React, { useState, useEffect, useRef } from 'react';
import type { DiagramState, DiagramShape, DiagramArrow, ShapeType } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import useStore from '../../store/useStore';
import ContextMenu, { ContextMenuItem } from '../common/ContextMenu';


const arrowDirections = [
    { value: 'forward', label: '→' },
    { value: 'backward', label: '←' },
    { value: 'both', label: '↔' },
    { value: 'none', label: '–' }
] as const;

// --- Icon Components ---

const MicIcon: React.FC<{ shape: DiagramShape }> = ({ shape }) => (
    <g>
        <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} rx={shape.width / 2} />
        <path d={`M ${shape.x + shape.width * 0.5} ${shape.y + shape.height * 0.2} v ${shape.height * 0.35} a ${shape.width * 0.15} ${shape.width * 0.15} 0 0 0 ${shape.width * 0.3} 0 v -${shape.height * 0.35} a ${shape.width * 0.15} ${shape.width * 0.15} 0 0 0 -${shape.width * 0.3} 0 Z`} 
            fill="rgba(255,255,255,0.7)" 
            transform={`translate(-${shape.width*0.15}, 0)`}
        />
        <rect x={shape.x + shape.width * 0.4} y={shape.y + shape.height * 0.7} width={shape.width * 0.2} height={shape.height * 0.15} fill="rgba(255,255,255,0.7)" />
        <path d={`M ${shape.x + shape.width*0.25} ${shape.y + shape.height*0.9} h ${shape.width*0.5}`} stroke="rgba(255,255,255,0.7)" strokeWidth={shape.width*0.05} strokeLinecap="round" />
    </g>
);

const MixerIcon: React.FC<{ shape: DiagramShape }> = ({ shape }) => (
    <g>
        <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} rx="5" />
        <rect x={shape.x + shape.width * 0.1} y={shape.y + shape.height * 0.1} width={shape.width * 0.8} height={shape.height * 0.3} fill="rgba(0,0,0,0.3)" rx="3" />
        {[0.2, 0.4, 0.6, 0.8].map(pos => (
            <g key={pos}>
                <line x1={shape.x + shape.width * pos} y1={shape.y + shape.height * 0.5} x2={shape.x + shape.width * pos} y2={shape.y + shape.height * 0.8} stroke="white" strokeWidth="3" strokeLinecap="round" />
                <rect x={shape.x + shape.width * pos - 5} y={shape.y + shape.height * 0.8} width="10" height="8" fill="rgba(255,255,255,0.8)" rx="2" />
            </g>
        ))}
    </g>
);

const RackIcon: React.FC<{ shape: DiagramShape }> = ({ shape }) => (
    <g>
        <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} rx="5" />
        {[0.15, 0.35, 0.55, 0.75].map(pos => (
            <rect key={pos} x={shape.x + shape.width * 0.1} y={shape.y + shape.height * pos} width={shape.width * 0.8} height={shape.height * 0.1} fill="rgba(0,0,0,0.3)" rx="2" />
        ))}
    </g>
);

const BroadcastIcon: React.FC<{ shape: DiagramShape }> = ({ shape }) => (
    <g>
        <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} rx={shape.width / 2} />
        {/* Antenna Mast */}
        <rect x={shape.x + shape.width * 0.47} y={shape.y + shape.height * 0.1} width={shape.width * 0.06} height={shape.height * 0.8} fill="rgba(255,255,255,0.7)" />
        {/* Waves */}
        <path d={`M ${shape.x + shape.width*0.55} ${shape.y + shape.height*0.2} A 40 40 0 0 1 ${shape.x + shape.width*0.55} ${shape.y + shape.height*0.8}`} stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={`M ${shape.x + shape.width*0.6} ${shape.y + shape.height*0.3} A 25 25 0 0 1 ${shape.x + shape.width*0.6} ${shape.y + shape.height*0.7}`} stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={`M ${shape.x + shape.width*0.45} ${shape.y + shape.height*0.2} A 40 40 0 0 0 ${shape.x + shape.width*0.45} ${shape.y + shape.height*0.8}`} stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={`M ${shape.x + shape.width*0.4} ${shape.y + shape.height*0.3} A 25 25 0 0 0 ${shape.x + shape.width*0.4} ${shape.y + shape.height*0.7}`} stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
);


const IntercomIcon: React.FC<{ shape: DiagramShape }> = ({ shape }) => (
     <g>
        <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} rx="10" />
        {/* Headband */}
        <path d={`M ${shape.x + shape.width*0.2} ${shape.y + shape.height*0.5} A ${shape.width*0.3} ${shape.height*0.35} 0 0 1 ${shape.x + shape.width*0.8} ${shape.y + shape.height*0.5}`} stroke="white" strokeWidth="6" fill="none" strokeLinecap="round" />
        {/* Earcups */}
        <rect x={shape.x + shape.width*0.15} y={shape.y + shape.height*0.4} width={shape.width*0.15} height={shape.height*0.35} fill="rgba(255,255,255,0.7)" rx="4"/>
        <rect x={shape.x + shape.width*0.7} y={shape.y + shape.height*0.4} width={shape.width*0.15} height={shape.height*0.35} fill="rgba(255,255,255,0.7)" rx="4"/>
        {/* Mic boom */}
        <path d={`M ${shape.x + shape.width*0.25} ${shape.y + shape.height*0.7} Q ${shape.x + shape.width*0.3} ${shape.y + shape.height*0.95} ${shape.x + shape.width*0.5} ${shape.y + shape.height*0.85}`} stroke="white" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* Mic head */}
        <rect x={shape.x + shape.width*0.46} y={shape.y + shape.height*0.8} width={shape.width*0.12} height={shape.width*0.12} fill="white" rx="3" />
     </g>
);

const ShapeRenderer: React.FC<{ shape: DiagramShape; isSelected: boolean }> = ({ shape, isSelected }) => {
    const strokeColor = isSelected ? 'var(--accent)' : '#a0aec0';
    const strokeWidth = isSelected ? 3 : 1;
    switch (shape.type) {
        case 'mic': return <MicIcon shape={shape} />;
        case 'mixer': return <MixerIcon shape={shape} />;
        case 'rack': return <RackIcon shape={shape} />;
        case 'intercom': return <IntercomIcon shape={shape} />;
        case 'broadcast': return <BroadcastIcon shape={shape} />;
        case 'circle': return <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} stroke={strokeColor} strokeWidth={strokeWidth} rx={shape.width / 2} />;
        default: return <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} fill={shape.color} stroke={strokeColor} strokeWidth={strokeWidth} rx="5" />;
    }
};


const DiagramView: React.FC = () => {
    const { 
        diagramHistory, 
        setDiagramState, 
        undoDiagram, 
        redoDiagram, 
        addToast, 
        presence, 
        updateMyPresence 
    } = useStore();
    
    const diagramState = diagramHistory.present;
    const canUndo = diagramHistory.past.length > 0;
    const canRedo = diagramHistory.future.length > 0;
    const { shapes, arrows } = diagramState;

    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [selectedArrowId, setSelectedArrowId] = useState<number | null>(null);
    const [dragging, setDragging] = useState(false);
    const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);
    const [arrowMode, setArrowMode] = useState({ active: false, from: null as number | null });
    const [copiedShape, setCopiedShape] = useState<Omit<DiagramShape, 'id' | 'x' | 'y'> | null>(null);
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: DiagramShape | null } | null>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const longPressTimeout = useRef<NodeJS.Timeout | null>(null);
    const lastTap = useRef(0);

    const colorPalette = ['#5E6973', '#e53e3e', '#38a169', '#3182ce', '#d69e2e', '#805ad5', '#dd6b20'];
    const [currentColor, setCurrentColor] = useState(colorPalette[0]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName.toLowerCase() === 'input' || target.tagName.toLowerCase() === 'textarea') return;
            
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                undoDiagram();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                redoDiagram();
            } else if ((e.key === 'Delete' || e.key === 'Backspace')) {
                e.preventDefault();
                if (selectedId) {
                    deleteShape(selectedId);
                } else if (selectedArrowId) {
                    deleteArrow(selectedArrowId);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedId, selectedArrowId, undoDiagram, redoDiagram]);

    const addShape = (type: ShapeType) => {
        const defaultProps = {
            id: Date.now(),
            text: type.charAt(0).toUpperCase() + type.slice(1),
            color: currentColor,
            x: 50, y: 50,
        };
        let newShape: DiagramShape;
        switch(type) {
            case 'rect':
            case 'power':
            case 'mixer':
            case 'rack':
                newShape = { ...defaultProps, type, width: 120, height: 60 };
                break;
            case 'circle':
            case 'mic':
            case 'broadcast':
            case 'intercom':
                newShape = { ...defaultProps, type, width: 80, height: 80 };
                break;
            default:
                return;
        }
        setDiagramState({ ...diagramState, shapes: [...shapes, newShape] });
    };

    const updateShape = (id: number, newProps: Partial<DiagramShape>) => {
        const newShapes = shapes.map(s => s.id === id ? { ...s, ...newProps } : s);
        setDiagramState({ ...diagramState, shapes: newShapes });
    };

    const deleteShape = (idToDelete: number) => {
        const newState = {
            shapes: shapes.filter(s => s.id !== idToDelete),
            arrows: arrows.filter(a => a.from !== idToDelete && a.to !== idToDelete)
        };
        setDiagramState(newState);
        if (selectedId === idToDelete) setSelectedId(null);
    };

    const updateArrow = (id: number, newProps: Partial<DiagramArrow>) => {
        const newArrows = arrows.map(a => a.id === id ? { ...a, ...newProps } : a);
        setDiagramState({ ...diagramState, arrows: newArrows });
    };

    const deleteArrow = (idToDelete: number) => {
        setDiagramState({ ...diagramState, arrows: arrows.filter(a => a.id !== idToDelete) });
        if (selectedArrowId === idToDelete) setSelectedArrowId(null);
    };

    const handleColorSelect = (newColor: string) => {
        setCurrentColor(newColor);
        if (selectedId) {
            updateShape(selectedId, { color: newColor });
        }
    };

    const getPointerCoords = (e: React.MouseEvent | React.TouchEvent) => {
        if ('touches' in e) {
            return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
        }
        return { clientX: e.clientX, clientY: e.clientY };
    }

    const getSVGPoint = (coords: { clientX: number, clientY: number }): { x: number, y: number } => {
        const svg = svgRef.current; if (!svg) return { x: 0, y: 0 };
        let pt = svg.createSVGPoint(); pt.x = coords.clientX; pt.y = coords.clientY;
        const ctm = svg.getScreenCTM();
        return ctm ? pt.matrixTransform(ctm.inverse()) : pt;
    };

    const handlePointerDown = (e: React.MouseEvent | React.TouchEvent, id: number) => {
        e.stopPropagation();
        const coords = getPointerCoords(e);

        if (arrowMode.active) {
            if (!arrowMode.from) {
                setArrowMode({ ...arrowMode, from: id });
            } else if (arrowMode.from !== id) {
                const newArrow: DiagramArrow = { id: Date.now(), from: arrowMode.from, to: id, direction: 'forward' };
                setDiagramState({ ...diagramState, arrows: [...arrows, newArrow] });
                setArrowMode({ active: false, from: null });
            }
            return;
        }

        setSelectedId(id);
        setSelectedArrowId(null);
        setDragging(true);

        // Double tap/click logic
        const now = Date.now();
        const DOUBLE_TAP_DELAY = 300;
        if (now - lastTap.current < DOUBLE_TAP_DELAY) {
            const el = shapes.find(s => s.id === id);
            if (el) setEditing({ id: el.id, text: el.text });
        } else {
            lastTap.current = now;
        }

        // Long press for context menu on touch
        if ('touches' in e) {
            longPressTimeout.current = setTimeout(() => {
                const item = shapes.find(s => s.id === id);
                setContextMenu({ x: coords.clientX, y: coords.clientY, item: item || null });
                setDragging(false); // Prevent drag after long press
            }, 500);
        }
    };

    const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (longPressTimeout.current) clearTimeout(longPressTimeout.current);
        const coords = getPointerCoords(e);
        const pt = getSVGPoint(coords);

        updateMyPresence({ cursor: { x: pt.x, y: pt.y } });

        if (!dragging || !selectedId) return;
        e.preventDefault();
        
        useStore.setState(state => {
            const { shapes } = state.diagramHistory.present;
            const shape = shapes.find(s => s.id === selectedId);
            if (!shape || !shape.width || !shape.height) return state;

            const newShapes = shapes.map(s => 
                s.id === selectedId 
                ? { ...s, x: pt.x - shape.width / 2, y: pt.y - shape.height / 2 } 
                : s
            );
            return {
                diagramHistory: {
                    ...state.diagramHistory,
                    present: {
                        ...state.diagramHistory.present,
                        shapes: newShapes,
                    }
                }
            };
        });
    };

    const handlePointerUp = () => {
       if (longPressTimeout.current) clearTimeout(longPressTimeout.current);
       if (dragging) {
         setDragging(false);
         const shape = shapes.find(s => s.id === selectedId);
         if (shape) {
            const finalShapes = shapes.map(s => s.id === selectedId ? { ...s } : s);
            setDiagramState({ ...diagramState, shapes: finalShapes });
         }
       }
    };

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => { if (editing) setEditing({ ...editing, text: e.target.value }); };
    const handleTextBlur = () => { if (editing) { updateShape(editing.id, { text: editing.text }); setEditing(null); } };
    
    const handleContextMenu = (e: React.MouseEvent, item: DiagramShape | null = null) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({ x: e.clientX, y: e.clientY, item: item });
    };

    const closeContextMenu = () => setContextMenu(null);

    const handleCopy = (item: DiagramShape) => {
        const { id, x, y, ...shapeToCopy } = item;
        setCopiedShape(shapeToCopy);
        addToast('Shape copied!', 'success');
    };

    const handlePaste = () => {
        if (!copiedShape) {
            addToast('Nothing to paste. Copy a shape first.', 'warning');
            return;
        }
        
        if (!contextMenu) return;
        
        const pt = getSVGPoint({ clientX: contextMenu.x, clientY: contextMenu.y });

        const newShape: DiagramShape = {
            ...copiedShape,
            id: Date.now(),
            x: pt.x - copiedShape.width / 2 + 20, // Offset so it's not directly under cursor
            y: pt.y - copiedShape.height / 2 + 20,
        };

        setDiagramState({ ...diagramState, shapes: [...shapes, newShape] });
        addToast('Shape pasted!', 'success');
    };

    const getShapeCenter = (shape?: DiagramShape) => {
        if (!shape || !shape.width || !shape.height) return { x: 0, y: 0 };
        return { x: shape.x + shape.width / 2, y: shape.y + shape.height / 2 };
    };
    
    const getEdgePoint = (shape: DiagramShape, angle: number) => {
        const center = getShapeCenter(shape);
        const w = shape.width || 0;
        const h = shape.height || 0;

        if (['circle', 'mic', 'broadcast'].includes(shape.type)) {
             const r = w / 2;
             return {
                x: center.x + r * Math.cos(angle),
                y: center.y + r * Math.sin(angle)
            };
        }
        
        const hw = w / 2;
        const hh = h / 2;
        const tanAngle = Math.tan(angle);
        
        let x, y;
        if (Math.abs(tanAngle) * hw <= hh) {
            x = (Math.cos(angle) > 0 ? 1 : -1) * hw;
            y = x * tanAngle;
        } else {
            y = (Math.sin(angle) > 0 ? 1 : -1) * hh;
            x = y / tanAngle;
        }
        return { x: center.x + x, y: center.y + y };
    };
    
    const selectedArrow = arrows.find(a => a.id === selectedArrowId);

    const handleSaveAsPng = async () => {
        const svgElement = svgRef.current;
        if (!svgElement) {
            addToast('Diagram element not found.', 'error');
            return;
        }
    
        addToast('Capturing diagram as PNG...', 'info');
    
        try {
            const svgString = new XMLSerializer().serializeToString(svgElement);
            const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            const img = new Image();
    
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = svgElement.viewBox.baseVal.width;
                canvas.height = svgElement.viewBox.baseVal.height;
                const ctx = canvas.getContext('2d');
                
                if (!ctx) {
                    addToast('Could not create canvas context.', 'error');
                    URL.revokeObjectURL(url);
                    return;
                }
    
                ctx.fillStyle = '#1a1f24'; // bg-canvas color
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                ctx.drawImage(img, 0, 0);
                URL.revokeObjectURL(url);
    
                const image = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                link.href = image;
                link.download = 'interconnection_diagram.png';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                addToast('Diagram saved as PNG!', 'success');
            };
    
            img.onerror = () => {
                URL.revokeObjectURL(url);
                addToast('Failed to load SVG for conversion.', 'error');
            };
    
            img.src = url;
    
        } catch (err) {
            console.error("Error generating diagram PNG:", err);
            addToast('An unexpected error occurred while saving the PNG.', 'error');
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
                <h2 className="text-2xl font-bold neon-accent">Interconnection Diagram</h2>
                <div className="flex gap-2 flex-wrap">
                    <Button onClick={() => addShape('rect')}>Square</Button>
                    <Button onClick={() => addShape('circle')}>Circle</Button>
                    <Button onClick={() => addShape('mic')}>Mic</Button>
                    <Button onClick={() => addShape('mixer')}>Mixer</Button>
                    <Button onClick={() => addShape('rack')}>Rack</Button>
                    <Button onClick={() => addShape('broadcast')}>Broadcast</Button>
                    <Button onClick={() => addShape('intercom')}>Intercom</Button>
                    <Button onClick={() => setArrowMode({ active: !arrowMode.active, from: null })} className={arrowMode.active ? '!bg-yellow-500 text-black' : ''}>
                        {arrowMode.active ? (arrowMode.from ? 'Select End' : 'Select Start') : 'Add Arrow'}
                    </Button>
                    <Button onClick={handleSaveAsPng} className="!bg-green-600 hover:!bg-green-700">Capture PNG</Button>
                </div>
            </div>
            {/* Toolbar */}
            <div className="mb-4 p-2 bg-inner-component rounded-md flex items-center gap-4 flex-wrap">
                <Button onClick={undoDiagram} disabled={!canUndo} className="text-sm">Undo</Button>
                <Button onClick={redoDiagram} disabled={!canRedo} className="text-sm">Redo</Button>

                <span className="text-sm font-medium text-secondary ml-4">Color:</span>
                <div className="flex gap-2">
                    {colorPalette.map(c => (
                        <button key={c} onClick={() => handleColorSelect(c)} className={`w-6 h-6 rounded-full transition-transform duration-150 ${currentColor === c ? 'ring-2 ring-offset-2 ring-offset-[var(--bg-inner-component)] ring-accent' : ''}`} style={{ backgroundColor: c }}></button>
                    ))}
                </div>
                {selectedArrowId && (
                    <div className="ml-auto flex items-center gap-4">
                        <span className="text-sm font-medium text-secondary">Direction:</span>
                        <div className="flex gap-1 bg-gray-700 p-1 rounded-md">
                            {arrowDirections.map(({ value, label }) => {
                                const isSelected = selectedArrow?.direction === value;
                                return (
                                    <button
                                        key={value}
                                        onClick={() => updateArrow(selectedArrowId, { direction: value })}
                                        className={`px-3 py-1 text-sm rounded-md transition-colors ${isSelected ? 'bg-accent text-white' : 'text-gray-300 hover:bg-gray-600'}`}
                                        title={`Direction: ${value}`}
                                    >
                                        {label}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>
            
            <div className="relative w-full h-[600px] bg-canvas rounded-md overflow-auto" 
                onMouseUp={handlePointerUp} 
                onMouseLeave={handlePointerUp} 
                onTouchEnd={handlePointerUp}
                onClick={() => { setSelectedId(null); setSelectedArrowId(null); }} 
                onContextMenu={(e) => handleContextMenu(e, null)}
            >
                <svg ref={svgRef} className="w-full h-full" style={{ touchAction: 'none' }} onMouseMove={handlePointerMove} onTouchMove={handlePointerMove}>
                    <defs>
                        <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0, 10 3.5, 0 7" fill="var(--accent)" /></marker>
                        <marker id="arrowhead-start" markerWidth="10" markerHeight="7" refX="1" refY="3.5" orient="auto"><polygon points="10 0, 0 3.5, 10 7" fill="var(--accent)" /></marker>
                    </defs>
                     {arrows.map(arrow => {
                        const fromShape = shapes.find(s => s.id === arrow.from);
                        const toShape = shapes.find(s => s.id === arrow.to);
                        if (!fromShape || !toShape) return null;

                        const fromCenter = getShapeCenter(fromShape);
                        const toCenter = getShapeCenter(toShape);

                        const angle = Math.atan2(toCenter.y - fromCenter.y, toCenter.x - fromCenter.x);

                        const start = getEdgePoint(fromShape, angle);
                        const end = getEdgePoint(toShape, angle + Math.PI);

                        return (
                            <line 
                                key={arrow.id} x1={start.x} y1={start.y} x2={end.x} y2={end.y} 
                                stroke={selectedArrowId === arrow.id ? 'var(--accent)' : '#a0aec0'}
                                strokeWidth={selectedArrowId === arrow.id ? 3 : 2}
                                markerStart={(arrow.direction === 'backward' || arrow.direction === 'both') ? "url(#arrowhead-start)" : ""}
                                markerEnd={(arrow.direction === 'forward' || arrow.direction === 'both') ? "url(#arrowhead)" : ""}
                                onClick={(e) => { e.stopPropagation(); setSelectedId(null); setSelectedArrowId(arrow.id); }}
                                className="cursor-pointer"
                            />
                        );
                    })}
                    {shapes.map(el => (
                        <g key={el.id} 
                            onMouseDown={(e) => handlePointerDown(e, el.id)} 
                            onTouchStart={(e) => handlePointerDown(e, el.id)} 
                            onClick={(e) => e.stopPropagation()} 
                            onContextMenu={(e) => handleContextMenu(e, el)} 
                            className="cursor-pointer"
                        >
                            <ShapeRenderer shape={el} isSelected={selectedId === el.id} />
                            <text x={getShapeCenter(el).x} y={getShapeCenter(el).y} dy=".3em" textAnchor="middle" fill="white" className="pointer-events-none select-none" fontWeight="bold">{el.text}</text>
                        </g>
                    ))}
                    {presence.map(p => p.cursor && (
                        <g key={p.id} transform={`translate(${p.cursor.x}, ${p.cursor.y})`} className="pointer-events-none">
                            <path d="M0 0L11 11L7 12L10 15L9 16L6 13L5 17L0 0Z" fill="#000" transform="rotate(10)" />
                            <text x="15" y="20" fill="#000" fontSize="12">{p.name}</text>
                        </g>
                    ))}
                </svg>
                 {editing && (
                    <textarea 
                        value={editing.text} onChange={handleTextChange} onBlur={handleTextBlur}
                        onKeyDown={e => e.key === 'Enter' && (e.target as HTMLTextAreaElement).blur()} autoFocus
                        className="absolute p-1 text-center bg-white text-black rounded-md z-10" 
                        style={{
                            left: getShapeCenter(shapes.find(s => s.id === editing.id)).x - 60,
                            top: getShapeCenter(shapes.find(s => s.id === editing.id)).y - 20,
                            width: 120, height: 40
                        }}
                    />
                )}
            </div>
            {contextMenu && (
                <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={closeContextMenu}>
                    {contextMenu.item ? (
                        <>
                            <ContextMenuItem onClick={() => { handleCopy(contextMenu.item!); closeContextMenu(); }}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                                </svg>
                                <span>Copy Shape</span>
                            </ContextMenuItem>
                            <ContextMenuItem 
                                onClick={() => { deleteShape(contextMenu.item!.id); closeContextMenu(); }}
                                className="!text-red-500 hover:!bg-red-600 hover:!text-white"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                                  <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                </svg>
                                <span>Delete Shape</span>
                            </ContextMenuItem>
                        </>
                    ) : (
                        <ContextMenuItem onClick={() => { handlePaste(); closeContextMenu(); }} disabled={!copiedShape}>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>Paste Shape</span>
                        </ContextMenuItem>
                    )}
                </ContextMenu>
            )}
        </Card>
    );
};

export default DiagramView;