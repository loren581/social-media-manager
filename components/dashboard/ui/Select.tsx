import React, { useState, useRef, useEffect } from 'react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  id: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  containerClassName?: string;
  direction?: 'up' | 'down' | 'auto';
}

const Select: React.FC<SelectProps> = ({ label, id, options, value, onChange, containerClassName, direction = 'auto' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [opensUp, setOpensUp] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  const selectedLabel = options.find(opt => opt.value === value)?.label || 'Select an option';

  const handleToggle = () => {
    if (!isOpen) {
      if (direction === 'auto') {
        if (selectRef.current) {
          const rect = selectRef.current.getBoundingClientRect();
          const spaceBelow = window.innerHeight - rect.bottom;
          const listHeight = 240; // Corresponds to max-h-60
          setOpensUp(spaceBelow < listHeight && rect.top > listHeight);
        }
      } else {
        setOpensUp(direction === 'up');
      }
    }
    setIsOpen(!isOpen);
  };

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${containerClassName || ''}`} ref={selectRef}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
      <button type="button" onClick={handleToggle} className="relative w-full bg-gray-700 border border-gray-600 rounded-md pl-3 pr-10 py-2 text-left cursor-default focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 sm:text-sm text-gray-100">
        <span className="block truncate">{selectedLabel}</span>
        <span className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 011.08 1.04l-4.25 4.25a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd"/></svg>
        </span>
      </button>
      {isOpen && (
        <ul className={`absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-gray-700 py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm ${opensUp ? 'bottom-full mb-1' : 'top-full mt-1'}`}>
          {options.map((opt) => (
            <li key={opt.value} onClick={() => handleSelect(opt.value)} className="cursor-pointer select-none relative py-2 pl-3 pr-9 text-gray-100 hover:bg-gray-600">
              <span className="block truncate">{opt.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Select;

