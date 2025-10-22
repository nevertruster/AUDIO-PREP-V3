
import React, { memo } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const Input: React.FC<InputProps> = memo(({ label, name, ...props }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-secondary mb-1">{label}</label>
        <input id={name} name={name} {...props} className="w-full input-field" />
    </div>
));

export default Input;
