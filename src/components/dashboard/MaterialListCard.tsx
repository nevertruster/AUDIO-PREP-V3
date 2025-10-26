import React, { useState, useRef } from 'react';
import useStore from '../../store/useStore';
import Card from '../common/Card';
import Button from '../common/Button';

const MaterialListCard: React.FC = () => {
    const { materialListPdf, setMaterialListPdf, isCurrentUserAdmin, addToast } = useStore();
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && file.type === 'application/pdf') {
            const reader = new FileReader();
            reader.onload = (e) => {
                const url = e.target?.result as string;
                setMaterialListPdf({ name: file.name, url, type: 'pdf' });
                addToast('Material list uploaded successfully!', 'success');
            };
            reader.readAsDataURL(file);
        } else {
            addToast('Please select a valid PDF file.', 'error');
        }
    };

    const handleDelete = () => {
        setMaterialListPdf(null);
        addToast('Material list removed.', 'info');
    };

    return (
        <Card>
            <h2 className="text-xl font-bold mb-4 text-primary">Material List</h2>
            {materialListPdf ? (
                <div>
                    <p className="text-secondary mb-4">File: <span className="font-bold text-accent">{materialListPdf.name}</span></p>
                    <div className="flex gap-2">
                        <Button onClick={() => setIsViewerOpen(!isViewerOpen)}>
                            {isViewerOpen ? 'Hide' : 'Show'} PDF
                        </Button>
                        {isCurrentUserAdmin && (
                            <Button onClick={handleDelete} className="!bg-red-600 hover:!bg-red-700">
                                Delete
                            </Button>
                        )}
                    </div>
                    {isViewerOpen && (
                        <div className="mt-4 border-t border-component pt-4">
                            <iframe src={materialListPdf.url} className="w-full h-[600px]" title="Material List Viewer"></iframe>
                        </div>
                    )}
                </div>
            ) : (
                <div>
                    <p className="text-secondary mb-4">No material list uploaded.</p>
                    {isCurrentUserAdmin && (
                        <>
                            <input
                                type="file"
                                accept="application/pdf"
                                ref={fileInputRef}
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                            <Button onClick={() => fileInputRef.current?.click()}>
                                Upload PDF
                            </Button>
                        </>
                    )}
                </div>
            )}
        </Card>
    );
};

export default MaterialListCard;
