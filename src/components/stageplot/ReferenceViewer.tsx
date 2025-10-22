import React, { useState, useRef, useEffect } from 'react';

interface ReferenceViewerProps {
    file: {
        name: string;
        url: string;
        type: 'image' | 'pdf';
    };
    onClose: () => void;
}

const ReferenceViewer: React.FC<ReferenceViewerProps> = ({ file, onClose }) => {
    const [position, setPosition] = useState({ x: 50, y: 50 });
    const [size, setSize] = useState({ width: 300, height: 400 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [resizeStart, setResizeStart] = useState({ x: 0, y: 0 });
    const [initialSize, setInitialSize] = useState({ width: 0, height: 0 });
    const viewerRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.target === viewerRef.current || (e.target as HTMLElement).classList.contains('viewer-header')) {
            setIsDragging(true);
            setDragOffset({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    const handleResizeMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent dragging when resizing
        setIsResizing(true);
        setResizeStart({ x: e.clientX, y: e.clientY });
        setInitialSize({ width: size.width, height: size.height });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            setPosition({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
        } else if (isResizing) {
            const dx = e.clientX - resizeStart.x;
            const dy = e.clientY - resizeStart.y;
            setSize({
                width: Math.max(100, initialSize.width + dx),
                height: Math.max(100, initialSize.height + dy),
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsResizing(false);
    };

    useEffect(() => {
        document.addEventListener('mousemove', handleMouseMove as any); // Cast to any due to event type mismatch
        document.addEventListener('mouseup', handleMouseUp);
        return () => {
            document.removeEventListener('mousemove', handleMouseMove as any);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing, handleMouseMove, handleMouseUp]);

    return (
        <div
            ref={viewerRef}
            className="fixed bg-component rounded-lg shadow-xl border border-component z-50 flex flex-col"
            style={{
                left: position.x,
                top: position.y,
                width: size.width,
                height: size.height,
                cursor: isDragging ? 'grabbing' : 'grab',
            }}
            onMouseDown={handleMouseDown}
        >
            <div className="viewer-header flex justify-between items-center p-2 border-b border-component cursor-grab">
                <h4 className="text-sm font-bold text-primary truncate">{file.name}</h4>
                <button onClick={onClose} className="text-secondary hover:text-red-500">&times;</button>
            </div>
            <div className="flex-1 overflow-hidden p-2">
                {file.type === 'image' ? (
                    <img src={file.url} className="w-full h-full object-contain" />
                ) : (
                    <iframe src={file.url} className="w-full h-full" />
                )}
            </div>
            <div
                className="absolute bottom-0 right-0 w-4 h-4 bg-accent cursor-se-resize"
                onMouseDown={handleResizeMouseDown}
            ></div>
        </div>
    );
};

export default ReferenceViewer;