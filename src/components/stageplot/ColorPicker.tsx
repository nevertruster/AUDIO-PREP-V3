import React from 'react';

interface ColorPickerProps {
    selectedColor: string;
    onColorChange: (color: string) => void
}

const ColorPicker: React.FC<ColorPickerProps> = ({ selectedColor, onColorChange }) => {
    const colors = ['#6b7280', '#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
    return (
        <div className="flex gap-2 p-2 rounded-md bg-inner-component mb-4">
            <span className="text-sm font-medium self-center text-secondary">Color:</span>
            {colors.map(c => (
                <button 
                    key={c} 
                    onMouseDown={(e) => { e.preventDefault(); onColorChange(c); }} 
                    className={`w-6 h-6 rounded-full transition-transform transform hover:scale-110 ${selectedColor === c ? 'ring-2 ring-offset-2 ring-inner-component ring-accent' : ''}`} 
                    style={{ backgroundColor: c }}
                ></button>
            ))}
        </div>
    );
};

export default ColorPicker;