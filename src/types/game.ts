export const AngleTier = {
  PI: 'pi',
  PI_2: 'pi_2',
  PI_4: 'pi_4',
  PI_3: 'pi_3',
  PI_6: 'pi_6',
  PI_12: 'pi_12',
} as const;

export type AngleTier = (typeof AngleTier)[keyof typeof AngleTier];

export interface TrigoPoint {
  id: string;
  k12: number;
  rad: number;
  radLatex: string;
  cosLatex: string;
  sinLatex: string;
  cosVal: number;
  sinVal: number;
  tier: AngleTier;
  isStandardRemarkable: boolean;
}
export const TrigoPoint = {} as TrigoPoint;

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
}
export const Achievement = {} as Achievement;

export interface PlayerProgress {
  unlockedTiers: AngleTier[];
  tierMastery: Record<AngleTier, number>;
  extendedWindingUnlocked: boolean;
  game2Unlocked: boolean;
  game2EquationsUnlocked: boolean;
  game2Score: number;
  game3Unlocked: boolean;
  game3Score: number;
  /** Meilleur score en mode Défi Sprint 90s */
  bestSprintScore: number;
  /** Meilleure série en mode Défi Survie (3 vies) */
  bestSurvivalStreak: number;
  unlockedAchievements: string[];
  currentGlobalStreak: number;
  bestStreak: number;
  secondeMode: boolean;
}
export const PlayerProgress = {} as PlayerProgress;