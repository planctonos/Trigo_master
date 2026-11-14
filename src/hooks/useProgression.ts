import { useState, useEffect, useCallback } from 'react';
import type { AngleTier, PlayerProgress } from '../types/game';
import { TIER_ORDER } from '../data/anglesData';

const STORAGE_KEY = 'trigo_spe_maths_progress_v1';
export const ANSWERS_TO_UNLOCK_NEXT = 8;

const DEFAULT_PROGRESS: PlayerProgress = {
  unlockedTiers: ['pi'],
  tierMastery: {
    pi: 0,
    pi_2: 0,
    pi_4: 0,
    pi_3: 0,
    pi_6: 0,
    pi_12: 0,
  },
  extendedWindingUnlocked: false,
  game2Unlocked: false,
  game2EquationsUnlocked: false,
  game2Score: 0,
  game3Unlocked: false,
  game3Score: 0,
  bestSprintScore: 0,
  bestSurvivalStreak: 0,
  unlockedAchievements: [],
  currentGlobalStreak: 0,
  bestStreak: 0,
  secondeMode: false,
};

export function useProgression() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_PROGRESS, ...JSON.parse(saved) };
    } catch {
      // Ignorer les erreurs de lecture du stockage local
    }
    return DEFAULT_PROGRESS;
  });

  const [recentAchievement, setRecentAchievement] = useState<string | null>(null);
  const [equationsSolvedCount, setEquationsSolvedCount] = useState<number>(0);
  const [windingSolvedCount, setWindingSolvedCount] = useState<number>(0);
  const [newlyUnlockedItems, setNewlyUnlockedItems] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignorer les erreurs d'écriture
    }
  }, [progress]);

  const markAsNewUnlock = (key: string) => {
    setNewlyUnlockedItems((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const dismissNewUnlock = useCallback((key: string) => {
    setNewlyUnlockedItems((prev) => prev.filter((item) => item !== key));
  }, []);

  const unlockAchievement = (currentList: string[], id: string): string[] => {
    if (!currentList.includes(id)) {
      setRecentAchievement(id);
      return [...currentList, id];
    }
    return currentList;
  };

  const recordAnswer = useCallback(
    (params: {
      isCorrect: boolean;
      game: 'game1' | 'game2_qcm' | 'game2_eq' | 'game3';
      tier?: AngleTier;
      helpLevelUsed: number;
      isExtendedWinding?: boolean;
    }) => {
      const { isCorrect, game, tier, helpLevelUsed, isExtendedWinding } = params;

      setProgress((prev) => {
        if (!isCorrect) {
          return {
            ...prev,
            currentGlobalStreak: 0,
          };
        }

        const nextStreak = prev.currentGlobalStreak + 1;
        const nextBest = Math.max(prev.bestStreak, nextStreak);
        let achievements = [...prev.unlockedAchievements];

        // Succès transversaux
        achievements = unlockAchievement(achievements, 'first_step');
        if (nextStreak >= 5) achievements = unlockAchievement(achievements, 'streak_5');
        if (nextStreak >= 15) achievements = unlockAchievement(achievements, 'streak_15');
        if (helpLevelUsed === 0) achievements = unlockAchievement(achievements, 'no_help_win');

        const nextState: PlayerProgress = {
          ...prev,
          currentGlobalStreak: nextStreak,
          bestStreak: nextBest,
        };

        // 1. Logique Mini-jeu 1 (Radians & Grand enroulement)
        if (game === 'game1' && tier) {
          const newCount = (prev.tierMastery[tier] || 0) + 1;
          nextState.tierMastery = { ...prev.tierMastery, [tier]: newCount };

          // Succès "Bobine de fil" : uniquement une fois le mode Grand enroulement débloqué et actif
          if (prev.extendedWindingUnlocked && isExtendedWinding) {
            setWindingSolvedCount((c) => {
              const updated = c + 1;
              if (updated >= 5) {
                setProgress((p) => ({
                  ...p,
                  unlockedAchievements: unlockAchievement(p.unlockedAchievements, 'winding_master'),
                }));
              }
              return updated;
            });
          }

          // Déblocage du palier suivant
          if (newCount >= ANSWERS_TO_UNLOCK_NEXT) {
            const currentIdx = TIER_ORDER.indexOf(tier);
            if (currentIdx >= 0 && currentIdx < TIER_ORDER.length - 1) {
              const nextTier = TIER_ORDER[currentIdx + 1];
              if (!prev.unlockedTiers.includes(nextTier)) {
                nextState.unlockedTiers = [...prev.unlockedTiers, nextTier];
                markAsNewUnlock(`tier_${nextTier}`);
              }
            }

            if (tier === 'pi_4') achievements = unlockAchievement(achievements, 'tier_pi4_master');
            if (tier === 'pi_6') {
              achievements = unlockAchievement(achievements, 'tier_pi6_master');
              if (!prev.game2Unlocked) {
                nextState.game2Unlocked = true;
                markAsNewUnlock('tab_game2');
                markAsNewUnlock('tab_game4');
              }
            }
            if (tier === 'pi_12') {
              achievements = unlockAchievement(achievements, 'tier_pi12_master');
              if (!prev.extendedWindingUnlocked) {
                nextState.extendedWindingUnlocked = true;
                markAsNewUnlock('extended_winding');
              }
            }
          }
        }

        // 2. Logique Mini-jeu 2A (QCM Valeurs remarquables)
        if (game === 'game2_qcm') {
          const newScore = prev.game2Score + 1;
          nextState.game2Score = newScore;
          if (newScore >= 10 && !prev.game2EquationsUnlocked) {
            nextState.game2EquationsUnlocked = true;
            markAsNewUnlock('game2_equations');
          }
          if (newScore >= 15) {
            achievements = unlockAchievement(achievements, 'values_explorer');
          }
        }

        // 3. Logique Mini-jeu 2B (Équations trigonométriques)
        if (game === 'game2_eq') {
          const newScore = prev.game2Score + 1;
          nextState.game2Score = newScore;
          setEquationsSolvedCount((c) => {
            const updated = c + 1;
            if (updated >= 3) {
              setProgress((p) => {
                if (!p.game3Unlocked) markAsNewUnlock('tab_game3');
                return { ...p, game3Unlocked: true };
              });
            }
            if (updated >= 5) {
              setProgress((p) => ({
                ...p,
                unlockedAchievements: unlockAchievement(p.unlockedAchievements, 'equation_solver'),
              }));
            }
            return updated;
          });
        }

        // 4. Logique Mini-jeu 3 (Formules d'angles associés)
        if (game === 'game3') {
          const newScore = prev.game3Score + 1;
          nextState.game3Score = newScore;
          if (newScore >= 10) {
            achievements = unlockAchievement(achievements, 'formula_master');
          }
        }

        nextState.unlockedAchievements = achievements;
        return nextState;
      });
    },
    []
  );

  // 5. Logique Mode Défi (Sprint 90s & Survie)
  const recordChallengeResult = useCallback(
    (params: {
      mode: 'sprint' | 'survival';
      score: number;
      correctCount: number;
      flashUnlocked: boolean;
    }) => {
      const { mode, score, correctCount, flashUnlocked } = params;
      setProgress((prev) => {
        let achievements = [...prev.unlockedAchievements];
        if (flashUnlocked) {
          achievements = unlockAchievement(achievements, 'trigo_flash');
        }
        if ((mode === 'sprint' && score >= 1500) || (mode === 'survival' && correctCount >= 15)) {
          achievements = unlockAchievement(achievements, 'challenge_champion');
        }
        return {
          ...prev,
          bestSprintScore:
            mode === 'sprint' ? Math.max(prev.bestSprintScore || 0, score) : prev.bestSprintScore || 0,
          bestSurvivalStreak:
            mode === 'survival'
              ? Math.max(prev.bestSurvivalStreak || 0, correctCount)
              : prev.bestSurvivalStreak || 0,
          unlockedAchievements: achievements,
        };
      });
    },
    []
  );

  const toggleSecondeMode = () => {
    setProgress((prev) => ({ ...prev, secondeMode: !prev.secondeMode }));
  };

  const resetProgress = () => {
    localStorage.removeItem(STORAGE_KEY);
    setProgress(DEFAULT_PROGRESS);
    setEquationsSolvedCount(0);
    setWindingSolvedCount(0);
    setNewlyUnlockedItems([]);
  };

  const clearRecentAchievement = () => setRecentAchievement(null);

  return {
    progress,
    recordAnswer,
    recordChallengeResult,
    toggleSecondeMode,
    resetProgress,
    recentAchievement,
    clearRecentAchievement,
    newlyUnlockedItems,
    dismissNewUnlock,
    equationsSolvedCount,
    windingSolvedCount,
  };
}