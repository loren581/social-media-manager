import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ children, className = '', title, description, actions }) => {
  return (
    <div className={`relative overflow-visible bg-gray-800/50 backdrop-blur-sm rounded-lg shadow-lg border border-gray-700 ${className}`}>
      {(title || description || actions) && (
        <div className="px-6 py-5 border-b border-gray-700 flex justify-between items-center">
          <div>
            {title && <h3 className="text-lg font-semibold leading-6 text-gray-100">{title}</h3>}
            {description && <p className="mt-1 text-sm text-gray-400">{description}</p>}
          </div>
          {actions && <div className="ml-4">{actions}</div>}
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
    </div>
  );
};

export default Card;

