import React, { useState } from 'react';
import type { ProjectState, Units } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import useStore from '../../store/useStore';
import ConfirmationModal from '../common/ConfirmationModal';
import Input from '../common/Input';
import Modal from '../common/Modal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PdfExportOptions {
    dashboard: boolean;
    cabling: boolean;
    channels: boolean;
}

const SaveExportView: React.FC = () => {
    const {
        projects, activeProjectId, deleteProject,
        setEventData, setEquipment, setRacks, setAttachments, setContacts, diagramHistory, stageplotHistory,
        addToast, saveProjectAsTemplate
    } = useStore();
    const activeProject = projects.find(p => p.id === activeProjectId);

    const [file, setFile] = useState<File | null>(null);
    const [loadMessage, setLoadMessage] = useState('');
    const [isConfirmOpen, setConfirmOpen] = useState(false);
    const [isTemplateModalOpen, setTemplateModalOpen] = useState(false);
    const [templateName, setTemplateName] = useState('');
    const [pdfOptions, setPdfOptions] = useState<PdfExportOptions>({
        dashboard: true,
        cabling: true,
        channels: true,
    });

    const handlePdfOptionChange = (option: keyof PdfExportOptions) => {
        setPdfOptions(prev => ({ ...prev, [option]: !prev[option] }));
    };

    const handleDownloadBackup = () => {
        if (!activeProject) return;
        const projectData = activeProject.data;
        const dataStr = JSON.stringify(projectData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeProject.name.replace(/ /g, '_')}_project.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        addToast('Project backup downloaded!', 'success');
    };

    const handleGenerateReport = () => {
        if (!activeProject) {
            addToast('No active project to generate a report from.', 'error');
            return;
        }
        addToast('Generating PDF...', 'info');

        const doc = new jsPDF();
        const project = activeProject.data;
        let finalY = 20;

        doc.setFontSize(18);
        doc.text(`Live Concert Report: ${project.eventData.name}`, 14, finalY);
        finalY += 10;

        if (pdfOptions.dashboard) {
            doc.setFontSize(14);
            doc.text('Project Summary', 14, finalY);
            finalY += 8;

            const details = [
                ['Location', project.eventData.location],
                ['Team Lead', project.eventData.teamLead],
                ['Prod Manager', project.eventData.prodManager],
                ['Prep Date', project.eventData.prepDate],
                ['Load-in Date', project.eventData.loadInDate],
                ['Show Date', project.eventData.showDate],
                ['Access Code', activeProject.accessCode || 'N/A']
            ];
            autoTable(doc, {
                startY: finalY,
                body: details,
                theme: 'plain',
                styles: { cellPadding: 1 },
                columnStyles: { 0: { fontStyle: 'bold' } }
            });
            finalY = (doc as any).lastAutoTable.finalY + 10;

            if (project.contacts.length > 0) {
                if (finalY > 250) { doc.addPage(); finalY = 20; }
                doc.setFontSize(12);
                doc.text('Contacts', 14, finalY);
                autoTable(doc, {
                    startY: finalY + 2,
                    head: [['Name', 'Role', 'Phone', 'Email']],
                    body: project.contacts.map(c => [c.name, c.role, c.phone, c.email]),
                    theme: 'striped',
                    headStyles: { fillColor: [80, 80, 80] },
                });
                finalY = (doc as any).lastAutoTable.finalY + 10;
            }
            
            if (project.racks.length > 0) {
                if (finalY > 250) { doc.addPage(); finalY = 20; }
                doc.setFontSize(12);
                doc.text('Racks Summary', 14, finalY);
                autoTable(doc, {
                    startY: finalY + 2,
                    head: [['Name', 'Height', 'Type', 'Items']],
                    body: project.racks.map(r => [r.name, `${r.height}U`, r.type, r.equipmentFront.length + r.equipmentBack.length]),
                    theme: 'striped',
                    headStyles: { fillColor: [80, 80, 80] },
                });
                finalY = (doc as any).lastAutoTable.finalY + 10;
            }
        }

        if (pdfOptions.cabling && project.equipment.CABLES) {
            if (finalY > 20) { doc.addPage(); finalY = 20; }
            doc.setFontSize(14);
            doc.text('Cabling List', 14, finalY);
            finalY += 2;

            Object.entries(project.equipment.CABLES).forEach(([subCat, items]) => {
                const usedItems = items.filter(item => Object.values(item.units as Units).some((u: number) => u > 0));
                if (usedItems.length === 0) return;

                if (finalY > 260) { doc.addPage(); finalY = 20; }
                
                doc.setFontSize(12);
                doc.text(subCat, 14, finalY += 6);

                const head = [['Item', 'Total', 'PA', 'FOH', 'MON', 'ESC', 'REC', 'RF']];
                const body = usedItems.map(item => {
                    const units = item.units as Units;
                    const total = Object.values(units).reduce((s, v) => s + v, 0);
                    return [item.name, total, units.pa || 0, units.foh || 0, units.mon || 0, units.esc || 0, units.rec || 0, units.rf || 0];
                });

                autoTable(doc, {
                    startY: finalY + 2,
                    head: head,
                    body: body,
                    theme: 'striped',
                    headStyles: { fillColor: [41, 128, 185] },
                });
                finalY = (doc as any).lastAutoTable.finalY;
            });
            finalY += 10;
        }

        if (pdfOptions.channels) {
            project.stageplotState.forEach(band => {
                const usedChannels = band.channels.filter(c => c.instrument || c.micOrDi);
                if (usedChannels.length === 0) return;

                if (finalY > 250) { doc.addPage(); finalY = 20; }

                doc.setFontSize(14);
                doc.text(`Channel List: ${band.name}`, 14, finalY);
                finalY += 8;

                const head = [['Ch', 'Instrument', 'Mic / DI', 'Subbox']];
                const body = usedChannels.map(ch => {
                    const subbox = band.subboxes.find(s => s.id === ch.subboxId);
                    return [
                        band.patchConfig.count > 1 ? `P${ch.patch}-${ch.id}` : ch.id,
                        ch.instrument,
                        ch.micOrDi,
                        subbox ? subbox.name : '',
                    ];
                });

                autoTable(doc, {
                    startY: finalY,
                    head: head,
                    body: body,
                    theme: 'striped',
                    headStyles: { fillColor: [41, 128, 185] },
                });
                finalY = (doc as any).lastAutoTable.finalY + 10;
            });
        }

        doc.save(`${activeProject.name.replace(/ /g, '_')}_report.pdf`);
        addToast('PDF report generated!', 'success');
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) { setFile(e.target.files[0]); setLoadMessage(''); }
    };

    const handleLoadProject = () => {
        if (!file || !activeProject) { setLoadMessage('Please select a file first.'); return; }
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') throw new Error("File content is not readable.");
                const data: ProjectState = JSON.parse(text);
                if (data.eventData && data.equipment) {
                    setEventData(data.eventData);
                    setEquipment(data.equipment);
                    setRacks(data.racks || []);
                    setAttachments(data.attachments || []);
                    setContacts(data.contacts || []);
                    diagramHistory.resetState(data.diagramState || { shapes: [], arrows: [] });
                    stageplotHistory.resetState(data.stageplotState || []);
                    setLoadMessage('Project data loaded into current project!');
                    addToast('Project loaded successfully!', 'success');
                } else { throw new Error("Invalid project file structure."); }
            } catch (error) {
                const msg = error instanceof Error ? error.message : 'Could not parse file.';
                setLoadMessage(`Error: ${msg}`);
                addToast(`Error: ${msg}`, 'error');
            }
        };
        reader.onerror = () => { setLoadMessage('Error reading file.'); addToast('Error reading file.', 'error'); };
        reader.readAsText(file);
    };

    const handleDeleteCurrentProject = () => {
        if (activeProjectId) { deleteProject(activeProjectId); }
        setConfirmOpen(false);
    };

    const PdfOptionCheckbox: React.FC<{ label: string; checked: boolean; onChange: () => void; }> = ({ label, checked, onChange }) => (
        <label className="flex items-center space-x-2 cursor-pointer text-secondary hover:text-primary">
            <input type="checkbox" checked={checked} onChange={onChange} className="form-checkbox h-4 w-4 rounded text-accent focus:ring-accent" />
            <span>{label}</span>
        </label>
    );

    return (
        <div className="space-y-8">
            <Card>
                <h2 className="text-2xl font-bold mb-4 neon-accent">Save & Export</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    
                    <Card className="!bg-inner-component lg:col-span-1">
                        <h3 className="text-xl font-bold text-primary mb-2">Save & Backup</h3>
                        <p className="text-secondary mb-4">Your project is auto-saved. You can confirm or download a backup file.</p>
                         <div className="space-y-3">
                            <Button onClick={() => addToast('Project saved locally!', 'success')} className="w-full">Confirm Local Save</Button>
                            <Button onClick={handleDownloadBackup} className="w-full !bg-gray-600 hover:!bg-gray-700">Download Backup (.json)</Button>
                            <Button onClick={() => setTemplateModalOpen(true)} className="w-full !bg-blue-600 hover:!bg-blue-700">Save as Template</Button>
                        </div>
                    </Card>

                    <Card className="!bg-inner-component lg-col-span-2">
                        <h3 className="text-xl font-bold text-primary mb-2">Custom PDF Export</h3>
                        <p className="text-secondary mb-4">Select the sections you want to include in your PDF report.</p>
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            <PdfOptionCheckbox label="Dashboard" checked={pdfOptions.dashboard} onChange={() => handlePdfOptionChange('dashboard')} />
                            <PdfOptionCheckbox label="Cabling" checked={pdfOptions.cabling} onChange={() => handlePdfOptionChange('cabling')} />
                            <PdfOptionCheckbox label="Channel List" checked={pdfOptions.channels} onChange={() => handlePdfOptionChange('channels')} />
                        </div>
                        <Button onClick={handleGenerateReport}>Export .pdf</Button>
                    </Card>

                    <Card className="!bg-inner-component lg-col-span-3">
                        <h3 className="text-xl font-bold text-primary mb-2">Load Project from Backup</h3>
                        <p className="text-secondary mb-4">Upload a JSON project file to overwrite the data in this project. This action cannot be undone.</p>
                        <input type="file" accept=".json" onChange={handleFileChange} className="mb-2 block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-accent hover:file:bg-violet-100"/>
                        <Button onClick={handleLoadProject} disabled={!file}>Load and Overwrite Project</Button>
                        {loadMessage && <p className={`mt-2 text-sm ${loadMessage.startsWith('Error') ? 'text-red-500' : 'text-accent'}`}>{loadMessage}</p>}
                    </Card>
                </div>
            </Card>
            
            <Card className="border-red-500 !border-t-4">
                <h3 className="text-xl font-bold text-red-500 mb-2">Danger Zone</h3>
                <p className="text-secondary mb-4">This action will permanently delete this project and all its data. This cannot be undone.</p>
                <Button onClick={() => setConfirmOpen(true)} className="!bg-red-600 hover:!bg-red-700">Delete This Project</Button>
            </Card>

            <ConfirmationModal isOpen={isConfirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={handleDeleteCurrentProject} title="Confirm Project Deletion">
                Are you absolutely sure you want to delete the project "<strong>{activeProject?.name}</strong>"? This action cannot be undone.
            </ConfirmationModal>

            <Modal isOpen={isTemplateModalOpen} onClose={() => setTemplateModalOpen(false)} title="Save Project as Template">
                <div className="space-y-4">
                    <Input label="Template Name" name="templateName" value={templateName} onChange={e => setTemplateName(e.target.value)} />
                </div>
                <div className="mt-6 text-right">
                    <Button onClick={() => {
                        if (templateName) {
                            saveProjectAsTemplate(templateName);
                            setTemplateModalOpen(false);
                            setTemplateName('');
                        }
                    }}>Save</Button>
                </div>
            </Modal>
        </div>
    );
};

export default SaveExportView;