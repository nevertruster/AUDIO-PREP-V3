import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { useAppContext } from '../../contexts/AppContext';
import type { Rack as RackType, RackEquipmentItem } from '../../types';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Input from '../common/Input';
import ConfirmationModal from '../common/ConfirmationModal';
import AiRackModal from './AiRackModal';
import ContextMenu, { ContextMenuItem } from '../common/ContextMenu';

const uHeight = 28; // height of 1U in pixels, increased for better visual spacing

// --- New Visual Subcomponents ---

const CasterWheel = () => (
    <div className="w-10 h-12 flex flex-col items-center" aria-hidden="true">
        <div className="w-8 h-4 bg-gray-500 border-2 border-gray-600 rounded-t-sm shadow-md"></div>
        <div className="w-10 h-8 bg-gray-800 rounded-full border-2 border-gray-600 flex items-center justify-center shadow-inner">
            <div className="w-5 h-5 bg-gray-700 rounded-full"></div>
        </div>
    </div>
);

const RackRail = ({ height }: { height: number }) => (
    <div className="w-6 bg-gray-700 rounded-sm h-full flex flex-col-reverse justify-start text-gray-400 text-[10px] font-bold select-none shadow-inner">
        {[...Array(height)].map((_, i) => (
            <div key={i} className="flex-1 border-t-2 border-dotted border-gray-900/50 flex items-center justify-center" style={{ height: uHeight }}>
                {height - i}
            </div>
        ))}
    </div>
);


interface RackProps {
    rack: RackType;
    onUpdate: (updatedRack: RackType) => void;
    onDeleteRack: (rackId: number) => void;
}

interface RackEquipmentProps {
    equipment: RackEquipmentItem;
    onMouseDown: (e: React.MouseEvent, equipment: RackEquipmentItem) => void;
    isDragging: boolean;
    isInvalidDrop: boolean;
    onDelete: () => void;
    onCopy: () => void;
    onContextMenu: (e: React.MouseEvent) => void;
}

const LittonConnector: React.FC<{ name: string }> = ({ name }) => {
    const pinCount = name.includes('16') ? 16 : 8;
    const pins = Array.from({ length: pinCount }, (_, i) => {
        const angle = (i / pinCount) * 2 * Math.PI;
        const radius = pinCount === 16 ? 12 : 8;
        const cx = 25 + radius * Math.cos(angle);
        const cy = 25 + radius * Math.sin(angle);
        return <circle key={i} cx={cx} cy={cy} r="1.5" fill="#a0aec0" />;
    });

    return (
        <div className="w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 50 50" className="w-12 h-12">
                <circle cx="25" cy="25" r="22" fill="#2d3741" />
                <circle cx="25" cy="25" r="18" fill="#4a5568" stroke="#2d3741" strokeWidth="2" />
                {pins}
                <rect x="22" y="2.5" width="6" height="3" fill="#a0aec0" rx="1" />
            </svg>
        </div>
    );
};


