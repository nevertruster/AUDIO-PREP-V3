
import React, { useState } from 'react';
import type { ProjectState, Units, RackEquipmentItem, BandStagePlot, DiagramShape, PdfExportOptions, Visuals } from '../../types';
import Card from '../common/Card';
import Button from '../common/Button';
import html2canvas from 'html2canvas';
import useStore from '../../store/useStore';
import ConfirmationModal from '../common/ConfirmationModal';
import Input from '../common/Input';
import Modal from '../common/Modal';

interface PdfExportOptions {
    details: boolean;
    equipment: boolean;
    racks: boolean;
    stageplot: boolean;
    channels: boolean;
    diagram: boolean;
    contacts: boolean;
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
      details: true, equipment: true, racks: true, stageplot: true, channels: true, diagram: true, contacts: true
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

  const handleGenerateReport = async () => {
    if (!activeProject) return;
    const { eventData, equipment, racks, stageplotState, diagramState, contacts } = activeProject.data;

    addToast('Generating PDF... This may take a moment.', 'info');

    const getContrastingTextColor = (hex: string): string => {
        if (hex.startsWith('#')) hex = hex.slice(1);
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
        return yiq >= 140 ? '#111827' : '#FFFFFF';
    };

    // 1. Generate Stage Plot Images First
    const stagePlotImages: { [key: number]: string } = {};
    if (pdfOptions.stageplot && stageplotState.length > 0) {
        for (const band of stageplotState) {
            if (band.elements.length > 0) {
                const tempContainer = document.createElement('div');
                tempContainer.style.position = 'absolute';
                tempContainer.style.left = '-9999px';
                tempContainer.style.width = '1800px';
                tempContainer.style.height = '1000px';
                document.body.appendChild(tempContainer);

                const svgString = `<svg width="1800" height="1000" viewBox="0 0 1800 1000" xmlns="http://www.w3.org/2000/svg" style="font-family: sans-serif; background-color: #f9f9f9;">\n                    <defs><pattern id="grid-${band.id}" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="1"/></pattern></defs>\n                    <rect width="1800" height="1000" fill="url(#grid-${band.id})" />\n                    <rect width="1800" height="1000" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="2" />\n                    <text x="900" y="50" text-anchor="middle" fill="rgba(0,0,0,0.3)" font-size="30" font-weight="bold">BACK OF STAGE</text>\n                    <text x="900" y="950" text-anchor="middle" fill="rgba(0,0,0,0.3)" font-size="30" font-weight="bold">FRONT OF STAGE</text>\n                    ${band.elements.map(el => {
                        const shape = el.type === 'circle' ? 
                            `<circle cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" r="${el.width / 2}" fill="${el.color}" />` : 
                            `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="${el.color}" rx="5" />`;
                        const text = `<text x="${el.x + el.width / 2}" y="${el.y + el.height / 2}" dy=".3em" text-anchor="middle" fill="${getContrastingTextColor(el.color)}" font-size="${el.type.includes('subbox') ? 28 : 40}" font-weight="bold">${el.label}</text>`;
                        return `<g>${shape}${text}</g>`;
                    }).join('')}\n                </svg>`;
                tempContainer.innerHTML = svgString;
                
                try {
                    const canvas = await html2canvas(tempContainer.firstChild as HTMLElement, { useCORS: true, logging: false });
                    stagePlotImages[band.id] = canvas.toDataURL('image/png');
                } catch (e) {
                    console.error("html2canvas failed:", e);
                    addToast('Failed to capture stage plot image.', 'error');
                } finally {
                    document.body.removeChild(tempContainer);
                }
            }
        }
    }

    // 2. Build the final HTML string
    let reportHtml = `<html><head><title>Concert Report: ${eventData.name}</title><style>\n        @import url('https://rsms.me/inter/inter.css');\n        body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #333; margin: 0; }\n        @page { size: A4 portrait; margin: 20mm; }\n        @page landscape { size: A4 landscape; margin: 15mm; }\n        .page { page-break-before: always; padding-top: 20mm; }\n        .page.landscape-page { page: landscape; }\n        .page:first-of-type { page-break-before: avoid; }\n        h1, h2, h3, h4 { color: #2E3440; padding-bottom: 5px; margin-top: 0; }\n        h1 { font-size: 28px; text-align: center; border-bottom: 2px solid #81A1C1; margin-bottom: 1rem; }\n        h2 { font-size: 22px; margin-top: 25px; border-bottom: 1px solid #E5E7EB; }\n        h3 { font-size: 16px; margin-top: 20px; }\n        h4 { font-size: 12px; margin-top: 15px; font-style: italic; color: #4C566A; }\n        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 9px; page-break-inside: auto; }\n        tr { page-break-inside: avoid; page-break-after: auto; }\n        th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }\n        th { background-color: #f2f2f2; font-weight: bold; -webkit-print-color-adjust: exact; color-adjust: exact; }\n        tr:nth-child(even) { background-color: #f9f9f9; -webkit-print-color-adjust: exact; color-adjust: exact; }\n        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }\n        .grid-item { background-color: #f9f9f9; padding: 10px; border-radius: 5px; border: 1px solid #eee; page-break-inside: avoid;}\n        svg { background-color: #f9f9f9; border: 1px solid #ddd; }\n      </style></head><body><div class="page"><h1>Live Concert Report</h1>`;

    if (pdfOptions.details) {
        reportHtml += `<h2>Event Details</h2><div class="grid">\n            <div class="grid-item"><strong>Event Name:</strong> ${eventData.name}</div>\n            <div class="grid-item"><strong>Location:</strong> ${eventData.location}</div>\n            <div class="grid-item"><strong>Team Lead:</strong> ${eventData.teamLead}</div>\n            <div class="grid-item"><strong>Prod Manager:</strong> ${eventData.prodManager}</div>\n            <div class="grid-item"><strong>Billing Company:</strong> ${eventData.billingCompany || ''}</div>\n            <div class="grid-item"></div>\n            <div class="grid-item"><strong>Prep Date:</strong> ${eventData.prepDate}</div>\n            <div class="grid-item"><strong>Load-in Date:</strong> ${eventData.loadInDate}</div>\n            <div class="grid-item"><strong>Show Date:</strong> ${eventData.showDate}</div>\n          </div>`;
    }
    if (pdfOptions.contacts && contacts.length > 0) {
        reportHtml += `<h2>Project Contacts</h2>`;
        contacts.forEach(c => {
            reportHtml += `<div class="grid-item" style="margin-top: 10px; page-break-inside: avoid;"><strong>${c.name}</strong> (${c.role})<br/>Phone: ${c.phone}<br/>Email: ${c.email}</div>`;
        });
    }

    if (pdfOptions.equipment) {
        reportHtml += `<div class="page"><h2>Equipment List</h2>`;
        Object.entries(equipment).forEach(([mainCat, subCats]) => {
            const usedItemsInMainCat = Object.values(subCats).flat().filter(item => typeof item.units === 'number' ? item.units > 0 : Object.values(item.units as Units).some((u: number) => u > 0));
            if (usedItemsInMainCat.length > 0) {
                reportHtml += `<h3>${mainCat}</h3>`;
                Object.entries(subCats).forEach(([subCat, items]) => {
                    const usedItems = items.filter(item => typeof item.units === 'number' ? item.units > 0 : Object.values(item.units as Units).some((u: number) => u > 0));
                    if (usedItems.length > 0) {
                        const isCable = typeof usedItems[0].units === 'object';
                        reportHtml += `<h4>${subCat}</h4><table><thead><tr><th>Item</th>${isCable ? `<th>Total</th><th>PA</th><th>FOH</th><th>MON</th><th>ESC</th><th>REC</th><th>RF</th>` : `<th>Quantity</th>`}</tr></thead><tbody>`;
                        usedItems.forEach(item => {
                            reportHtml += `<tr><td>${item.name}</td>`;
                            if (isCable) {
                                const units = item.units as Units;
                                const total = Object.values(units).reduce((s, v) => s + v, 0);
                                reportHtml += `<td>${total}</td><td>${units.pa || 0}</td><td>${units.foh || 0}</td><td>${units.mon || 0}</td><td>${units.esc || 0}</td><td>${units.rec || 0}</td><td>${units.rf || 0}</td>`;
                            } else {
                                reportHtml += `<td>${item.units}</td>`;
                            }
                            reportHtml += `</tr>`;
                        });
                        reportHtml += `</tbody></table>`;
                    }
                });
            }
        });
        reportHtml += `</div>`;
    }

    if (pdfOptions.racks && racks.length > 0) {
        reportHtml += `<div class="page"><h2>Rack Layouts</h2>`;
        racks.forEach(rack => {
            reportHtml += `<div style="page-break-inside: avoid; margin-top: 20px;"><h3>${rack.name} (${rack.height}U, ${rack.type})</h3><div style="display: flex; gap: 20px;">`;
            ['front', 'back'].forEach(side => {
                const eqList = side === 'front' ? rack.equipmentFront : rack.equipmentBack;
                if (eqList.length > 0) {
                    reportHtml += `<div style="width: 45%;"><h4 style="margin-top: 0;">${side.charAt(0).toUpperCase() + side.slice(1)} View</h4><div style="position: relative; background: #f3f3f3; border: 1px solid #ccc; height: ${rack.height * 12}px; width: 100%;">`;
                    eqList.forEach(eq => {
                        reportHtml += `<div style="position: absolute; display: flex; align-items: center; justify-content: center; font-size: 7px; font-weight: bold; color: ${getContrastingTextColor(eq.color)}; background-color: ${eq.color}; border: 1px solid #333; box-sizing: border-box; top: ${(eq.startU - 1) * 12}px; height: ${eq.sizeU * 12}px; width: 100%; -webkit-print-color-adjust: exact; color-adjust: exact;">${eq.name}</div>`;
                    });
                    reportHtml += `</div></div>`;
                }
            });
            reportHtml += `</div></div>`;
        });
        reportHtml += `</div>`;
    }

    if (pdfOptions.stageplot && stageplotState.length > 0) {
        stageplotState.forEach(band => {
            if (band.elements.length > 0 && stagePlotImages[band.id]) {
                reportHtml += `<div class="page landscape-page">\n                    <h3>${band.name}: Stage Layout</h3>\n                    <div style="width: 100%; text-align: center;">\n                        <img src="${stagePlotImages[band.id]}" style="width: 100%; height: auto; border: 1px solid #ddd;" />\n                    </div>\n                </div>`;
            }
        });
    }

    if (pdfOptions.channels && stageplotState.length > 0) {
        stageplotState.forEach(band => {
            if (band.channels.some(c => c.instrument || c.micOrDi)) {
                reportHtml += `<div class="page"><h3>${band.name}: Channel List</h3><table><thead><tr><th>Ch</th><th>Instrument</th><th>Mic / DI</th><th>Subbox</th></tr></thead><tbody>\n                ${band.channels.filter(c => c.instrument || c.micOrDi).map(ch => {
                    const subbox = band.subboxes.find(s => s.id === ch.subboxId);
                    return `<tr><td>${band.patchConfig.count > 1 ? `P${ch.patch}-` : ''}${ch.id}</td><td>${ch.instrument}</td><td>${ch.micOrDi}</td><td>${subbox ? subbox.name : ''}</td></tr>`;
                }).join('')}\n                </tbody></table></div>`;
            }
        });
    }

    if (pdfOptions.diagram && diagramState.shapes.length > 0) {
        reportHtml += `<div class="page"><h2>Interconnection Diagram</h2><svg width="170mm" viewBox="0 0 800 600" style="font-family: sans-serif; background-color: #f9f9f9; border: 1px solid #ccc;">\n            <defs><marker id="arrow-pdf" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0, 10 3.5, 0 7" fill="#4C566A" /></marker><marker id="arrow-start-pdf" markerWidth="10" markerHeight="7" refX="1" refY="3.5" orient="auto"><polygon points="10 0, 0 3.5, 10 7" fill="#4C566A" /></marker></defs>\n            ${diagramState.arrows.map(arrow => {
                const from = diagramState.shapes.find(s=>s.id===arrow.from), to = diagramState.shapes.find(s=>s.id===arrow.to); if(!from||!to)return'';
                const getShapeCenter = (s: DiagramShape) => ({ x: s.x + s.width / 2, y: s.y + s.height / 2 });
                const fromC = getShapeCenter(from), toC = getShapeCenter(to), angle = Math.atan2(toC.y-fromC.y,toC.x-fromC.x);
                const getEdge = (s: DiagramShape, a: number) => { const c=getShapeCenter(s), hw=s.width/2, hh=s.height/2, tan=Math.tan(a); let x,y; if(Math.abs(tan)*hw<=hh){x=(Math.cos(a)>0?1:-1)*hw;y=x*tan;}else{y=(Math.sin(a)>0?1:-1)*hh;x=y/tan;} return {x:c.x+x,y:c.y+y}; };
                const start = getEdge(from,angle), end = getEdge(to,angle+Math.PI);
                const markerStart = (arrow.direction === 'backward' || arrow.direction === 'both') ? "url(#arrow-start-pdf)" : "";
                                const markerEnd = (arrow.direction === 'forward' || arrow.direction === 'both') ? "url(#arrow-pdf)" : "";
                return `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" stroke="#4C566A" stroke-width="2" marker-start="${markerStart}" marker-end="${markerEnd}"/>`;
            }).join('')}\n            ${diagramState.shapes.map(el => {
                const shape = el.type === 'circle' ? 
                    `<circle cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" r="${el.width / 2}" fill="${el.color}" />` : 
                    `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="${el.color}" rx="5" />`;
                const text = `<text x="${el.x + el.width / 2}" y="${el.y + el.height / 2}" dy=".3em" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${el.text}</text>`;
                return `<g>${shape}${text}</g>`;
            }).join('')}\n        </svg></div>`;
    }

    reportHtml += `</div></body></html>`;

    // 3. Open and print
    const reportWindow = window.open('', '_blank');
    if (reportWindow) {
      reportWindow.document.write(reportHtml);
      reportWindow.document.close();
      setTimeout(() => { reportWindow.focus(); reportWindow.print(); }, 500);
    }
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
          <span>${label}</span>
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
                        <PdfOptionCheckbox label="Event Details" checked={pdfOptions.details} onChange={() => handlePdfOptionChange('details')} />
                        <PdfOptionCheckbox label="Equipment List" checked={pdfOptions.equipment} onChange={() => handlePdfOptionChange('equipment')} />
                        <PdfOptionCheckbox label="Rack Layouts" checked={pdfOptions.racks} onChange={() => handlePdfOptionChange('racks')} />
                        <PdfOptionCheckbox label="Stage Plot" checked={pdfOptions.stageplot} onChange={() => handlePdfOptionChange('stageplot')} />
                        <PdfOptionCheckbox label="Channel List" checked={pdfOptions.channels} onChange={() => handlePdfOptionChange('channels')} />
                        <PdfOptionCheckbox label="Diagram Summary" checked={pdfOptions.diagram} onChange={() => handlePdfOptionChange('diagram')} />
                        <PdfOptionCheckbox label="Contacts" checked={pdfOptions.contacts} onChange={() => handlePdfOptionChange('contacts')} />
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
