import React from 'react';

interface StatusBadgeProps {
  label: string;
  badgeClass: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, badgeClass }) => {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
    >
      {label}
    </span>
  );
};