const RackEquipment: React.FC<RackEquipmentProps> = ({ equipment, onMouseDown, isDragging, isInvalidDrop, onDelete, onCopy, onContextMenu }) => {
    const { slot = 'full' } = equipment;
    const baseClasses = "absolute flex items-center justify-center text-white font-bold text-sm rounded-sm cursor-grab transition-all duration-200 ease-in-out group";
    const draggingClasses = "opacity-95 z-20 transform scale-[1.02] shadow-2xl";
    const normalClasses = "z-10";
    const invalidClasses = "bg-red-500/80 !bg-none outline-red-500 outline-dashed";
    
    const width = slot === 'full' ? '100%' : '50%';
    const left = slot === 'right' ? '50%' : '0%';

    const dynamicStyle: React.CSSProperties = {
        top: (equipment.startU - 1) * uHeight,
        height: equipment.sizeU * uHeight,
        width,
        left,
        backgroundColor: '#374151', // Dark charcoal gray base color
        backgroundImage: `linear-gradient(to bottom, rgba(255,255,255,0.08), rgba(0,0,0,0.2))`,
        boxShadow: isDragging 
            ? '0 10px 20px rgba(0,0,0,0.5)' 
            : `inset 0 1px 1px rgba(255,255,255,0.1), inset 0 -1px 1px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.3)`,
        textShadow: '1px 1px 3px rgba(0,0,0,0.7)',
        borderTop: '1px solid rgba(255,255,255,0.15)',
        borderBottom: '1px solid rgba(0,0,0,0.4)',
    };

    const isLitton = equipment.name.toLowerCase().includes('litton');
    
    return (
        <div
            onMouseDown={(e) => onMouseDown(e, equipment)}
            onContextMenu={onContextMenu}
            className={`${baseClasses} ${isDragging ? draggingClasses : normalClasses} ${isInvalidDrop ? invalidClasses : ''}`}
            style={dynamicStyle}
        >
            <div className="absolute left-0 top-0 bottom-0 w-2 rounded-l-sm" style={{ backgroundColor: equipment.color }}></div>
            
            {isLitton ? (
                <LittonConnector name={equipment.name} />
            ) : (
                <span className="truncate px-4">{equipment.name}</span>
            )}
            
            <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                <button
                    onClick={(e) => { e.stopPropagation(); onCopy(); }}
                    className="text-white opacity-70 hover:opacity-100 hover:text-accent font-bold text-lg p-0 w-6 h-6 leading-none flex items-center justify-center bg-black/20 rounded-full transition-all"
                    aria-label={`Copy ${equipment.name}`}
                    title="Copy Item"
                >
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                </button>
                 <button
                    onClick={(e) => { e.stopPropagation(); onDelete(); }}
                    className="text-white opacity-70 hover:opacity-100 hover:text-red-400 font-bold text-lg p-0 w-6 h-6 leading-none flex items-center justify-center bg-black/20 rounded-full transition-all"
                    aria-label={`Delete ${equipment.name}`}
                     title="Delete Item"
                >
                    &times;
                </button>
            </div>
        </div>
    );
};


const getEquipmentSpecs = (name: string): { weight: number; power: number } => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('psm1000') || lowerName.includes('iem tx')) return { weight: 1.5, power: 40 };
    if (lowerName.includes('axient') || lowerName.includes('ulx-d') || lowerName.includes('wireless mic')) return { weight: 3.2, power: 20 };
    if (lowerName.includes('combiner')) return { weight: 3.5, power: 15 };
    if (lowerName.includes('splitter') || lowerName.includes('ua844')) return { weight: 2.0, power: 10 };
    if (lowerName.includes('furman') || lowerName.includes('power conditioner')) return { weight: 5, power: 5 }; // Power for its own electronics
    if (lowerName.includes('switch')) return { weight: 1.2, power: 15 };
    if (lowerName.includes('drawer')) return { weight: 7, power: 0 };
    if (lowerName.includes('vent') || lowerName.includes('panel') || lowerName.includes('litton')) return { weight: 0.5, power: 0 };
    return { weight: 2, power: 25 };
};

const getRackChassisWeight = (rack: RackType): number => {
    const baseWeight = 20; // kg, for top, bottom, castors etc.
    const weightPerU = 1.5; // kg per U of height
    const singleWidthWeight = baseWeight + (rack.height * weightPerU);
    if (rack.type === 'double') return singleWidthWeight * 1.8;
    return singleWidthWeight;
};

const isPositionOccupied = (itemToPlace: Pick<RackEquipmentItem, 'startU' | 'sizeU' | 'slot'>, equipmentList: RackEquipmentItem[], ignoreItemId?: number): boolean => {
    for (const existingItem of equipmentList) {
      if (existingItem.id === ignoreItemId) continue;

      const verticalOverlap =
        itemToPlace.startU < existingItem.startU + existingItem.sizeU &&
        itemToPlace.startU + itemToPlace.sizeU > existingItem.startU;

      if (verticalOverlap) {
        const itemSlot = itemToPlace.slot || 'full';
        const existingSlot = existingItem.slot || 'full';
        
        if (itemSlot === 'full' || existingSlot === 'full' || itemSlot === existingSlot) {
          return true; // Collision
        }
      }
    }
    return false; // No collision
};


