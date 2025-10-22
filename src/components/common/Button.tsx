
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ children, className = '', ...props }) => (
    <button {...props} className={`px-4 py-2 button-primary rounded-md transition-all duration-200 ${className}`}>
        {children}
    </button>
);

export default Button;
