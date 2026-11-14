import React from 'react';
import {
  X,
  Trophy,
  Compass,
  Square,
  Clock,
  Crosshair,
  EyeOff,
  Flame,
  Zap,
  Target,
  GitFork,
  Sparkles,
  Lock,
} from 'lucide-react';
import { INITIAL_ACHIEVEMENTS } from '../data/achievementsData';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedIds: string[];
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Compass: <Compass className="h-5 w-5" />,
  Square: <Square className="h-5 w-5" />,
  Clock: <Clock className="h-5 w-5" />,
  Crosshair: <Crosshair className="h-5 w-5" />,
  EyeOff: <EyeOff className="h-5 w-5" />,
  Flame: <Flame className="h-5 w-5" />,
  Zap: <Zap className="h-5 w-5" />,
  Target: <Target className="h-5 w-5" />,
  GitFork: <GitFork className="h-5 w-5" />,
  Sparkles: <Sparkles className="h-5 w-5" />,
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  onClose,
  unlockedIds,
}) => {
  if (!isOpen) return null;

  const unlockedCount = unlockedIds.length;
  const totalCount = INITIAL_ACHIEVEMENTS.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        {/* En-tête */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Tableau des Succès</h2>
              <p className="text-xs font-medium text-slate-500">
                {unlockedCount} / {totalCount} débloqués
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Barre de progression globale */}
        <div className="bg-slate-100 h-2 w-full">
          <div
            className="bg-amber-500 h-full transition-all duration-300"
            style={{ width: `${(unlockedCount / totalCount) * 100}%` }}
          />
        </div>

        {/* Liste des badges */}
        <div className="overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {INITIAL_ACHIEVEMENTS.map((ach) => {
            const isUnlocked = unlockedIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3.5 rounded-xl border p-4 transition-all ${
                  isUnlocked
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50/60 opacity-65'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isUnlocked
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-slate-200 text-slate-400'
                  }`}
                >
                  {isUnlocked ? ICON_MAP[ach.icon] : <Lock className="h-4 w-4" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">{ach.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};