const Rack: React.FC<RackProps> = ({ rack, onUpdate, onDeleteRack }) => {
    const { addToast } = useAppContext();
    const [viewSide, setViewSide] = useState<'front' | 'back'>('front');
    const [dragItem, setDragItem] = useState<{ id: number; initialY: number; initialStartU: number; isInvalid: boolean } | null>(null);
    const [isEquipModalOpen, setEquipModalOpen] = useState(false);
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [isAiModalOpen, setAiModalOpen] = useState(false);
    const [copiedItem, setCopiedItem] = useState<Omit<RackEquipmentItem, 'id' | 'startU'> | null>(null);
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: RackEquipmentItem | null } | null>(null);


    const colors = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#d946ef', '#374151', '#6b7280'];

    const handleCopyItem = (item: RackEquipmentItem) => {
        const { id, startU, ...itemToCopy } = item;
        setCopiedItem(itemToCopy);
        addToast('Item copied!', 'success');
    };

    const handlePaste = () => {
        if (!copiedItem) {
            addToast('Nothing to paste. Copy an item first.', 'warning');
            return;
        }

        const equipmentList = viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack;
        let foundPosition = false;

        // Find the first available slot for the copied item
        for (let u = 1; u <= rack.height - copiedItem.sizeU + 1; u++) {
            const potentialItem = { ...copiedItem, startU: u };
            if (!isPositionOccupied(potentialItem, equipmentList)) {
                addEquipmentToRack(potentialItem);
                addToast('Item pasted!', 'success');
                foundPosition = true;
                break;
            }
        }

        if (!foundPosition) {
            addToast('No available space in the rack for this item.', 'error');
        }
    };
    
    const handleContextMenu = (e: React.MouseEvent, item: RackEquipmentItem | null = null) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({ x: e.clientX, y: e.clientY, item: item });
    };

    const closeContextMenu = () => setContextMenu(null);


    const handleMouseDown = (e: React.MouseEvent, equipment: RackEquipmentItem) => {
        e.preventDefault();
        setDragItem({ id: equipment.id, initialY: e.clientY, initialStartU: equipment.startU, isInvalid: false });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!dragItem) return;
        e.preventDefault();
        
        const equipmentList = viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack;
        const draggedItem = equipmentList.find(eq => eq.id === dragItem.id);
        if (!draggedItem) return;

        const deltaY = e.clientY - dragItem.initialY;
        const deltaU = Math.round(deltaY / uHeight);
        let newStartU = dragItem.initialStartU + deltaU;
        newStartU = Math.max(1, Math.min(newStartU, rack.height - draggedItem.sizeU + 1));
        
        const isInvalid = isPositionOccupied(
            { ...draggedItem, startU: newStartU },
            equipmentList,
            draggedItem.id
        );
        
        setDragItem(prev => prev ? {...prev, isInvalid} : null);

        const updatedEquipment = equipmentList.map(eq =>
            eq.id === dragItem.id ? { ...eq, startU: newStartU } : eq
        );
        onUpdate({ ...rack, [viewSide === 'front' ? 'equipmentFront' : 'equipmentBack']: updatedEquipment });
    };

    const handleMouseUp = () => {
        if (dragItem?.isInvalid) {
            // Revert to original position
             const equipmentList = viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack;
             const updatedEquipment = equipmentList.map(eq =>
                eq.id === dragItem.id ? { ...eq, startU: dragItem.initialStartU } : eq
            );
            onUpdate({ ...rack, [viewSide === 'front' ? 'equipmentFront' : 'equipmentBack']: updatedEquipment });
        }
        setDragItem(null);
    };

    const addEquipmentToRack = (equipment: Omit<RackEquipmentItem, 'id'>) => {
        const newEquipment = { ...equipment, id: Date.now() };
        if (viewSide === 'front') {
            onUpdate({ ...rack, equipmentFront: [...rack.equipmentFront, newEquipment] });
        } else {
            onUpdate({ ...rack, equipmentBack: [...rack.equipmentBack, newEquipment] });
        }
    };

    const deleteEquipmentFromRack = (equipmentId: number) => {
        if (viewSide === 'front') {
            onUpdate({ ...rack, equipmentFront: rack.equipmentFront.filter(eq => eq.id !== equipmentId) });
        } else {
            onUpdate({ ...rack, equipmentBack: rack.equipmentBack.filter(eq => eq.id !== equipmentId) });
        }
    };
    
    const handleDeleteConfirm = () => { onDeleteRack(rack.id); setDeleteConfirmOpen(false); };

    const handleAiGenerate = async (prompt: string) => {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

        const responseSchema = {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING, description: 'Device name, e.g., "PSM1000 Transmitter P1".' },
                    sizeU: { type: Type.INTEGER, description: 'Size in rack units (U), e.g., 1 or 2.' },
                    startU: { type: Type.INTEGER, description: 'Starting U position (from top, 1-indexed).' },
                    color: { type: Type.STRING, description: `A hex color code for the device from this list: ${colors.join(', ')}.` },
                    slot: { type: Type.STRING, description: "MUST be 'full'. Do not use 'left' or 'right'." },
                    column: { type: Type.STRING, description: rack.type === 'double' ? "Required for double racks: 'left' or 'right'." : "Always 'left' for single racks." },
                },
                required: ['name', 'sizeU', 'startU', 'color', 'slot']
            }
        };
        
        if (rack.type === 'double' && responseSchema.items.required) { responseSchema.items.required.push('column'); }
        const existingEquipmentJSON = JSON.stringify(viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack, null, 2);

        const systemInstruction = `You are an expert audio and rack design engineer. Your task is to intelligently populate a rack with equipment based on a user's request, following professional best practices.

**Rack Specifications:**
- Total Height: ${rack.height}U
- Width Type: '${rack.type}'
- Current View: '${viewSide}' side
- Top of rack is U-position 1.

**Existing Equipment on this side:**
${existingEquipmentJSON}

**Core Instructions:**
1.  **Placement:** You MUST place new items in empty slots. Do not overlap with existing equipment.
2.  **Width Constraint:** All generated equipment MUST be full width. You MUST use 'full' for the 'slot' property. DO NOT create half-width items.
3.  **Grouping:** Group similar items together (e.g., all wireless receivers, all IEM transmitters).
4.  **Heat Management:** Place heavy, heat-generating items (power amps) towards the bottom. Leave 1U of empty space (a "Vent Panel") above hot devices.
5.  **Professional Rules:**
    *   For 2+ IEM systems, add a 1U antenna combiner.
    *   For 2+ wireless mic systems, add a 1U antenna distributor.
    *   Always ensure there's a 1U power conditioner if active electronics are present.
    *   Add a network switch if multiple network devices are added.

**Output Format:**
- You must return a JSON array of **only the new equipment items to add**. Strictly follow the JSON schema.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', contents: `User request: "${prompt}"`,
            config: { systemInstruction, responseMimeType: 'application/json', responseSchema }
        });
        
        const newEquipmentFromAI = JSON.parse(response.text.trim());
        if (!Array.isArray(newEquipmentFromAI)) throw new Error("AI response is not a valid array.");

        const equipmentList = viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack;
        
        const validatedNewItems = newEquipmentFromAI.map((item: any, index: number) => {
            if (isPositionOccupied({ startU: item.startU, sizeU: item.sizeU, slot: item.slot }, [...equipmentList, ...newEquipmentFromAI.slice(0, index)])) {
                throw new Error(`AI generated an item '${item.name}' that collides with existing or other new equipment.`);
            }
            if (item.startU < 1 || (item.startU + item.sizeU) > rack.height + 1) {
                throw new Error(`AI generated an item '${item.name}' that is outside the rack boundaries.`);
            }
             if (item.slot !== 'full') {
                throw new Error(`AI incorrectly generated a half-width item '${item.name}'. Only full-width items are allowed.`);
            }

            return {
                id: Date.now() + index, name: item.name || 'Untitled', sizeU: item.sizeU, startU: item.startU,
                color: item.color || '#6366f1', column: rack.type === 'single' ? 'left' : (item.column || 'left'),
                slot: 'full',
            } as RackEquipmentItem;
        });
        
        if (viewSide === 'front') { onUpdate({ ...rack, equipmentFront: [...rack.equipmentFront, ...validatedNewItems] }); } 
        else { onUpdate({ ...rack, equipmentBack: [...rack.equipmentBack, ...validatedNewItems] }); }
    };

    const renderColumn = (col: 'left' | 'right') => (
        <div className="flex shadow-inner rounded-md overflow-hidden">
            <RackRail height={rack.height} />
            <div className="relative bg-black/30" style={{ height: rack.height * uHeight, width: 250 }} onContextMenu={(e) => handleContextMenu(e, null)}>
                {(viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack)
                    .filter(eq => eq.column === col)
                    .map(eq => (
                        <RackEquipment
                            key={eq.id} equipment={eq} onMouseDown={handleMouseDown}
                            isDragging={dragItem?.id === eq.id}
                            isInvalidDrop={dragItem?.id === eq.id && dragItem.isInvalid}
                            onDelete={() => deleteEquipmentFromRack(eq.id)}
                            onCopy={() => handleCopyItem(eq)}
                            onContextMenu={(e) => handleContextMenu(e, eq)}
                        />
                    ))}
            </div>
            <RackRail height={rack.height} />
        </div>
    );
    
    const calculateEquipmentStats = (equipmentList: RackEquipmentItem[]) => equipmentList.reduce((acc, item) => {
        const specs = getEquipmentSpecs(item.name); acc.weight += specs.weight; acc.power += specs.power; return acc;
    }, { weight: 0, power: 0 });

    const frontStats = calculateEquipmentStats(rack.equipmentFront); const backStats = calculateEquipmentStats(rack.equipmentBack);
    const chassisWeight = getRackChassisWeight(rack); const totalWeight = chassisWeight + frontStats.weight + backStats.weight;
    const totalPower = frontStats.power + backStats.power;

    return (
        <div className="bg-component rounded-xl shadow-xl overflow-hidden">
            <div className="flex justify-between items-center mb-6 gap-6 p-4 md:p-6 border-b border-component">
                <h3 className="text-xl font-bold text-primary truncate" title={rack.name}>{rack.name}</h3>
                <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="flex items-center bg-inner-component rounded-lg p-1 space-x-1">
                        <button onClick={() => setViewSide('front')} className={`px-3 py-1 text-sm font-semibold rounded-md transition-all ${viewSide === 'front' ? 'bg-component shadow text-primary' : 'text-secondary hover:bg-component/50'}`}>Front</button>
                        <button onClick={() => setViewSide('back')} className={`px-3 py-1 text-sm font-semibold rounded-md transition-all ${viewSide === 'back' ? 'bg-component shadow text-primary' : 'text-secondary hover:bg-component/50'}`}>Back</button>
                    </div>
                    <div className="w-px h-6 bg-border-medium"></div>
                    <div className="flex items-center gap-2">
                         <button onClick={() => setAiModalOpen(true)} className="p-2 rounded-full text-secondary hover:bg-purple-600 hover:text-white transition-colors" title="Generate Equipment with AI"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v2.155l1.446-.834a1 1 0 011.108 1.664l-1.446.834V10a1 1 0 11-2 0V7.82l-1.446-.834a1 1 0 01-1.108-1.664L9 5.155V4a1 1 0 011-1zm-4.133 9.397a1 1 0 011.108-1.664l1.446.834V10a1 1 0 112 0v2.155l1.446-.834a1 1 0 111.108 1.664l-1.446.834V16a1 1 0 11-2 0v-2.18l-1.446.834a1 1 0 01-1.108-1.664L8.867 12.3S7.42 13.134 5.867 12.3zM16 5a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM1 5a1 1 0 011-1h2a1 1 0 110 2H2a1 1 0 01-1-1zM16 15a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM1 15a1 1 0 011-1h2a1 1 0 110 2H2a1 1 0 01-1-1z" clipRule="evenodd" /></svg></button>
                        <button onClick={() => setEquipModalOpen(true)} className="p-2 rounded-full text-secondary hover:bg-accent hover:text-white transition-colors" title={copiedItem ? "Paste Equipment" : "Add Equipment"}>
                          {copiedItem ? <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM5 11a1 1 0 00-1 1v2a1 1 0 001 1h1.586l3.707 3.707a1 1 0 001.414 0L15.414 15H17a1 1 0 001-1v-2a1 1 0 00-1-1H5z" /></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>}
                        </button>
                        <button onClick={() => setDeleteConfirmOpen(true)} className="p-2 rounded-full text-secondary hover:bg-red-500 hover:text-white transition-colors" title="Delete Rack"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                    </div>
                </div>
            </div>
             <div className="flex justify-around items-center mb-6 p-3 bg-inner-component rounded-lg text-center mx-4 md:mx-6">
                <div><div className="text-2xl font-bold text-accent">{totalWeight.toFixed(1)} kg</div><div className="text-xs text-secondary uppercase font-semibold">Total Weight</div></div>
                <div className="w-px h-10 bg-border-medium"></div>
                <div><div className="text-2xl font-bold text-accent">{totalPower} W</div><div className="text-xs text-secondary uppercase font-semibold">Est. Power Draw</div></div>
            </div>
            <div className="px-4 md:px-6 pb-16">
                 <div className="bg-[#262c3a] border-t-4 border-l-4 border-r-4 border-b-8 border-[#414856] rounded-lg shadow-2xl p-2 relative" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
                    <div className="absolute inset-0 border-4 border-gray-400 rounded-md pointer-events-none"></div><div className="absolute inset-2 border-2 border-gray-800 rounded-sm pointer-events-none"></div>
                    <div className="flex justify-center gap-2 relative z-0">{renderColumn('left')}{rack.type === 'double' && <div className="w-4 bg-[#262c3a]"></div>}{rack.type === 'double' && renderColumn('right')}</div>
                    <div className="absolute -bottom-12 left-4"><CasterWheel /></div><div className="absolute -bottom-12 right-4"><CasterWheel /></div>
                    {rack.type === 'double' && (<><div className="absolute -bottom-12" style={{left: `calc(50% - 70px)`}}><CasterWheel /></div><div className="absolute -bottom-12" style={{right: `calc(50% - 70px)`}}><CasterWheel /></div></>)}
                </div>
            </div>
             <AddEquipmentModal 
                isOpen={isEquipModalOpen} 
                onClose={() => setEquipModalOpen(false)} 
                onAddEquipment={addEquipmentToRack} 
                isDouble={rack.type === 'double'} 
                title={copiedItem ? "Paste Equipment" : "Add Equipment"} 
                colors={colors} 
                equipmentList={viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack}
                initialData={copiedItem}
            />
             <AiRackModal isOpen={isAiModalOpen} onClose={() => setAiModalOpen(false)} onGenerate={handleAiGenerate} rack={rack}/>
            <ConfirmationModal isOpen={isDeleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} onConfirm={handleDeleteConfirm} title="Confirm Deletion">Are you sure you want to permanently delete the rack named "<strong>{rack.name}</strong>"? This action cannot be undone.</ConfirmationModal>
            
            {contextMenu && (
                <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={closeContextMenu}>
                    {contextMenu.item ? (
                        <>
                            <ContextMenuItem onClick={() => { handleCopyItem(contextMenu.item!); closeContextMenu(); }}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                <span>Copy Item</span>
                            </ContextMenuItem>
                            <ContextMenuItem 
                                onClick={() => { deleteEquipmentFromRack(contextMenu.item!.id); closeContextMenu(); }}
                                className="!text-red-500 hover:!bg-red-600 hover:!text-white"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                <span>Delete Item</span>
                            </ContextMenuItem>
                        </>
                    ) : (
                        <ContextMenuItem onClick={() => { handlePaste(); closeContextMenu(); }} disabled={!copiedItem}>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                            <span>Paste Item</span>
                        </ContextMenuItem>
                    )}
                </ContextMenu>
            )}
        </div>
    );
};


interface AddEquipmentModalProps {
    isOpen: boolean; onClose: () => void;
    onAddEquipment: (equipment: Omit<RackEquipmentItem, 'id'>) => void;
    isDouble: boolean; title: string; colors: string[];
    equipmentList: RackEquipmentItem[];
    initialData?: Omit<RackEquipmentItem, 'id' | 'startU'> | null;
}

const AddEquipmentModal: React.FC<AddEquipmentModalProps> = ({ isOpen, onClose, onAddEquipment, isDouble, title, colors, equipmentList, initialData }) => {
    const [name, setName] = useState('New Device');
    const [sizeU, setSizeU] = useState<number | string>('');
    const [startU, setStartU] = useState<number | string>('');
    const [color, setColor] = useState(colors[0] || '#6366f1');
    const [column, setColumn] = useState<'left' | 'right'>('left');
    const [slot, setSlot] = useState<'full' | 'left' | 'right'>('full');
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            // If there's initial data from a copied item, populate the form
            if (initialData) {
                setName(initialData.name);
                setSizeU(initialData.sizeU);
                setColor(initialData.color);
                setColumn(initialData.column);
                setSlot(initialData.slot);
                setStartU('');
            } else {
                // Otherwise, reset to default for a new item
                setName('New Device');
                setSizeU('');
                setStartU('');
                setColor(colors[0] || '#6366f1');
                setColumn('left');
                setSlot('full');
            }
            setError('');
        }
    }, [isOpen, initialData, colors]);


    const presets = [
        { name: "Litton 16ch Panel (F)", sizeU: 2, slot: 'left' as const },
        { name: "Litton 8ch Panel (F)", sizeU: 2, slot: 'left' as const },
        { name: "1U Vent Panel", sizeU: 1, slot: 'full' as const },
        { name: "2U Rack Drawer", sizeU: 2, slot: 'full' as const },
    ];

    const handlePresetClick = (preset: typeof presets[0]) => {
        setName(preset.name); setSizeU(preset.sizeU); setSlot(preset.slot);
    };

    const handleAdd = () => {
        const finalSizeU = parseInt(String(sizeU), 10) || 1;
        const finalStartU = parseInt(String(startU), 10) || 1;
        const itemToAdd = { name, sizeU: finalSizeU, startU: finalStartU, color, column, slot };
        if (isPositionOccupied(itemToAdd, equipmentList)) {
            setError('This position is already occupied.');
            return;
        }
        onAddEquipment(itemToAdd);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-secondary mb-2">Presets</label>
                    <div className="flex flex-wrap gap-2">
                        {presets.map(p => <Button key={p.name} onClick={() => handlePresetClick(p)} className="text-xs py-1">{p.name}</Button>)}
                    </div>
                </div>
                <Input label="Device Name" value={name} onChange={e => setName(e.target.value)} />
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Size (U)" type="number" min="1" step="1" value={sizeU} onChange={e => setSizeU(e.target.value)} />
                    <Input label="Starting U" type="number" min="1" step="1" value={startU} onChange={e => setStartU(e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-secondary mb-1">Width</label>
                    <select value={slot} onChange={e => setSlot(e.target.value as 'full' | 'left' | 'right')} className="w-full input-field">
                        <option value="full">Full Width</option><option value="left">Half-Width (Left)</option><option value="right">Half-Width (Right)</option>
                    </select>
                </div>
                {isDouble && (<div>
                    <label className="block text-sm font-medium text-secondary mb-1">Column</label>
                    <select value={column} onChange={e => setColumn(e.target.value as 'left' | 'right')} className="w-full input-field"><option value="left">Left</option><option value="right">Right</option></select>
                </div>)}
                <div>
                    <label className="block text-sm font-medium text-secondary mb-1">Color</label>
                    <div className="flex gap-2 flex-wrap">{colors.map(c => (<button key={c} onClick={() => setColor(c)} className={`w-8 h-8 rounded-full transition-transform transform hover:scale-110 ${color === c ? 'ring-2 ring-offset-2 ring-offset-component ring-accent' : ''}`} style={{ backgroundColor: c }}></button>))}</div>
                </div>
            </div>
            {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
            <div className="mt-6 text-right"><Button onClick={handleAdd}>{initialData ? 'Paste Item' : 'Add to Rack'}</Button></div>
        </Modal>
    );
};

export default Rack;