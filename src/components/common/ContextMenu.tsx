import React, { useEffect, useRef } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  children: React.ReactNode;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, onClose, children }) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            onClose();
        }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const menuStyle: React.CSSProperties = {
    top: y,
    left: x,
  };

  return (
    <div
      ref={menuRef}
      style={menuStyle}
      className="fixed z-50 bg-component rounded-md shadow-lg border border-border-medium p-2 min-w-[180px]"
    >
      <ul className="space-y-1">
        {children}
      </ul>
    </div>
  );
};

interface ContextMenuItemProps {
    onClick: () => void;
    children: React.ReactNode;
    className?: string;
    disabled?: boolean;
}

export const ContextMenuItem: React.FC<ContextMenuItemProps> = ({ onClick, children, className = '', disabled = false }) => (
    <li>
        <button
            onClick={onClick}
            disabled={disabled}
            className={`w-full text-left px-3 py-1.5 text-sm rounded-sm flex items-center gap-2 ${disabled ? 'text-secondary opacity-50 cursor-not-allowed' : 'text-primary hover:bg-accent hover:text-white'} transition-colors ${className}`}
        >
            {children}
        </button>
    </li>
);

export default ContextMenu;