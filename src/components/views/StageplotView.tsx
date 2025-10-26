
import React, { useState, useRef, useEffect } from 'react';
import type { BandStagePlot, StagePlotElement, StagePlotElementType, StagePlotPatchConfig, StagePlotChannel, StagePlotSubboxDefinition } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import useStore from '../../store/useStore';
import EmptyState from '../common/EmptyState';
import { GoogleGenAI, Type } from '@google/genai';
import ElementPalette from '../stageplot/ElementPalette';
import StageElementRenderer from '../stageplot/StageElementRenderer';
import ReferenceViewer from '../stageplot/ReferenceViewer';
import AddSubboxModal from '../stageplot/AddSubboxModal';
import html2canvas from 'html2canvas';

// --- CONSTANTS ---
const STAGE_WIDTH_M = 18;
const STAGE_DEPTH_M = 10;
const PIXELS_PER_METER = 100;
const VIEWBOX_WIDTH = STAGE_WIDTH_M * PIXELS_PER_METER;
const VIEWBOX_HEIGHT = STAGE_DEPTH_M * PIXELS_PER_METER;

const getContrastingTextColor = (hex: string): string => {
    if (hex.startsWith('#')) hex = hex.slice(1);
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq >= 170 ? '#111827' : '#FFFFFF';
};

const SparkleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 mr-1">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.624l.259 1.035.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 18l1.036.259a3.375 3.375 0 002.455 2.456z" />
    </svg>
);

const BandIconSVG = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="h-full w-full">
        <path stroke-linecap="round" stroke-linejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m-7.5-2.962a3.75 3.75 0 015.74-2.082m-1.747 2.082a3.75 3.75 0 01-5.74-2.082m1.747 2.082L12 18.72m-3.741-.479a9.094 9.094 0 01-3.741.479m-.428 0a9.093 9.093 0 01-3.741-.479m0 0a3 3 0 013.741-2.72m-3.741 2.72a3 3 0 01-3.741-2.72M12 18.72v-3.75m0 0a3.75 3.75 0 013.75-3.75M12 15V5.25m-3.75 5.25v3.75m0-3.75a3.75 3.75 0 01-3.75-3.75M12 5.25v-1.5m-3.75 3v-1.5m6 0v-1.5m-3.75 3v-1.5m-3.75-3.75a3.75 3.75 0 013.75-3.75m6 0a3.75 3.75 0 013.75 3.75M12 3v1.5m-3.75 1.5v-1.5m3.75 1.5v-1.5" />
    </svg>
);


// --- MAIN VIEW COMPONENT ---

