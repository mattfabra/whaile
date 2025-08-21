import React from 'react';

interface DynamicPlaceholderProps {
  inputValue: string;
  placeholder: string;
  className?: string;
}

export function DynamicPlaceholder({ inputValue, placeholder, className = '' }: DynamicPlaceholderProps) {
  // Don't show placeholder if input is empty or if placeholder is default
  if (!inputValue || placeholder === 'Digite seu comando: swap, staking, emprestar, tomar emprestado, seguro...') {
    return null;
  }

  // Calculate what part of the placeholder should be visible
  // This creates the "inline" effect where placeholder appears after user text
  const visiblePlaceholder = placeholder;
  
  return (
    <div 
      className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center ${className}`}
      style={{ zIndex: 1 }}
    >
      {/* Invisible span to match the width of user input */}
      <span className="invisible whitespace-pre">{inputValue}</span>
      {/* Visible placeholder part */}
      <span className="text-muted-foreground/40 whitespace-nowrap">
        {visiblePlaceholder}
      </span>
    </div>
  );
}