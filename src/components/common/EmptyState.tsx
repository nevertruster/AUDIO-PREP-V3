import React from 'react';
import Button from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  message: string;
  actionText: string;
  onActionClick: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, message, actionText, onActionClick }) => {
  return (
    <div className="text-center py-16 px-6 bg-inner-component rounded-lg border-2 border-dashed border-component">
      <div className="mx-auto h-12 w-12 text-secondary opacity-70">{icon}</div>
      <h3 className="mt-4 text-lg font-semibold text-primary">{title}</h3>
      <p className="mt-2 text-sm text-secondary">{message}</p>
      <div className="mt-6">
        <Button onClick={onActionClick}>{actionText}</Button>
      </div>
    </div>
  );
};

export default EmptyState;
