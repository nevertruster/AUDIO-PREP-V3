
import React, { useState } from 'react';
import type { BandStagePlot, StagePlotPatchConfig, StagePlotChannel, StagePlotSubboxDefinition } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import AddSubboxModal from './AddSubboxModal';

interface ChannelListProps {
    activeBand: BandStagePlot;
    updateActiveBand: (updatedBand: BandStagePlot) => void;
    onOpenAiModal: () => void;
}

const getContrastingTextColor = (hex: string): string => {
    if (hex.startsWith('#')) hex = hex.slice(1);
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq >= 128 ? '#111827' : '#FFFFFF';
};


const ChannelList: React.FC<ChannelListProps> = ({ activeBand, updateActiveBand, onOpenAiModal }) => {
    const [isSubboxModalOpen, setSubboxModalOpen] = useState(false);
    
    const handlePatchConfigChange = (key: keyof StagePlotPatchConfig, value: number) => {
        const newConfig = { ...activeBand.patchConfig, [key]: Number(value) as 32 | 48 | 64 | 1 | 2 };
        const totalChannels = newConfig.count * newConfig.size;
        
        const newChannels: StagePlotChannel[] = Array.from({ length: totalChannels }, (_, i) => {
            const patch = (Math.floor(i / newConfig.size) + 1) as 1 | 2;
            const idInPatch = (i % newConfig.size) + 1;
            const existingChannel = activeBand.channels.find(c => c.patch === patch && c.id === idInPatch);
            return existingChannel || { id: idInPatch, patch, instrument: '', micOrDi: '', subboxId: null };
        });

        updateActiveBand({ ...activeBand, patchConfig: newConfig, channels: newChannels });
    };

    const handleChannelChange = (patch: 1 | 2, id: number, field: 'instrument' | 'micOrDi' | 'subboxId', value: string | number | null) => {
        const newChannels = activeBand.channels.map(c => 
            c.patch === patch && c.id === id ? { ...c, [field]: value } : c
        );
        updateActiveBand({ ...activeBand, channels: newChannels });
    };

    const handleAddSubbox = (subbox: Omit<StagePlotSubboxDefinition, 'id'>) => {
        const newSubbox = { ...subbox, id: Date.now() };
        updateActiveBand({
            ...activeBand,
            subboxes: [...activeBand.subboxes, newSubbox],
        });
    };
    
    return (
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
                    <div className="flex items-center gap-2">
                         <Button onClick={onOpenAiModal} className="text-xs py-1 !bg-purple-600 hover:!bg-purple-500">
                           <span className="mr-1">✨</span> Generate w/ AI
                         </Button>
                         <Button onClick={() => setSubboxModalOpen(true)} className="text-xs py-1">Add Subbox</Button>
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
                    <thead className="bg-gray-100 sticky top-0">
                        <tr>
                            <th className="p-2 w-12">Ch</th>
                            <th className="p-2">Instrument</th>
                            <th className="p-2">Mic / DI</th>
                            <th className="p-2">Subbox</th>
                        </tr>
                    </thead>
                    <tbody>
                        {activeBand.channels.map(ch => {
                            const subbox = activeBand.subboxes.find(s => s.id === ch.subboxId);
                            const rowStyle = subbox ? { backgroundColor: subbox.color, color: getContrastingTextColor(subbox.color) } : {};
                            const patchTextStyle = subbox ? { color: getContrastingTextColor(subbox.color), opacity: 0.7 } : { color: '#9CA3AF' };

                            return (
                                <tr key={`${ch.patch}-${ch.id}`} className="border-b border-component transition-colors duration-200" style={rowStyle}>
                                    <td className="p-1 font-bold text-center">
                                        {activeBand.patchConfig.count > 1 && <span className="text-xs" style={patchTextStyle}>P{ch.patch}</span>}
                                        {ch.id}
                                    </td>
                                    <td className="p-1"><input type="text" value={ch.instrument} onChange={e => handleChannelChange(ch.patch, ch.id, 'instrument', e.target.value)} className="w-full bg-transparent focus:bg-white p-1 rounded-sm focus:text-black"/></td>
                                    <td className="p-1"><input type="text" value={ch.micOrDi} onChange={e => handleChannelChange(ch.patch, ch.id, 'micOrDi', e.target.value)} className="w-full bg-transparent focus:bg-white p-1 rounded-sm focus:text-black"/></td>
                                    <td className="p-1">
                                        <select value={ch.subboxId ?? ''} onChange={e => handleChannelChange(ch.patch, ch.id, 'subboxId', e.target.value ? Number(e.target.value) : null)} className="w-full bg-transparent focus:bg-white p-1 rounded-sm text-xs focus:text-black" style={subbox ? { color: getContrastingTextColor(subbox.color) } : {}}>
                                            <option value="" style={{color: '#111827'}}>None</option>
                                            {activeBand.subboxes.map(s => <option key={s.id} value={s.id} style={{color: '#111827'}}>{s.name}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <AddSubboxModal isOpen={isSubboxModalOpen} onClose={() => setSubboxModalOpen(false)} onAddSubbox={handleAddSubbox} title="Add Subbox" />
        </Card>
    );
};

export default ChannelList;