const StageplotView: React.FC = () => {
    const {
        stageplotHistory,
        setStageplotState,
        undoStageplot,
        redoStageplot,
        addToast
    } = useStore();

    const stageplotState = stageplotHistory.present;
    const canUndo = stageplotHistory.past.length > 0;
    const canRedo = stageplotHistory.future.length > 0;
    
    const [activeBandId, setActiveBandId] = useState<number | null>(stageplotState[0]?.id || null);
    
    const [selectedElementId, setSelectedElementId] = useState<number | null>(null);
    const [dragging, setDragging] = useState<{ id: number; offsetX: number; offsetY: number } | null>(null);
    const [resizing, setResizing] = useState<{ id: number; startX: number; startY: number; startWidth: number; startHeight: number; } | null>(null);
    const [editingElement, setEditingElement] = useState<{ id: number; text: string } | null>(null);
    const [editingBandName, setEditingBandName] = useState<{ id: number; name: string } | null>(null);
    const [isSubboxModalOpen, setSubboxModalOpen] = useState(false);
    const [isReferenceVisible, setIsReferenceVisible] = useState(true);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isGeneratingLayout, setIsGeneratingLayout] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);
    const lastTap = useRef(0);

    const handleSaveAsPng = async () => {
        if (!svgRef.current) {
            addToast('Could not find stage plot to save.', 'error');
            return;
        }
        setIsSaving(true);
        try {
            const svgElement = svgRef.current;
            const svgString = new XMLSerializer().serializeToString(svgElement);

            // Create a canvas element
            const canvas = document.createElement('canvas');
            canvas.width = svgElement.viewBox.baseVal.width;
            canvas.height = svgElement.viewBox.baseVal.height;
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                throw new Error('Could not get canvas context');
            }

            // Create an image from the SVG string
            const img = new Image();
            const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);

            img.onload = () => {
                // Draw the image onto the canvas
                ctx.drawImage(img, 0, 0);
                URL.revokeObjectURL(url);

                // Trigger download
                const image = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                link.href = image;
                link.download = `${activeBand?.name || 'stageplot'}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                addToast('Stage plot saved as PNG!', 'success');
                setIsSaving(false);
            };

            img.onerror = (err) => {
                URL.revokeObjectURL(url);
                console.error('Image loading error:', err);
                addToast('Failed to load SVG as an image.', 'error');
                setIsSaving(false);
            };

            img.src = url;

        } catch (err) {
            console.error(err);
            addToast('Failed to save stage plot as PNG.', 'error');
            setIsSaving(false);
        }
    };
    
    const activeBand = stageplotState.find(band => band.id === activeBandId);

    useEffect(() => {
        if (!activeBand && stageplotState.length > 0) {
            setActiveBandId(stageplotState[0].id);
        }
        if (stageplotState.length === 0) {
            setActiveBandId(null);
        }
    }, [stageplotState, activeBand]);

    const updateBand = (bandId: number, updatedProps: Partial<BandStagePlot> | ((band: BandStagePlot) => BandStagePlot)) => {
        const newState = stageplotState.map(band => {
            if (band.id === bandId) {
                return typeof updatedProps === 'function' ? updatedProps(band) : { ...band, ...updatedProps };
            }
            return band;
        });
        setStageplotState(newState);
    };
    
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName.toLowerCase() === 'input' || target.tagName.toLowerCase() === 'textarea') return;

            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                undoStageplot();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                redoStageplot();
            } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && !editingElement && activeBandId) {
                e.preventDefault();
                updateBand(activeBandId, band => ({ ...band, elements: band.elements.filter(el => el.id !== selectedElementId) }));
                setSelectedElementId(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedElementId, editingElement, activeBandId, undoStageplot, redoStageplot]);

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

    const getSVGPoint = (e: React.MouseEvent | React.PointerEvent): { x: number, y: number } => {
        const svg = svgRef.current; if (!svg) return { x: 0, y: 0 };
        let pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const ctm = svg.getScreenCTM();
        return ctm ? pt.matrixTransform(ctm.inverse()) : pt;
    };

    const handlePointerDown = (e: React.PointerEvent, id: number) => {
        e.stopPropagation();
        setSelectedElementId(id);

        const now = Date.now();
        const DOUBLE_TAP_DELAY = 300;
        if (now - lastTap.current < DOUBLE_TAP_DELAY) {
            const el = activeBand?.elements.find(s => s.id === id);
            if (el) {
                setEditingElement({ id: el.id, text: el.label });
                setDragging(null); 
                return; 
            }
        }
        lastTap.current = now;

        const pt = getSVGPoint(e);
        const el = activeBand?.elements.find(el => el.id === id);
        if (el) setDragging({ id, offsetX: pt.x - el.x, offsetY: pt.y - el.y });
    };
    
    const handleResizePointerDown = (e: React.PointerEvent, element: StagePlotElement) => {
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

    const handlePointerMove = (e: React.MouseEvent) => {
        if (!activeBand) return;
        if (dragging) {
            e.preventDefault();
            const pt = getSVGPoint(e);
            const newElements = activeBand.elements.map(el => 
                el.id === dragging.id 
                ? { ...el, x: pt.x - dragging.offsetX, y: pt.y - dragging.offsetY } 
                : el
            );
            const newStageplotState = stageplotState.map(b => b.id === activeBand.id ? {...activeBand, elements: newElements} : b);
            useStore.setState({ stageplotHistory: { ...stageplotHistory, present: newStageplotState } });

        } else if (resizing) {
            e.preventDefault();
            const pt = getSVGPoint(e);
            const dx = pt.x - resizing.startX;
            const dy = pt.y - resizing.startY;
            const newWidth = Math.max(20, resizing.startWidth + dx);
            const newHeight = Math.max(20, resizing.startHeight + dy);
            const newElements = activeBand.elements.map(el => 
                el.id === resizing.id 
                ? { ...el, width: newWidth, height: newHeight } 
                : el
            );
            const newStageplotState = stageplotState.map(b => b.id === activeBand.id ? {...activeBand, elements: newElements} : b);
            useStore.setState({ stageplotHistory: { ...stageplotHistory, present: newStageplotState } });
        }
    };
    
    const handlePointerUp = () => {
        if (dragging || resizing) {
            // When the drag/resize is finished, we set the state properly to create a history entry.
            setStageplotState(stageplotHistory.present);
        }
        setDragging(null);
        setResizing(null);
    };
    
    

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
            updateBand(activeBandId, band => {
                const { referenceFile, ...rest } = band;
                return rest;
            });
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

    const handleGenerateStagePlotLayout = async () => {
        if (!activeBand) return;
        setIsGeneratingLayout(true);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            const schema = {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.INTEGER, description: "A unique ID for the element (e.g., timestamp)." },
                        type: { type: Type.STRING, description: "Element type: 'drums', 'amp', 'keyboard', 'rect', 'wedge'." },
                        label: { type: Type.STRING, description: "A clear label for the element." },
                        x: { type: Type.INTEGER, description: "X-coordinate (0-1800)." },
                        y: { type: Type.INTEGER, description: "Y-coordinate (0-1000)." },
                        width: { type: Type.INTEGER, description: "Width in pixels." },
                        height: { type: Type.INTEGER, description: "Height in pixels." },
                        color: { type: Type.STRING, description: "A hex color code from the available list." },
                    },
                    required: ["id", "type", "label", "x", "y", "width", "height", "color"],
                },
            };

            const systemInstruction = `You are an expert stage manager. Your task is to create a standard stage plot layout based on the provided channel list or event description.

Stage Dimensions:
- Width: 18 meters (1800 units)
- Depth: 10 meters (1000 units)
- (0,0) is the top-left corner.

Instructions:
1. Analyze the input to understand the band's instrumentation.
2. Determine standard positions for each instrument (e.g., Drums center-back, Bass stage left, Guitar stage right, Vocals front-center).
3. Create Stage Elements: Generate a JSON array of StagePlotElement objects for each instrument or piece of backline.
4. Use appropriate element types ('drums', 'amp', 'keyboard', 'rect' for risers, 'wedge' for monitors).
5. Set realistic x, y, width, and height properties in pixel units (1 meter = 100 pixels).
6. Assign clear labels.
7. Use colors from the provided list to visually distinguish elements: ['#6b7280', '#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'].
8. The output MUST be a valid JSON array of StagePlotElement objects.

Example Input:
"A standard 4-piece rock band with a singer."

Example Output:
[
  { "id": 1, "type": "drums", "label": "Drums", "x": 800, "y": 200, "width": 200, "height": 150, "color": "#6b7280" },
  { "id": 2, "type": "amp", "label": "Bass Amp", "x": 400, "y": 400, "width": 70, "height": 70, "color": "#3b82f6" },
  { "id": 3, "type": "amp", "label": "GTR Amp", "x": 1330, "y": 400, "width": 70, "height": 70, "color": "#ef4444" },
  { "id": 4, "type": "wedge", "label": "Vocal Wedge", "x": 860, "y": 700, "width": 80, "height": 60, "color": "#f97316" }
]`;

            let contents = `Generate a stage plot for the following channel list:
${JSON.stringify(activeBand.channels.filter(c => c.instrument))}`;

            if (activeBand.referenceFile) {
                const fileParts = [
                    {
                        inlineData: {
                            data: activeBand.referenceFile.url.split(',')[1],
                            mimeType: activeBand.referenceFile.type === 'pdf' ? 'application/pdf' : 'image/jpeg',
                        },
                    },
                ];
                contents = [{ role: "user", parts: fileParts }];
            }

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: contents,
                config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: schema,
                },
            });

            const result = JSON.parse(response.text);
            updateBand(activeBand.id, { elements: result });
            addToast('Stage plot layout generated by AI!', 'success');

        } catch (error) {
            console.error("Error generating stage plot layout:", error);
            addToast("Failed to generate stage plot layout.", "error");
        } finally {
            setIsGeneratingLayout(false);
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
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex flex-wrap gap-2 p-2 rounded-md bg-inner-component">
                                    <Button onClick={undoStageplot} disabled={!canUndo} className="text-xs">Undo</Button>
                                    <Button onClick={redoStageplot} disabled={!canRedo} className="text-xs">Redo</Button>
                                    {activeBand && activeBand.referenceFile && (
                                        <>
                                            <Button onClick={() => setIsReferenceVisible(!isReferenceVisible)} className="text-xs py-1">
                                                {isReferenceVisible ? 'Hide' : 'Show'} Reference
                                            </Button>
                                            <Button onClick={handleRemoveReference} className="text-xs py-1 !bg-red-600 hover:!bg-red-700">
                                                Remove
                                            </Button>
                                            <Button onClick={handleAnalyzeChannelList} disabled={isAnalyzing} className="text-xs py-1 flex items-center">
                                                {isAnalyzing ? 'Analyzing...' : <><SparkleIcon /> Analyze List</>}
                                            </Button>
                                            <Button onClick={handleGenerateStagePlotLayout} disabled={isGeneratingLayout} className="text-xs py-1 flex items-center">
                                                {isGeneratingLayout ? 'Generating...' : <><SparkleIcon /> Gen. Layout</>}
                                            </Button>
                                        </>
                                    )}
                                </div>

                                <Button onClick={handleSaveAsPng} disabled={isSaving} className="!bg-green-600 hover:!bg-green-700 flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
                                    {isSaving ? 'Capturando...' : 'Capturar PNG'}
                                </Button>

                                {selectedElement && (
                                    <div className="flex gap-2 p-2 rounded-md bg-inner-component">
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
                                <div className="relative w-full flex-1 bg-canvas rounded-md overflow-auto" onClick={() => setSelectedElementId(null)}>
                                    <svg ref={svgRef} className="w-full h-full" style={{ touchAction: 'none' }} viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
                                        <defs>
                                            <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
                                                <path d="M 100 0 L 0 0 0 100" fill="none" stroke="var(--stageplot-grid-stroke)" strokeWidth="1"/>
                                            </pattern>
                                        </defs>
                                        <rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="url(#grid)" />
                                        <rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="none" stroke="var(--stageplot-grid-stroke)" strokeWidth="2" />

                                        <text x={VIEWBOX_WIDTH / 2} y="50" textAnchor="middle" fill="var(--stageplot-grid-text)" fontSize="30" fontWeight="bold" letterSpacing="5">BACK OF STAGE</text>
                                        <text x={VIEWBOX_WIDTH / 2} y={VIEWBOX_HEIGHT - 50} textAnchor="middle" fill="var(--stageplot-grid-text)" fontSize="30" fontWeight="bold" letterSpacing="5">FRONT OF STAGE</text>

                                        {activeBand.elements.map(el => (
                                            <StageElementRenderer
                                                key={el.id}
                                                element={el}
                                                isSelected={selectedElementId === el.id}
                                                onPointerDown={handlePointerDown}
                                                onResizePointerDown={handleResizePointerDown}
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
            {activeBand && activeBand.referenceFile && isReferenceVisible && (
                <ReferenceViewer 
                    file={activeBand.referenceFile} 
                    onClose={() => setIsReferenceVisible(false)} 
                />
            )}
        </div>
    );
};

export default StageplotView;
