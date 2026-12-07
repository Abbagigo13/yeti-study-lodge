import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DurationPreset } from '../types/lodge';

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    subtitle: string;
    durationSeconds: DurationPreset;
    stakeSui: number;
  }) => void;
}

const PRESETS: { value: DurationPreset; label: string; hint: string }[] = [
  { value: 120, label: '2 minutes', hint: 'Quick test round' },
  { value: 1500, label: '25 minutes', hint: 'Standard focus round' },
  { value: 3000, label: '50 minutes', hint: 'Deep work block' },
];

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  open,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [duration, setDuration] = useState<DurationPreset>(120);
  const [stakeStr, setStakeStr] = useState('5');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const stake = Number(stakeStr);
    if (cleanTitle.length < 3) {
      setError('Please enter a room name of at least 3 characters.');
      return;
    }
    if (!Number.isFinite(stake) || stake < 0.5 || stake > 500) {
      setError('Deposit amount must be between 0.5 and 500 SUI.');
      return;
    }
    setError(null);
    onCreate({
      title: cleanTitle,
      subtitle:
        subtitle.trim() ||
        'Quiet study room · 20% early-exit share goes to finishers',
      durationSeconds: duration,
      stakeSui: Number(stake.toFixed(2)),
    });
    setTitle('');
    setSubtitle('');
    setDuration(120);
    setStakeStr('5');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16221D]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-room-title"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-md bg-[#FFFFFF] border border-[#E2DDD2] shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DDD2]">
          <h2 id="create-room-title" className="font-serif-editorial text-xl font-medium text-[#16221D]">
            Start a Study Room
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#52605A] hover:text-[#16221D] transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="room-title-input"
              className="block text-xs font-semibold text-[#16221D] mb-1.5"
            >
              Room Name
            </label>
            <input
              id="room-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunday Reading Hour"
              maxLength={48}
              className="w-full h-10 px-3 rounded-[4px] bg-[#F6F4EF] border border-[#E2DDD2] text-sm text-[#16221D] placeholder:text-[#52605A]/60 focus:outline-none focus:border-[#1F4E3D]"
            />
          </div>

          <div>
            <label
              htmlFor="room-subtitle-input"
              className="block text-xs font-semibold text-[#16221D] mb-1.5"
            >
              What are you working on? (Optional)
            </label>
            <input
              id="room-subtitle-input"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Finish two chapters with no phone"
              maxLength={64}
              className="w-full h-10 px-3 rounded-[4px] bg-[#F6F4EF] border border-[#E2DDD2] text-sm text-[#16221D] placeholder:text-[#52605A]/60 focus:outline-none focus:border-[#1F4E3D]"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#16221D] mb-1.5">
              Session Length
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((preset) => {
                const selected = duration === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setDuration(preset.value)}
                    className={`p-3 rounded-[4px] border text-left transition-colors ${
                      selected
                        ? 'bg-[#EFECE4] border-[#1F4E3D] text-[#16221D]'
                        : 'bg-[#FFFFFF] border-[#E2DDD2] text-[#52605A] hover:text-[#16221D]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{preset.label}</div>
                    <div className="text-[11px] text-[#52605A] mt-0.5">{preset.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="room-stake-input"
              className="flex items-center justify-between text-xs font-semibold text-[#16221D] mb-1.5"
            >
              <span>Deposit per Person (SUI)</span>
              <span className="font-normal text-[#52605A]">20% kept if leaving early</span>
            </label>
            <div className="relative">
              <input
                id="room-stake-input"
                type="number"
                step="0.5"
                min="0.5"
                max="500"
                value={stakeStr}
                onChange={(e) => setStakeStr(e.target.value)}
                className="w-full h-10 pl-3 pr-14 rounded-[4px] bg-[#F6F4EF] border border-[#E2DDD2] text-sm font-mono tabular-nums text-[#16221D] focus:outline-none focus:border-[#1F4E3D]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#52605A]">
                SUI
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#B45309] bg-[#B45309]/10 border border-[#B45309]/25 rounded-[4px] px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2DDD2]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium text-[#52605A] hover:text-[#16221D] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-[4px] bg-[#1F4E3D] hover:bg-[#173D2F] text-[#FFFFFF] text-xs font-medium transition-colors"
            >
              Open Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
