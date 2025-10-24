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
    // New state management from Zustand store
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

    const handleMouseDown = (e: React.MouseEvent, id: number) => {
        e.stopPropagation();
        if (arrowMode.active) {
            if (!arrowMode.from) {
                setArrowMode({ ...arrowMode, from: id });
            } else if (arrowMode.from !== id) {
                const newArrow: DiagramArrow = { id: Date.now(), from: arrowMode.from, to: id, direction: 'forward' };
                setDiagramState({ ...diagramState, arrows: [...arrows, newArrow] });
                setArrowMode({ active: false, from: null });
            }
        } else {
            setSelectedId(id);
            setSelectedArrowId(null);
            setDragging(true);
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        const svg = svgRef.current;
        if (!svg) return;
        let pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const ctm = svg.getScreenCTM();
        if(ctm) {
            pt = pt.matrixTransform(ctm.inverse());
        }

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

    const handleMouseUp = () => {
       if (dragging) {
         setDragging(false);
         // Final state update for history
         const shape = shapes.find(s => s.id === selectedId);
         if (shape) {
            const finalShapes = shapes.map(s => s.id === selectedId ? { ...s } : s);
            setDiagramState({ ...diagramState, shapes: finalShapes });
         }
       }
    };

    const handleDoubleClick = (e: React.MouseEvent, el: DiagramShape) => { e.stopPropagation(); setEditing({ id: el.id, text: el.text }); };
    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => { if (editing) setEditing({ ...editing, text: e.target.value }); };
    const handleTextBlur = () => { if (editing) { updateShape(editing.id, { text: editing.text }); setEditing(null); } };
    
    const getSVGPoint = (e: React.MouseEvent): { x: number, y: number } => {
        const svg = svgRef.current; if (!svg) return { x: 0, y: 0 };
        let pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const ctm = svg.getScreenCTM();
        return ctm ? pt.matrixTransform(ctm.inverse()) : pt;
    };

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
        
        const pt = getSVGPoint({ clientX: contextMenu.x, clientY: contextMenu.y } as React.MouseEvent);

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
            
            <div className="relative w-full h-[600px] bg-canvas rounded-md overflow-hidden" onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp} onClick={() => { setSelectedId(null); setSelectedArrowId(null); }} onContextMenu={(e) => handleContextMenu(e, null)}>
                <svg ref={svgRef} className="w-full h-full" onMouseMove={handleMouseMove}>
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
                        <g key={el.id} onMouseDown={(e) => handleMouseDown(e, el.id)} onDoubleClick={(e) => handleDoubleClick(e, el)} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => handleContextMenu(e, el)} className="cursor-pointer">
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
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                <span>Copy Shape</span>
                            </ContextMenuItem>
                            <ContextMenuItem 
                                onClick={() => { deleteShape(contextMenu.item!.id); closeContextMenu(); }}
                                className="!text-red-500 hover:!bg-red-600 hover:!text-white"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                <span>Delete Shape</span>
                            </ContextMenuItem>
                        </>
                    ) : (
                        <ContextMenuItem onClick={() => { handlePaste(); closeContextMenu(); }} disabled={!copiedShape}>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                            <span>Paste Shape</span>
                        </ContextMenuItem>
                    )}
                </ContextMenu>
            )}
        </Card>
    );
};

export default DiagramView;