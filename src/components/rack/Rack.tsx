import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import { GoogleGenAI, Type } from '@google/genai';
import useStore from '../../store/useStore';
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
    onPointerDown: (e: React.PointerEvent, equipment: RackEquipmentItem) => void;
    isDragging: boolean;
    isInvalidDrop: boolean;
    onDelete: () => void;
    onCopy: () => void;
    onContextMenu: (e: React.MouseEvent) => void;
}

const LittonConnector: React.FC<{ name: string; size: 'small' | 'large'; gender: 'M' | 'F' | null }> = ({ name, size, gender }) => {
    const pinCount = name.includes('16') ? 16 : 8;
    const pins = Array.from({ length: pinCount }, (_, i) => {
        const angle = (i / pinCount) * 2 * Math.PI;
        const radius = pinCount === 16 ? 12 : 8;
        const cx = 25 + radius * Math.cos(angle);
        const cy = 25 + radius * Math.sin(angle);
        return <circle key={i} cx={cx} cy={cy} r="1.5" fill="#a0aec0" />;
    });

    const svgSizeClass = size === 'small' ? 'w-8 h-8' : 'w-10 h-10';

    return (
        <div className="w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 50 50" className={svgSizeClass}>
                <circle cx="25" cy="25" r="22" fill="#2d3741" />
                <circle cx="25" cy="25" r="18" fill="#4a5568" stroke="#2d3741" strokeWidth="2" />
                {pins}
                <rect x="22" y="2.5" width="6" height="3" fill="#a0aec0" rx="1" />
                {gender && (
                    <text x="25" y="25" dy=".3em" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">
                        {gender}
                    </text>
                )}
            </svg>
        </div>
    );
};

const SchematicRackDevice: React.FC<{ item: RackEquipmentItem }> = ({ item }) => {
    const { brand, model, hasScreen, knobCount = 0, buttonCount = 0, hasVents, name } = item;

    const hasControls = knobCount > 0 || buttonCount > 0;

    return (
        <div className="w-full h-full p-1 flex items-center justify-between gap-1 text-gray-300 text-xs overflow-hidden bg-gray-700 bg-opacity-50" style={{backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'40\' height=\'40\' viewBox=\'0 0 40 40\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23374151\' fill-opacity=\'0.4\' fill-rule=\'evenodd\'%3E%3Cpath d=\'M0 40L40 0H20L0 20M40 40V20L20 40\'/%3E%3C/g%3E%3C/svg%3E")'}}>
            {/* Brand Logo */}
            <div className="font-bold -rotate-90 whitespace-nowrap origin-center">
                <span style={{ fontSize: '0.6rem' }}>{brand}</span>
            </div>

            {/* Main Content */}
            <div className="flex-grow h-full bg-black/20 rounded-sm flex items-center justify-between p-1 gap-2">
                {hasScreen && (
                    <div className="h-5/6 w-2/5 bg-blue-900/70 rounded-sm border border-blue-400/50 flex items-center justify-center text-blue-200 font-mono font-bold">
                        <span style={{ fontSize: '0.6rem' }}>{model}</span>
                    </div>
                )}

                {hasControls && (
                    <div className="flex flex-col items-center justify-center gap-1">
                        <div className="flex gap-1">
                            {[...Array(knobCount)].map((_, i) => (
                                <div key={`k-${i}`} className="w-2.5 h-2.5 bg-gray-400 rounded-full border border-gray-900 shadow-inner"></div>
                            ))}
                        </div>
                        <div className="flex gap-1">
                            {[...Array(buttonCount)].map((_, i) => (
                                <div key={`b-${i}`} className="w-1.5 h-1.5 bg-gray-500 rounded-sm shadow-sm"></div>
                            ))}
                        </div>
                    </div>
                )}

                {hasVents && (
                     <div className="w-full h-full flex flex-col justify-around p-2">
                        {[...Array(item.sizeU === 1 ? 3 : 7)].map((_, i) => (
                            <div key={`v-${i}`} className="h-px bg-gray-600/50 w-full"></div>
                        ))}
                    </div>
                )}
            </div>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-center text-white font-bold text-sm opacity-80 px-2 py-1 bg-black bg-opacity-50 rounded">{name}</span>
            </div>
        </div>
    );
};


