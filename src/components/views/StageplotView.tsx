
import React, { useState, useRef, useEffect } from 'react';
import type { BandStagePlot, StagePlotElement, StagePlotElementType, StagePlotPatchConfig, StagePlotChannel, StagePlotSubboxDefinition } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import { useAppContext } from '../../contexts/AppContext';
import EmptyState from '../common/EmptyState';
import { GoogleGenAI, Type } from '@google/genai';
import ElementPalette from '../stageplot/ElementPalette';
import StageElementRenderer from '../stageplot/StageElementRenderer';
import ReferenceViewer from '../stageplot/ReferenceViewer';

// --- CONSTANTS ---
const STAGE_WIDTH_M = 10;
const STAGE_DEPTH_M = 18;
const PIXELS_PER_METER = 100;
const VIEWBOX_WIDTH = STAGE_WIDTH_M * PIXELS_PER_METER;
const VIEWBOX_HEIGHT = STAGE_DEPTH_M * PIXELS_PER_METER;

const getContrastingTextColor = (hex: string): string => {
    if (hex.startsWith('#')) hex = hex.slice(1);
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq >= 128 ? '#111827' : '#FFFFFF';
};

// --- AddSubboxModal Component ---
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

const SparkleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v2.155l1.446-.834a1 1 0 011.108 1.664l-1.446.834V10a1 1 0 11-2 0V7.82l-1.446-.834a1 1 0 01-1.108-1.664L9 5.155V4a1 1 0 011-1zm-4.133 9.397a1 1 0 011.108-1.664l1.446.834V10a1 1 0 112 0v2.155l1.446-.834a1 1 0 111.108 1.664l-1.446.834V16a1 1 0 11-2 0v-2.18l-1.446.834a1 1 0 01-1.108-1.664L8.867 12.3S7.42 13.134 5.867 12.3zM16 5a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM1 5a1 1 0 011-1h2a1 1 0 110 2H2a1 1 0 01-1-1zM16 15a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM1 15a1 1 0 011-1h2a1 1 0 110 2H2a1 1 0 01-1-1z" clipRule="evenodd" />
    </svg>
);

const BandIconSVG = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
);


// --- MAIN VIEW COMPONENT ---

