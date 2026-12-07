import React from 'react';

interface YetiEmblemProps {
  className?: string;
}

/**
 * Calm editorial pine mark inspired by alpine cabin architecture.
 */
export const YetiEmblem: React.FC<YetiEmblemProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-[4px] bg-[#1F4E3D] text-[#FFFFFF] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
        <path
          d="M12 3.5L20 18.5H4L12 3.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M12 9.5L15.5 16H8.5L12 9.5Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

interface EqualizerBarsProps {
  active: boolean;
}

export const EqualizerBars: React.FC<EqualizerBarsProps> = ({ active }) => {
  return (
    <span className="inline-flex items-end gap-[2px] h-3.5 w-3.5 justify-center" aria-hidden="true">
      <span
        className={`w-[2px] rounded-[1px] transition-colors ${
          active ? 'bg-[#1F4E3D] h-full animate-eq-1' : 'bg-[#52605A]/50 h-1.5'
        }`}
      />
      <span
        className={`w-[2px] rounded-[1px] transition-colors ${
          active ? 'bg-[#1F4E3D] h-full animate-eq-2' : 'bg-[#52605A]/50 h-2.5'
        }`}
      />
      <span
        className={`w-[2px] rounded-[1px] transition-colors ${
          active ? 'bg-[#1F4E3D] h-full animate-eq-3' : 'bg-[#52605A]/50 h-1'
        }`}
      />
    </span>
  );
};
