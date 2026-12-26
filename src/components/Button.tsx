import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'danger';
}

const VARIANTS = {
  primary: 'border-accent bg-accent text-on-accent hover:brightness-90',
  outline: 'border-edge bg-transparent text-ink hover:bg-accent/10',
  danger: 'border-danger bg-danger text-surface hover:brightness-90',
};

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', className = '', type = 'button', ...rest }) => (
  <button
    {...rest}
    type={type}
    className={`h-12 min-w-24 shrink-0 rounded-xl border-2 px-5 text-[17px] font-bold ${VARIANTS[variant]} ${className}`}
  />
);