const StageplotView: React.FC = () => {
    const { stageplotHistory, addToast } = useAppContext();
    const { state: stageplotState, setState: setStageplotState, undo, redo, canUndo, canRedo } = stageplotHistory;
    
    const [activeBandId, setActiveBandId] = useState<number | null>(stageplotState[0]?.id || null);
    
    const [selectedElementId, setSelectedElementId] = useState<number | null>(null);
    const [dragging, setDragging] = useState<{ id: number; offsetX: number; offsetY: number } | null>(null);
    const [resizing, setResizing] = useState<{ id: number; startX: number; startY: number; startWidth: number; startHeight: number; } | null>(null);
    const [editingElement, setEditingElement] = useState<{ id: number; text: string } | null>(null);
    const [editingBandName, setEditingBandName] = useState<{ id: number; name: string } | null>(null);
    const [isSubboxModalOpen, setSubboxModalOpen] = useState(false);
    const [isReferenceVisible, setIsReferenceVisible] = useState(true);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);
    
    const activeBand = stageplotState.find(band => band.id === activeBandId);

    useEffect(() => {
        if (!activeBand && stageplotState.length > 0) {
            setActiveBandId(stageplotState[0].id);
        }
        if (stageplotState.length === 0) {
            setActiveBandId(null);
        }
    }, [stageplotState, activeBand]);

    const updateBand = (bandId: number, updatedProps: Partial<BandStagePlot> | ((band: BandStagePlot) => BandStagePlot), fromHistory: boolean = false) => {
        const newState = stageplotState.map(band => {
            if (band.id === bandId) {
                return typeof updatedProps === 'function' ? updatedProps(band) : { ...band, ...updatedProps };
            }
            return band;
        });
        setStageplotState(newState, fromHistory);
    };
    
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName.toLowerCase() === 'input' || target.tagName.toLowerCase() === 'textarea') return;

            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                undo();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                redo();
            } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && !editingElement && activeBandId) {
                e.preventDefault();
                updateBand(activeBandId, band => ({ ...band, elements: band.elements.filter(el => el.id !== selectedElementId) }));
                setSelectedElementId(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedElementId, editingElement, activeBandId, undo, redo]);

    const addElement = (preset: Partial<StagePlotElement>) => {
        if (!activeBandId) return;
        const newElement: StagePlotElement = {
            id: Date.now(),
            type: 'rect',
            x: 50,
            y: 50,
            width: 100,
            height: 100,
            label: 'Element',
            color: '#6b7280',
            ...preset,
        };
        updateBand(activeBandId, band => ({ ...band, elements: [...band.elements, newElement] }));
    };

    const updateElement = (id: number, props: Partial<StagePlotElement>, fromHistory?: boolean) => {
        if (!activeBandId) return;
        updateBand(activeBandId, b => ({ ...b, elements: b.elements.map(el => el.id === id ? { ...el, ...props } : el) }), fromHistory);
    };

    const getSVGPoint = (e: React.MouseEvent): { x: number, y: number } => {
        const svg = svgRef.current; if (!svg) return { x: 0, y: 0 };
        let pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const ctm = svg.getScreenCTM();
        return ctm ? pt.matrixTransform(ctm.inverse()) : pt;
    };

    const handleMouseDown = (e: React.MouseEvent, id: number) => {
        e.stopPropagation();
        setSelectedElementId(id);
        const pt = getSVGPoint(e);
        const el = activeBand?.elements.find(el => el.id === id);
        if (el) setDragging({ id, offsetX: pt.x - el.x, offsetY: pt.y - el.y });
    };
    
    const handleResizeMouseDown = (e: React.MouseEvent, element: StagePlotElement) => {
        e.stopPropagation();
        const pt = getSVGPoint(e);
        setResizing({
            id: element.id,
            startX: pt.x,
            startY: pt.y,
            startWidth: element.width,
            startHeight: element.height,
        });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (dragging) {
            e.preventDefault();
            const pt = getSVGPoint(e);
            updateElement(dragging.id, { x: pt.x - dragging.offsetX, y: pt.y - dragging.offsetY }, true);
        } else if (resizing) {
            e.preventDefault();
            const pt = getSVGPoint(e);
            const dx = pt.x - resizing.startX;
            const dy = pt.y - resizing.startY;
            const newWidth = Math.max(20, resizing.startWidth + dx);
            const newHeight = Math.max(20, resizing.startHeight + dy);
            updateElement(resizing.id, { width: newWidth, height: newHeight }, true);
        }
    };
    
    const handleMouseUp = () => {
        if (dragging || resizing) {
            const id = dragging?.id || resizing?.id;
            const element = activeBand?.elements.find(el => el.id === id);
            if (element && activeBandId) {
                 const finalState = stageplotState.map(band => {
                    if (band.id === activeBandId) {
                        return { ...band, elements: band.elements.map(el => el.id === id ? { ...el } : el) };
                    }
                    return band;
                });
                setStageplotState(finalState, false);
            }
        }
        setDragging(null);
        setResizing(null);
    };
    
    const handleDoubleClick = (e: React.MouseEvent, el: StagePlotElement) => { e.stopPropagation(); setEditingElement({ id: el.id, text: el.label }); };

    const handleTextBlur = () => {
        if (editingElement && activeBandId) {
            const elementId = editingElement.id;
            const newLabel = editingElement.text;

            updateBand(activeBandId, band => {
                const elements = band.elements.map(el => el.id === elementId ? { ...el, label: newLabel } : el);
                
                const editedElement = band.elements.find(el => el.id === elementId);
                let subboxes = band.subboxes;

                if (editedElement?.subboxDefinitionId) {
                    subboxes = band.subboxes.map(sb => 
                        sb.id === editedElement.subboxDefinitionId ? { ...sb, name: newLabel } : sb
                    );
                }

                return { ...band, elements, subboxes };
            });
            
            setEditingElement(null);
        }
    };
    
    const addBand = () => {
        const newBand: BandStagePlot = {
            id: Date.now(), name: `Band ${stageplotState.length + 1}`,
            patchConfig: { count: 1, size: 32 },
            channels: Array.from({ length: 32 }, (_, i) => ({ id: i + 1, patch: 1, instrument: '', micOrDi: '', subboxId: null })),
            subboxes: [], elements: [],
        };
        setStageplotState([...stageplotState, newBand]);
        setActiveBandId(newBand.id);
    };

    const deleteBand = (e: React.MouseEvent, bandId: number) => {
        e.stopPropagation();
        if (window.confirm('Are you sure you want to delete this band?')) {
            setStageplotState(stageplotState.filter(b => b.id !== bandId));
        }
    }

    const handlePatchConfigChange = (key: keyof StagePlotPatchConfig, value: number) => {
        if (!activeBand || !activeBandId) return;
        const newConfig = { ...activeBand.patchConfig, [key]: Number(value) as 32 | 48 | 64 | 1 | 2 };
        const totalChannels = newConfig.count * newConfig.size;
        
        const newChannels: StagePlotChannel[] = Array.from({ length: totalChannels }, (_, i) => {
            const patch = (Math.floor(i / newConfig.size) + 1) as 1 | 2;
            const idInPatch = (i % newConfig.size) + 1;
            const existingChannel = activeBand.channels.find(c => c.patch === patch && c.id === idInPatch);
            return existingChannel || { id: idInPatch, patch, instrument: '', micOrDi: '', subboxId: null };
        });
        updateBand(activeBandId, { ...activeBand, patchConfig: newConfig, channels: newChannels });
    };

    const handleChannelChange = (patch: 1 | 2, id: number, field: 'instrument' | 'micOrDi' | 'subboxId', value: string | number | null) => {
        if (!activeBand || !activeBandId) return;
        const newChannels = activeBand.channels.map(c => 
            c.patch === patch && c.id === id ? { ...c, [field]: value } : c
        );
        updateBand(activeBandId, { ...activeBand, channels: newChannels });
    };

    const handleRemoveReference = () => {
        if (activeBandId) {
            const newStageplotState = stageplotState.map(band => {
                if (band.id === activeBandId) {
                    const { referenceFile, ...rest } = band;
                    return rest;
                }
                return band;
            });
            setStageplotState(newStageplotState);
        }
    };

    const handleAnalyzeChannelList = async () => {
        if (!activeBand?.referenceFile) return;
        setIsAnalyzing(true);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const schema = {
                type: Type.OBJECT,
                properties: {
                    patchConfig: {
                        type: Type.OBJECT,
                        properties: {
                            count: { type: Type.INTEGER, description: "Number of patches (1 or 2)." },
                            size: { type: Type.INTEGER, description: "Size of each patch (32, 48, or 64)." },
                        },
                        required: ["count", "size"],
                    },
                    channels: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                id: { type: Type.INTEGER, description: "Channel number." },
                                patch: { type: Type.INTEGER, description: "Patch number (1 or 2)." },
                                instrument: { type: Type.STRING, description: "Instrument name." },
                                micOrDi: { type: Type.STRING, description: "Microphone or DI box used." },
                            },
                            required: ["id", "patch", "instrument", "micOrDi"],
                        },
                    },
                },
            };

            const systemInstruction = `You are an expert audio engineer. Analyze the provided document (image or PDF) which contains a channel list or input list for a live event. Extract the channel list information and determine the required patch configuration. The output must be a valid JSON object that conforms to the provided schema.`;

            const fileParts = [
                {
                    inlineData: {
                        data: activeBand.referenceFile.url.split(',')[1],
                        mimeType: activeBand.referenceFile.type === 'pdf' ? 'application/pdf' : 'image/jpeg',
                    },
                },
            ];

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: [{ role: "user", parts: fileParts }],
                config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: schema,
                },
            });

            const result = JSON.parse(response.text);
            updateBand(activeBand.id, {
                channels: result.channels,
                patchConfig: result.patchConfig,
            });
            addToast('Channel list analyzed and updated!', 'success');

        } catch (error) {
            console.error("Error analyzing channel list:", error);
            addToast("Failed to analyze the document.", "error");
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && activeBandId) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (event) => {
                if (event.target?.result) {
                    const fileType = file.type.startsWith('image/') ? 'image' : 'pdf';
                    updateBand(activeBandId, {
                        referenceFile: {
                            name: file.name,
                            url: event.target.result as string,
                            type: fileType,
                        }
                    });
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAddSubbox = (subbox: Omit<StagePlotSubboxDefinition, 'id'>) => {
        if (!activeBandId) return;
// FIX: Add type assertion for `newSubbox` to ensure properties are accessible without type errors.
        const newSubbox = { ...subbox, id: Date.now() } as StagePlotSubboxDefinition;

        const newElement: StagePlotElement = {
            id: Date.now() + 1, // ensure unique ID
            type: `subbox${newSubbox.size}` as StagePlotElementType,
            x: 150,
            y: 150,
            width: (newSubbox.size === 8 ? 1.5 : 2.5) * PIXELS_PER_METER,
            height: 0.6 * PIXELS_PER_METER,
            label: newSubbox.name,
            color: newSubbox.color,
            subboxDefinitionId: newSubbox.id,
        };

        updateBand(activeBandId, band => ({
            ...band,
            subboxes: [...band.subboxes, newSubbox],
            elements: [...band.elements, newElement]
        }));
    };

    const selectedElement = activeBand?.elements.find(el => el.id === selectedElementId);
    const colors = ['#6b7280', '#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)]">
            {/* Band Tabs */}
            <div className="flex items-center border-b border-component mb-4">
                {stageplotState.map(band => (
                    <div key={band.id} onClick={() => setActiveBandId(band.id)} onDoubleClick={() => setEditingBandName({id: band.id, name: band.name})}
                        className={`py-2 px-4 cursor-pointer text-sm font-medium transition-colors duration-200 whitespace-nowrap relative group ${activeBandId === band.id ? 'border-b-2 border-accent text-accent' : 'text-secondary hover:text-primary'}`}>
                        {editingBandName?.id === band.id ? (
                            <input
                                type="text"
                                value={editingBandName.name}
                                onChange={e => setEditingBandName({...editingBandName, name: e.target.value})}
                                onBlur={() => { if (activeBandId) updateBand(band.id, { name: editingBandName.name }); setEditingBandName(null); }}
                                onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                                autoFocus
                                className="bg-transparent border-b border-accent outline-none"
                            />
                        ) : ( band.name )}
                        <button onClick={e => deleteBand(e, band.id)} className="absolute top-0 right-0 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity text-xs">&times;</button>
                    </div>
                ))}
                <button onClick={addBand} className="ml-2 py-2 px-4 text-sm font-medium text-accent hover:bg-inner-component rounded-t-md">+</button>
            </div>
            
            {!activeBand ? (
                <Card className="flex-1 flex items-center justify-center">
                    <EmptyState
                        icon={<BandIconSVG />}
                        title="No Bands to Display"
                        message="Add a band to start designing your stage plot and channel list."
                        actionText="Add New Band"
                        onActionClick={addBand}
                    />
                </Card>
            ) : (
                <div className="flex flex-col md:flex-row gap-8 flex-1 min-h-0">
                    {/* Left Column: Canvas */}
                    <div className="flex-1 h-full flex flex-col min-w-0">
                        <Card className="w-full h-full flex flex-col">
                            <h2 className="text-2xl font-bold mb-4 neon-accent">Stageplot Designer (10m x 18m)</h2>
                            <div className="flex items-center gap-4">
                                <div className="flex flex-wrap gap-2 p-2 rounded-md bg-inner-component mb-4">
                                    <Button onClick={undo} disabled={!canUndo} className="text-xs">Undo</Button>
                                    <Button onClick={redo} disabled={!canRedo} className="text-xs">Redo</Button>
                                </div>
                                {selectedElement && (
                                    <div className="flex gap-2 p-2 rounded-md bg-inner-component mb-4">
                                        <span className="text-sm font-medium self-center text-secondary">Color:</span>
                                        {colors.map(c => (
                                            <button 
                                                key={c} 
                                                onMouseDown={(e) => { e.preventDefault(); if (selectedElementId) updateElement(selectedElementId, { color: c }); }} 
                                                className={`w-6 h-6 rounded-full transition-transform transform hover:scale-110 ${selectedElement?.color === c ? 'ring-2 ring-offset-2 ring-inner-component ring-accent' : ''}`} 
                                                style={{ backgroundColor: c }}
                                            ></button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            
                            <div className="flex flex-1 gap-4 min-h-0">
                                <ElementPalette onAddElement={addElement} />
                                <div className="relative w-full flex-1 bg-canvas rounded-md overflow-hidden" onClick={() => setSelectedElementId(null)}>
                                    <svg ref={svgRef} className="w-full h-full" viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
                                        <defs>
                                            <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
                                                <path d="M 100 0 L 0 0 0 100" fill="none" stroke="var(--stageplot-grid-stroke)" strokeWidth="1"/>
                                            </pattern>
                                        </defs>
                                        <rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="url(#grid)" />
                                        <rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="none" stroke="var(--stageplot-grid-stroke)" strokeWidth="2" />

                                        <text x="50" y={VIEWBOX_HEIGHT / 2} transform={`rotate(-90, 50, ${VIEWBOX_HEIGHT / 2})`} textAnchor="middle" fill="var(--stageplot-grid-text)" fontSize="30" fontWeight="bold" letterSpacing="5">BACK OF STAGE</text>
                                        <text x={VIEWBOX_WIDTH - 50} y={VIEWBOX_HEIGHT / 2} transform={`rotate(90, ${VIEWBOX_WIDTH - 50}, ${VIEWBOX_HEIGHT / 2})`} textAnchor="middle" fill="var(--stageplot-grid-text)" fontSize="30" fontWeight="bold" letterSpacing="5">FRONT OF STAGE</text>

                                        {activeBand.elements.map(el => (
                                            <StageElementRenderer
                                                key={el.id}
                                                element={el}
                                                isSelected={selectedElementId === el.id}
                                                onMouseDown={handleMouseDown}
                                                onDoubleClick={handleDoubleClick}
                                                onResizeMouseDown={handleResizeMouseDown}
                                                getContrastingTextColor={getContrastingTextColor}
                                            />
                                        ))}
                                    </svg>
                                    {editingElement && (
                                        <textarea 
                                            value={editingElement.text} onChange={e => setEditingElement({...editingElement, text: e.target.value})} onBlur={handleTextBlur}
                                            onKeyDown={e => e.key === 'Enter' && (e.target as HTMLTextAreaElement).blur()} autoFocus
                                            className="absolute p-1 text-center bg-white text-black rounded-md z-10" 
                                            style={{
                                                left: activeBand.elements.find(s => s.id === editingElement.id)!.x,
                                                top: activeBand.elements.find(s => s.id === editingElement.id)!.y,
                                                width: activeBand.elements.find(s => s.id === editingElement.id)!.width, 
                                                height: activeBand.elements.find(s => s.id === editingElement.id)!.height,
                                                resize: 'none'
                                            }}
                                        />
                                    )}
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Right Column: Channel List */}
                    <div className="w-full md:w-[450px] lg:w-[500px] flex-shrink-0 h-full">
                         <Card className="flex-1 h-full flex flex-col">
                            <h3 className="text-xl font-bold mb-4 neon-accent">Channel List & Patch</h3>
                            {/* Patch Config */}
                            <div className="grid grid-cols-2 gap-4 mb-4 p-2 bg-inner-component rounded-md">
                                <div>
                                    <label className="block text-sm font-medium text-secondary mb-1">Patch Size</label>
                                    <select value={activeBand.patchConfig.size} onChange={e => handlePatchConfigChange('size', Number(e.target.value))} className="w-full input-field">
                                        <option value={32}>32 Channels</option>
                                        <option value={48}>48 Channels</option>
                                        <option value={64}>64 Channels</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-secondary mb-1"># of Patches</label>
                                    <select value={activeBand.patchConfig.count} onChange={e => handlePatchConfigChange('count', Number(e.target.value))} className="w-full input-field">
                                        <option value={1}>1</option>
                                        <option value={2}>2</option>
                                    </select>
                                </div>
                            </div>

                            {/* Subbox Manager */}
                            <div className="mb-4">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-semibold">Subboxes</h4>
                                <div className="flex flex-col items-end gap-2">
                                    <div className="flex items-center gap-2">
                                        <Button onClick={() => setSubboxModalOpen(true)} className="text-xs py-1">Add Subbox</Button>
                                        <input type="file" id="reference-file-upload" className="hidden" onChange={handleFileChange} accept="image/*,application/pdf" />
                                        <label htmlFor="reference-file-upload" className="button-primary text-xs py-1 cursor-pointer">
                                            Upload Reference
                                        </label>
                                    </div>
                                    {activeBand && activeBand.referenceFile && (
                                        <div className="flex items-center gap-2">
                                            <Button onClick={() => setIsReferenceVisible(!isReferenceVisible)} className="text-xs py-1">
                                                {isReferenceVisible ? 'Hide' : 'Show'} Reference
                                            </Button>
                                            <Button onClick={handleRemoveReference} className="text-xs py-1 !bg-red-600 hover:!bg-red-700">
                                                Remove
                                            </Button>
                                            <Button onClick={handleAnalyzeChannelList} disabled={isAnalyzing} className="text-xs py-1 !bg-purple-600 hover:!bg-purple-500 flex items-center">
                                                {isAnalyzing ? 'Analyzing...' : <><SparkleIcon /> Analyze Channel List</>}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {activeBand.subboxes.map(s => (
                                        <span key={s.id} className="text-xs font-bold text-white px-2 py-1 rounded" style={{ backgroundColor: s.color }}>{s.name} ({s.size}ch)</span>
                                    ))}
                                </div>
                            </div>

                            {/* Channel Table */}
                            <div className="flex-1 overflow-y-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-inner-component text-primary sticky top-0">
                                        <tr>
                                            <th className="p-2 w-12 font-semibold">Ch</th>
                                            <th className="p-2 font-semibold">Instrument</th>
                                            <th className="p-2 font-semibold">Mic / DI</th>
                                            <th className="p-2 font-semibold">Subbox</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activeBand.channels.map(ch => {
                                            const subbox = activeBand.subboxes.find(s => s.id === ch.subboxId);
                                            const rowStyle = subbox ? { backgroundColor: subbox.color } : {};
                                            const dynamicTextStyle = subbox ? { color: getContrastingTextColor(subbox.color) } : {};
                                            
                                            return (
                                                <tr key={`${ch.patch}-${ch.id}`} className="border-b border-component transition-colors duration-200" style={rowStyle}>
                                                    <td className={`p-1 font-bold text-center ${!subbox ? 'text-primary' : ''}`} style={dynamicTextStyle}>
                                                        {activeBand.patchConfig.count > 1 && <span className={`text-xs ${!subbox ? 'text-secondary' : ''}`} style={subbox ? { color: getContrastingTextColor(subbox.color), opacity: 0.7 } : {}}>P{ch.patch}</span>}
                                                        {ch.id}
                                                    </td>
                                                    <td className="p-1"><input type="text" value={ch.instrument} onChange={e => handleChannelChange(ch.patch, ch.id, 'instrument', e.target.value)} className={`w-full bg-transparent p-1 rounded-sm focus:bg-white focus:text-black ${!subbox ? 'text-primary' : ''}`} style={dynamicTextStyle}/></td>
                                                    <td className="p-1"><input type="text" value={ch.micOrDi} onChange={e => handleChannelChange(ch.patch, ch.id, 'micOrDi', e.target.value)} className={`w-full bg-transparent p-1 rounded-sm focus:bg-white focus:text-black ${!subbox ? 'text-primary' : ''}`} style={dynamicTextStyle}/></td>
                                                    <td className="p-1">
                                                        <select value={ch.subboxId ?? ''} onChange={e => handleChannelChange(ch.patch, ch.id, 'subboxId', e.target.value ? Number(e.target.value) : null)} className={`w-full bg-transparent p-1 rounded-sm text-xs focus:bg-white focus:text-black ${!subbox ? 'text-primary' : ''}`} style={dynamicTextStyle}>
                                                            <option value="">None</option>
                                                            {activeBand.subboxes.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                                        </select>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>
                </div>
            )}
             <AddSubboxModal 
                isOpen={isSubboxModalOpen} 
                onClose={() => setSubboxModalOpen(false)} 
                onAddSubbox={handleAddSubbox}
                title="Add Subbox"
            />
            {activeBand && activeBand.referenceFile && (
                <ReferenceViewer 
                    file={activeBand.referenceFile} 
                    onClose={handleRemoveReference} 
                />
            )}
        </div>
    );
};

export default StageplotView;