const RackEquipment: React.FC<RackEquipmentProps> = ({ equipment, onPointerDown, isDragging, isInvalidDrop, onDelete, onCopy, onContextMenu }) => {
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

    const renderContent = () => {
        const lowerName = equipment.name.toLowerCase();

        // Handle Litton Panels specifically
        if (lowerName.includes('litton')) {
            const isDual = lowerName.includes('2x');
            const size = lowerName.includes('8ch') ? 'small' : 'large';
            const genderMatch = equipment.name.match(/\((M|F)\)/);
            const gender = genderMatch ? (genderMatch[1] as 'M' | 'F') : null;

            if (isDual) {
                return (
                    <div className="w-full h-full flex items-center justify-around">
                        <LittonConnector name={equipment.name} size={size} gender={gender} />
                        <LittonConnector name={equipment.name} size={size} gender={gender} />
                    </div>
                );
            } else {
                return <LittonConnector name={equipment.name} size={size} gender={gender} />;
            }
        }

        // Handle Drawers, Vents, Blanks
        if (lowerName.includes('drawer')) {
            return <div className="w-11/12 h-1/3 bg-gray-600 rounded-md flex items-center justify-center"><div className="w-1/4 h-2 bg-gray-500 rounded-full"></div></div>;
        }
        if (lowerName.includes('vent')) {
            return (
                <div className="w-full h-full flex flex-col justify-around p-2">
                    {[...Array(equipment.sizeU === 1 ? 3 : 7)].map((_, i) => (
                        <div key={`v-${i}`} className="h-px bg-gray-700 w-full"></div>
                    ))}
                </div>
            );
        }
        if (lowerName.includes('blank')) {
            return <span className="text-center">{equipment.name}</span>; // Just the dark panel background
        }

        // Handle all other schematic devices
        return <SchematicRackDevice item={equipment} />;
    };

    return (
        <div
            onPointerDown={(e) => onPointerDown(e, equipment)}
            onContextMenu={onContextMenu}
            className={`${baseClasses} ${isDragging ? draggingClasses : normalClasses} ${isInvalidDrop ? invalidClasses : ''}`}
            style={dynamicStyle}
        >
            <div className="absolute left-0 top-0 bottom-0 w-2 rounded-l-sm" style={{ backgroundColor: equipment.color }}></div>
            
            {renderContent()}
            
            <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                <button
                    onClick={(e) => { e.stopPropagation(); onCopy(); }}
                    className="text-white opacity-70 hover:opacity-100 hover:text-accent font-bold text-lg p-0 w-6 h-6 leading-none flex items-center justify-center bg-black/20 rounded-full transition-all"
                    aria-label={`Copy ${equipment.name}`}
                    title="Copy Item"
                >
                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                    </svg>
                </button>
                 <button
                    onClick={(e) => { e.stopPropagation(); onDelete(); }}
                    className="text-white opacity-70 hover:opacity-100 hover:text-red-400 font-bold text-lg p-0 w-6 h-6 leading-none flex items-center justify-center bg-black/20 rounded-full transition-all"
                    aria-label={`Delete ${equipment.name}`}
                     title="Delete Item"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                    </svg>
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

const isPositionOccupied = (rack: RackType, itemToPlace: Pick<RackEquipmentItem, 'startU' | 'sizeU' | 'slot' | 'column'>, equipmentList: RackEquipmentItem[], ignoreItemId?: number): boolean => {
    for (const existingItem of equipmentList) {
      if (existingItem.id === ignoreItemId) continue;

      // Check for vertical overlap
      const verticalOverlap =
        itemToPlace.startU < existingItem.startU + existingItem.sizeU &&
        itemToPlace.startU + itemToPlace.sizeU > existingItem.startU;

      if (verticalOverlap) {
        // If they are in different columns in a double rack, they can't collide
        if (rack.type === 'double' && itemToPlace.column !== existingItem.column) {
            continue;
        }

        // Now they are in the same column (or it's a single rack), check slots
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
    const rackRef = useRef<HTMLDivElement>(null);
    const { addToast } = useStore();
    const [isEditingName, setIsEditingName] = useState(false);
    const [rackName, setRackName] = useState(rack.name);
    const [viewSide, setViewSide] = useState<'front' | 'back'>('front');

    const handleNameChange = () => {
        setIsEditingName(false);
        onUpdate({ ...rack, name: rackName });
    };
    const [dragItem, setDragItem] = useState<{ id: number; initialY: number; initialStartU: number; isInvalid: boolean } | null>(null);
    const [isEquipModalOpen, setEquipModalOpen] = useState(false);
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [isAiModalOpen, setAiModalOpen] = useState(false);
    const [copiedItem, setCopiedItem] = useState<Omit<RackEquipmentItem, 'id' | 'startU'> | null>(null);
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: RackEquipmentItem | null } | null>(null);

    const handleSaveAsPng = async () => {
        const element = rackRef.current;
        if (!element) {
            addToast('Could not find rack element to save.', 'error');
            return;
        }

        addToast('Capturing rack image...', 'info');

        try {
            const canvas = await html2canvas(element, {
                logging: false,
                useCORS: true,
                backgroundColor: '#1f2937',
                scale: 2
            });
            const image = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = image;
            link.download = `${rack.name.replace(/ /g, '_')}_rack.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            addToast('Rack saved as PNG!', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to save rack as PNG.', 'error');
        }
    };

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


    const handlePointerDown = (e: React.PointerEvent, equipment: RackEquipmentItem) => {
        e.preventDefault();
        setDragItem({ id: equipment.id, initialY: e.clientY, initialStartU: equipment.startU, isInvalid: false });
    };

    const handlePointerMove = (e: React.PointerEvent) => {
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
            rack,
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

    const handlePointerUp = () => {
        if (!dragItem) return;

    const equipmentList = viewSide === 'front' ? rack.equipmentFront : rack.equipmentBack;
    const draggedItem = equipmentList.find(eq => eq.id === dragItem.id);

    if (dragItem.isInvalid || !draggedItem) {
        const revertedEquipment = equipmentList.map(eq =>
            eq.id === dragItem.id ? { ...eq, startU: dragItem.initialStartU } : eq
        );
        onUpdate({ ...rack, [viewSide === 'front' ? 'equipmentFront' : 'equipmentBack']: revertedEquipment });
        setDragItem(null);
        return;
    }

    // Find the item that the draggedItem is overlapping with
    const targetItem = equipmentList.find(item => {
        if (item.id === draggedItem.id) return false;

        const verticalOverlap =
            draggedItem.startU < item.startU + item.sizeU &&
            draggedItem.startU + draggedItem.sizeU > item.startU;

        if (!verticalOverlap) return false;

        if (rack.type === 'double' && draggedItem.column !== item.column) {
            return false;
        }

        const itemSlot = draggedItem.slot || 'full';
        const existingSlot = item.slot || 'full';

        return itemSlot === 'full' || existingSlot === 'full' || itemSlot === existingSlot;
    });

    if (targetItem) {
        // Attempt to swap
        const originalDraggedItem = equipmentList.find(eq => eq.id === draggedItem.id)!;
        const originalTargetItem = targetItem;

        // Create a temporary list without the two items to check for collisions with other items
        const otherItems = equipmentList.filter(item => item.id !== draggedItem.id && item.id !== targetItem.id);

        // Proposed new positions
        const newDraggedItem = { ...originalDraggedItem, startU: originalTargetItem.startU, slot: originalTargetItem.slot, column: originalTargetItem.column };
        const newTargetItem = { ...originalTargetItem, startU: originalDraggedItem.startU, slot: originalDraggedItem.slot, column: originalDraggedItem.column };

        // Check if the new positions are valid against the rest of the items
        const isDraggedValid = !isPositionOccupied(rack, newDraggedItem, otherItems);
        const isTargetValid = !isPositionOccupied(rack, newTargetItem, otherItems);

        if (isDraggedValid && isTargetValid) {
            const newEquipmentList = equipmentList.map(item => {
                if (item.id === draggedItem.id) return newDraggedItem;
                if (item.id === targetItem.id) return newTargetItem;
                return item;
            });
            onUpdate({ ...rack, [viewSide === 'front' ? 'equipmentFront' : 'equipmentBack']: newEquipmentList });
            addToast('Items swapped!', 'success');
        } else {
            // Revert dragged item to its original position
            const revertedEquipment = equipmentList.map(eq =>
                eq.id === dragItem.id ? { ...eq, startU: dragItem.initialStartU } : eq
            );
            onUpdate({ ...rack, [viewSide === 'front' ? 'equipmentFront' : 'equipmentBack']: revertedEquipment });
            addToast('Cannot swap, not enough space.', 'error');
        }
    } else {
        // Finalize the move
        onUpdate({ ...rack, [viewSide === 'front' ? 'equipmentFront' : 'equipmentBack']: equipmentList });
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
                            key={eq.id} equipment={eq} onPointerDown={handlePointerDown}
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
            <div className="p-4 md:p-6 border-b border-component">
                {isEditingName ? (
                    <Input
                        value={rackName}
                        onChange={(e) => setRackName(e.target.value)}
                        onBlur={handleNameChange}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleNameChange();
                            if (e.key === 'Escape') setIsEditingName(false);
                        }}
                        autoFocus
                        className="text-xl font-bold bg-inner-component"
                    />
                ) : (
                    <h3
                        className="text-xl font-bold text-primary break-words cursor-pointer"
                        title="Double-click to edit"
                        onDoubleClick={() => setIsEditingName(true)}
                    >
                        {rack.name}
                    </h3>
                )}
                <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center bg-inner-component rounded-lg p-1 space-x-1">
                        <button onClick={() => setViewSide('front')} className={`px-3 py-1 text-sm font-semibold rounded-md transition-all ${viewSide === 'front' ? 'bg-component shadow text-primary' : 'text-secondary hover:bg-component/50'}`}>Front</button>
                        <button onClick={() => setViewSide('back')} className={`px-3 py-1 text-sm font-semibold rounded-md transition-all ${viewSide === 'back' ? 'bg-component shadow text-primary' : 'text-secondary hover:bg-component/50'}`}>Back</button>
                    </div>
                    <div className="flex items-center gap-2">
                         <button onClick={handleSaveAsPng} className="p-2 rounded-full text-secondary hover:bg-green-600 hover:text-white transition-colors" title="Save Rack as PNG">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
                        </button>
                         <button onClick={() => setAiModalOpen(true)} className="p-2 rounded-full text-secondary hover:bg-purple-600 hover:text-white transition-colors" title="Generate Equipment with AI">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M10 2L5.5 7.5h9L10 2zM5 8v2h10V8H5zm-2 4h14v2H3v-2z"/>
                            </svg>
                        </button>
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
            <div className="px-4 md:px-6 pb-16 flex justify-center">
                 <div ref={rackRef} className="bg-[#262c3a] border-t-4 border-l-4 border-r-4 border-b-8 border-[#414856] rounded-lg shadow-2xl p-2 relative inline-block" style={{ touchAction: 'none' }} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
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
                rack={rack}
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
    rack: RackType;
    initialData?: Omit<RackEquipmentItem, 'id' | 'startU'> | null;
}

const AddEquipmentModal: React.FC<AddEquipmentModalProps> = ({ isOpen, onClose, onAddEquipment, isDouble, title, colors, equipmentList, rack, initialData }) => {
    const [name, setName] = useState('New Device');
    const [sizeU, setSizeU] = useState<number | string>('');
    const [startU, setStartU] = useState<number | string>('');
    const [color, setColor] = useState(colors[0] || '#6366f1');
    const [column, setColumn] = useState<'left' | 'right'>('left');
    const [slot, setSlot] = useState<'full' | 'left' | 'right'>('full');
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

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
        // Litton Panels
        { name: "Litton 8ch (M) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "Litton 8ch (F) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "Litton 16ch (M) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "Litton 16ch (F) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "2x Litton 8ch (M) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "2x Litton 8ch (F) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "2x Litton 16ch (M) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },
        { name: "2x Litton 16ch (F) (1/2)", sizeU: 2, slot: 'left' as const, brand: 'Utility', model: 'Litton' },

        // Wireless Mic Systems
        { name: "Shure AD4Q (4-ch Receiver)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'AD4Q', hasScreen: true, buttonCount: 6, knobCount: 4, hasVents: true },
        { name: "Shure AD4D (2-ch Receiver)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'AD4D', hasScreen: true, buttonCount: 6, knobCount: 2, hasVents: true },
        { name: "Shure ADX5D-RK (2-ch Receiver Frame)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'ADX5D-RK', hasVents: true, buttonCount: 2 },
        { name: "Shure ULXD4Q (4-ch Receiver)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'ULXD4Q', hasScreen: true, buttonCount: 6, knobCount: 4, hasVents: true },
        { name: "Shure ULXD4D (2-ch Receiver)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'ULXD4D', hasScreen: true, buttonCount: 6, knobCount: 2, hasVents: true },
        { name: "Sennheiser EM 6000 (2-ch Receiver)", sizeU: 1, slot: 'full' as const, brand: 'Sennheiser', model: 'EM 6000', hasScreen: true, buttonCount: 5, knobCount: 1, hasVents: true },
        { name: "Sennheiser EW-DX EM 4 (4-ch Receiver)", sizeU: 1, slot: 'full' as const, brand: 'Sennheiser', model: 'EW-DX', hasScreen: true, buttonCount: 4, knobCount: 4 },
        { name: "Lectrosonics DSQD (4-ch Receiver)", sizeU: 1, slot: 'left' as const, brand: 'Lectrosonics', model: 'DSQD', hasScreen: true, buttonCount: 6, knobCount: 4 },

        // IEM Systems
        { name: "Shure P10T (2-ch Transmitter)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'P10T', hasScreen: true, buttonCount: 4, knobCount: 1, hasVents: true },
        { name: "Sennheiser SR 2050 (2-ch Transmitter)", sizeU: 1, slot: 'full' as const, brand: 'Sennheiser', model: 'SR 2050', hasScreen: true, buttonCount: 5, knobCount: 1, hasVents: true },

        // RF Management
        { name: "Shure AD600 (Spectrum Manager)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'AD600', hasScreen: true, hasVents: true, buttonCount: 1, knobCount: 1 },
        { name: "Shure AD610 (ShowLink Access Point)", sizeU: 1, slot: 'left' as const, brand: 'Shure', model: 'AD610' },
        { name: "Shure PA821B (Antenna Combiner)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'PA821B', hasVents: true, buttonCount: 1 },
        { name: "Shure UA845UWB (Antenna Distribution)", sizeU: 1, slot: 'full' as const, brand: 'Shure', model: 'UA845UWB', hasVents: true, buttonCount: 1 },
        { name: "Sennheiser AC 41 (Antenna Combiner)", sizeU: 1, slot: 'full' as const, brand: 'Sennheiser', model: 'AC 41', hasVents: true },
        { name: "RF Venue DISTRO4", sizeU: 1, slot: 'full' as const, brand: 'RF Venue', model: 'DISTRO4', hasVents: true },
        { name: "Wisycom MTP40/41 (2ch IEM System)", sizeU: 1, slot: 'left' as const, brand: 'Wisycom', model: 'MTP40/41', hasScreen: true, knobCount: 2},

        // Digital Stageboxes
        { name: "DiGiCo SD-Rack", sizeU: 14, slot: 'full' as const, brand: 'DiGiCo', model: 'SD-Rack', hasVents: true },
        { name: "DiGiCo SD-MiNi Rack", sizeU: 4, slot: 'full' as const, brand: 'DiGiCo', model: 'SD-MiNi', hasVents: true },
        { name: "DiGiCo SD-Nano Rack", sizeU: 2, slot: 'full' as const, brand: 'DiGiCo', model: 'SD-Nano', hasVents: true },
        { name: "Yamaha Rio3224-D2", sizeU: 5, slot: 'full' as const, brand: 'Yamaha', model: 'Rio3224', hasVents: true },
        { name: "Yamaha Rio1608-D2", sizeU: 3, slot: 'full' as const, brand: 'Yamaha', model: 'Rio1608', hasVents: true },
        { name: "Yamaha Tio1608-D", sizeU: 2, slot: 'full' as const, brand: 'Yamaha', model: 'Tio1608', hasVents: true },

        // Power
        { name: "Furman PL-PRO DMC (Power Conditioner)", sizeU: 1, slot: 'full' as const, brand: 'Furman', model: 'PL-PRO', buttonCount: 2, hasVents: true },
        { name: "Furman PS-8RE III (Power Sequencer)", sizeU: 1, slot: 'full' as const, brand: 'Furman', model: 'PS-8RE', buttonCount: 1, hasVents: true },
        { name: "Middle Atlantic PD-915R (Power Strip)", sizeU: 1, slot: 'full' as const, brand: 'Middle Atlantic', model: 'PD-915R' },

        // Network
        { name: "Cisco SG350-10 (Switch)", sizeU: 1, slot: 'full' as const, brand: 'Cisco', model: 'SG350', hasVents: true },
        { name: "Luminex GigaCore 10 (Switch)", sizeU: 1, slot: 'full' as const, brand: 'Luminex', model: 'GigaCore', hasScreen: true, hasVents: true },
        { name: "Ubiquiti EdgeSwitch 10X", sizeU: 1, slot: 'full' as const, brand: 'Ubiquiti', model: 'EdgeSwitch', hasVents: true },
        { name: "Netgear GS108", sizeU: 1, slot: 'left' as const, brand: 'Netgear', model: 'GS108', hasVents: true },

        // System Processors & Converters
        { name: "Lake LM 44", sizeU: 1, slot: 'full' as const, brand: 'Lake', model: 'LM 44', hasScreen: true, buttonCount: 8, knobCount: 4 },
        { name: "Lake LM 26", sizeU: 1, slot: 'full' as const, brand: 'Lake', model: 'LM 26', hasScreen: true, buttonCount: 8, knobCount: 4 },
        { name: "Meyer Sound Galaxy 816", sizeU: 2, slot: 'full' as const, brand: 'Meyer Sound', model: 'Galaxy', hasScreen: true, hasVents: true },
        { name: "BSS BLU-100", sizeU: 1, slot: 'full' as const, brand: 'BSS', model: 'BLU-100', hasVents: true },
        { name: "L-Acoustics P1", sizeU: 1, slot: 'full' as const, brand: 'L-Acoustics', model: 'P1', hasScreen: true, knobCount: 1, hasVents: true },
        { name: "d&b DS10 Audio Network Bridge", sizeU: 1, slot: 'full' as const, brand: 'd&b', model: 'DS10', hasVents: true },
        { name: "XTA DP448", sizeU: 1, slot: 'full' as const, brand: 'XTA', model: 'DP448', hasScreen: true, buttonCount: 10, knobCount: 1 },
        { name: "DirectOut PRODIGY.MC", sizeU: 2, slot: 'full' as const, brand: 'DirectOut', model: 'PRODIGY', hasScreen: true, hasVents: true, knobCount: 1 },

        // Playback & Record
        { name: "Tascam SS-R250N Recorder", sizeU: 1, slot: 'full' as const, brand: 'Tascam', model: 'SS-R250N', hasScreen: true, buttonCount: 10, knobCount: 2 },
        { name: "Denon DN-300R MKII Recorder", sizeU: 1, slot: 'full' as const, brand: 'Denon', model: 'DN-300R', hasScreen: true, buttonCount: 8, knobCount: 2 },
        { name: "JoeCo BBR1-B Recorder", sizeU: 1, slot: 'full' as const, brand: 'JoeCo', model: 'BBR1-B', hasScreen: true, buttonCount: 10, knobCount: 1 },
        { name: "MOTU M4 (Interface)", sizeU: 1, slot: 'left' as const, brand: 'MOTU', model: 'M4', hasScreen: true, knobCount: 5 },

        // Outboard Gear
        { name: "Neve 1073 DPA (Preamp)", sizeU: 1, slot: 'full' as const, brand: 'Neve', model: '1073', knobCount: 4, buttonCount: 4 },
        { name: "Avalon VT-747SP (Comp/EQ)", sizeU: 2, slot: 'full' as const, brand: 'Avalon', model: 'VT-747sp', knobCount: 12, buttonCount: 4 },
        { name: "Lexicon PCM92 (Reverb)", sizeU: 1, slot: 'full' as const, brand: 'Lexicon', model: 'PCM92', hasScreen: true, knobCount: 5, buttonCount: 8 },
        { name: "TC Electronic M3000 (Reverb)", sizeU: 1, slot: 'full' as const, brand: 'TC Electronic', model: 'M3000', hasScreen: true, knobCount: 1, buttonCount: 10 },
        { name: "Bricasti M7 (Reverb)", sizeU: 1, slot: 'full' as const, brand: 'Bricasti', model: 'M7', hasScreen: true, knobCount: 1, buttonCount: 6 },
        { name: "Yamaha SPX2000 (FX)", sizeU: 1, slot: 'full' as const, brand: 'Yamaha', model: 'SPX2000', hasScreen: true, knobCount: 2, buttonCount: 8 },
        { name: "Empirical Labs Distressor EL8X", sizeU: 1, slot: 'full' as const, brand: 'Empirical Labs', model: 'Distressor', knobCount: 4, buttonCount: 8 },
        { name: "dbx 160A (Compressor)", sizeU: 1, slot: 'full' as const, brand: 'dbx', model: '160A', buttonCount: 5 },
        { name: "Tube-Tech CL 1B (Compressor)", sizeU: 2, slot: 'full' as const, brand: 'Tube-Tech', model: 'CL 1B', knobCount: 6 },
        { name: "Klark Teknik DN370 (Graphic EQ)", sizeU: 3, slot: 'full' as const, brand: 'Klark Teknik', model: 'DN370', hasVents: true },
        { name: "BSS Opal FCS-966 (Graphic EQ)", sizeU: 2, slot: 'full' as const, brand: 'BSS', model: 'FCS-966', hasVents: true },

        // Interfaces
        { name: "Focusrite RedNet A16R", sizeU: 1, slot: 'full' as const, brand: 'Focusrite', model: 'RedNet', hasVents: true },
        { name: "RME M-32 Pro AD", sizeU: 2, slot: 'full' as const, brand: 'RME', model: 'M-32', hasScreen: true, knobCount: 1, hasVents: true },
        { name: "Antelope Orion 32+ Gen4", sizeU: 1, slot: 'full' as const, brand: 'Antelope', model: 'Orion', hasScreen: true, knobCount: 1, buttonCount: 4 },

        // Utility
        { name: "1U Vent Panel", sizeU: 1, slot: 'full' as const, brand: 'Utility', model: 'Vent', hasVents: true },
        { name: "2U Vent Panel", sizeU: 2, slot: 'full' as const, brand: 'Utility', model: 'Vent', hasVents: true },
        { name: "1U Blank Panel", sizeU: 1, slot: 'full' as const, brand: 'Utility', model: 'Blank' },
        { name: "2U Blank Panel", sizeU: 2, slot: 'full' as const, brand: 'Utility', model: 'Blank' },
        { name: "48-ch XLR Patch Panel (3U)", sizeU: 3, slot: 'full' as const, brand: 'Utility', model: 'Patch' },
        { name: "64-ch XLR Patch Panel (4U)", sizeU: 4, slot: 'full' as const, brand: 'Utility', model: 'Patch' },
        { name: "2U Rack Drawer", sizeU: 2, slot: 'full' as const, brand: 'Utility', model: 'Drawer' },
        { name: "3U Rack Drawer", sizeU: 3, slot: 'full' as const, brand: 'Utility', model: 'Drawer' },
        { name: "4U Rack Drawer", sizeU: 4, slot: 'full' as const, brand: 'Utility', model: 'Drawer' },
    ];

    const handlePresetClick = (preset: typeof presets[0]) => {
        setName(preset.name); setSizeU(preset.sizeU); setSlot(preset.slot);
    };

    const handleAdd = () => {
        const finalSizeU = parseInt(String(sizeU), 10) || 1;
        const finalStartU = parseInt(String(startU), 10) || 1;
        const itemToAdd = { name, sizeU: finalSizeU, startU: finalStartU, color, column, slot };
        if (isPositionOccupied(rack, itemToAdd, equipmentList)) {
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
                    <Input
                        label="Search Presets"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="e.g., Shure, AD4Q, Litton..."
                    />
                    <label className="block text-sm font-medium text-secondary my-2">Presets</label>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1 bg-black/10 rounded-md">
                        {presets.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(p => <Button key={p.name} onClick={() => handlePresetClick(p)} className="text-xs py-1">{p.name}</Button>)}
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