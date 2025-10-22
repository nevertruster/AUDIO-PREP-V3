
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '' }) => (
    <div className={`bg-component p-6 rounded-lg shadow-xl border-t-4 border-accent ${className}`}>
        {children}
    </div>
);

export default Card;