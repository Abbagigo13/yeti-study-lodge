import React from 'react';
import { BookOpen, Clock, Compass } from 'lucide-react';
import { ViewTab } from '../types/lodge';

interface MobileBottomNavProps {
  activeView: ViewTab;
  onChangeView: (view: ViewTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onChangeView,
}) => {
  const items: { id: ViewTab; label: string; icon: React.ReactNode }[] = [
    { id: 'room', label: 'Study Room', icon: <Clock className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'how', label: 'How It Works', icon: <Compass className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'guide', label: 'Plain Guide', icon: <BookOpen className="w-4 h-4" strokeWidth={1.75} /> },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#F6F4EF]/95 backdrop-blur-sm border-t border-[#E2DDD2] grid grid-cols-3"
    >
      {items.map((item) => {
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeView(item.id)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              active ? 'text-[#1F4E3D]' : 'text-[#52605A] hover:text-[#16221D]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
