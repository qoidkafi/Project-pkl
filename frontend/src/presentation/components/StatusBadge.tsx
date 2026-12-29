import React from 'react';

interface StatusBadgeProps {
  label: string;
  badgeClass: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, badgeClass }) => {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-medium leading-4 ring-1 ring-inset ${badgeClass}`}
    >
      {label}
    </span>
  );
};
