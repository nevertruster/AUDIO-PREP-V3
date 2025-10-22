import React from 'react';
import Modal from './Modal';
import Button from './Button';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: React.ReactNode;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, children }) => {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="text-secondary mb-6">
        {children}
      </div>
      <div className="flex justify-end gap-4">
        <Button onClick={onClose} className="!bg-gray-500 hover:!bg-gray-600">
          Cancel
        </Button>
        <Button onClick={onConfirm} className="!bg-red-600 hover:!bg-red-700">
          Confirm Deletion
        </Button>
      </div>
    </Modal>
  );
};

export default ConfirmationModal;