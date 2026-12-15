import { useState, useEffect } from 'react';
import {
  Compass,
  Calculator,
  Sparkles,
  Zap,
  Trophy,
  Lock,
  Flame,
  RotateCcw,
  GraduationCap,
  X,
} from 'lucide-react';
import { useProgression } from './hooks/useProgression';
import { INITIAL_ACHIEVEMENTS } from './data/achievementsData';
import { UnlockPointer } from './components/UnlockPointer';
import { Game1Radians } from './components/games/Game1Radians';
import { Game2Values } from './components/games/Game2Values';
import { Game3Formulas } from './components/games/Game3Formulas';
import { Game4Challenge } from './components/games/Game4Challenge';
import { envoyerScore } from './tracker';

type ActiveTab = 'game1' | 'game2' | 'game3' | 'game4' | 'achievements';

const TAB_TO_APP_ID: Record<Exclude<ActiveTab, 'achievements'>, string> = {
  game1: 'trigo-1-angles',
  game2: 'trigo-2-valeurs',
  game3: 'trigo-3-associes',
  game4: 'trigo-4-defi',
};

function getInitialTab(): ActiveTab {
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (tab === 'game1' || tab === 'game2' || tab === 'game3' || tab === 'game4') {
    return tab;
  }
  return 'game1';
}

export function App() {
  const {
    progress,
    recordAnswer,
    recordChallengeResult,
    toggleSecondeMode,
    resetProgress,
    recentAchievement,
    clearRecentAchievement,
    newlyUnlockedItems,
    dismissNewUnlock,
  } = useProgression();

  const [activeTab, setActiveTab] = useState<ActiveTab>(getInitialTab);
  const [serie, setSerie] = useState({
    total: 0,
    points: 0,
    bonnes: 0,
    aides: 0,
    paliers: [] as string[],
    enroulementEtendu: false,
  });

  // Activation automatique du mode Seconde si demandé par l'URL (?mode=seconde)
  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get('mode');
    if (mode === 'seconde' && !progress.secondeMode) {
      toggleSecondeMode();
    }
  }, []);

  const construireDetails = (extra: Record<string, unknown> = {}) => ({
    onglet: activeTab,
    mode_seconde: progress.secondeMode,
    paliers_debloques: progress.unlockedTiers,
    maitrise_paliers: progress.tierMastery,
    enroulement_etendu: progress.extendedWindingUnlocked,
    equations_debloquees: progress.game2EquationsUnlocked,
    record_serie: progress.bestStreak,
    succes_count: progress.unlockedAchievements.length,
    succes_ids: progress.unlockedAchievements,
    ...extra,
  });

  const suivreReponse = (
    tab: Exclude<ActiveTab, 'achievements'>,
    isCorrect: boolean,
    helpLevel = 1,
    tier?: string,
    isExtendedWinding?: boolean
  ) => {
    const coeffAide = helpLevel <= 1 ? 1 : helpLevel === 2 ? 0.7 : 0.4;
    const pointsQuestion = isCorrect ? coeffAide : 0;

    const total = serie.total + 1;
    const points = serie.points + pointsQuestion;
    const bonnes = serie.bonnes + (isCorrect ? 1 : 0);
    const aides = serie.aides + (helpLevel > 1 ? 1 : 0);
    const paliers = tier && !serie.paliers.includes(tier)
      ? [...serie.paliers, tier]
      : serie.paliers;
    const enroulementEtendu = serie.enroulementEtendu || Boolean(isExtendedWinding);

    if (total >= 5) {
      const scorePondere = Math.round((points / 5) * 100);
      envoyerScore(
        TAB_TO_APP_ID[tab],
        scorePondere,
        0,
        construireDetails({
          bonnes_brutes: `${bonnes}/5`,
          aides_utilisees: aides,
          paliers_travailles: paliers,
          enroulement_teste: enroulementEtendu,
        })
      );
      setSerie({ total: 0, points: 0, bonnes: 0, aides: 0, paliers: [], enroulementEtendu: false });
    } else {
      setSerie({ total, points, bonnes, aides, paliers, enroulementEtendu });
    }
  };

  const handleFinishChallenge = (...args: Parameters<typeof recordChallengeResult>) => {
    recordChallengeResult(...args);
    const resultatDefi = (args[0] ?? {}) as Record<string, unknown>;
    const scoreDefi = typeof resultatDefi.score === 'number'
      ? Math.min(100, resultatDefi.score * 10)
      : 80;

    envoyerScore(
      TAB_TO_APP_ID.game4,
      scoreDefi,
      typeof resultatDefi.duration === 'number' ? resultatDefi.duration : 90,
      construireDetails({
        type_session: 'fin_defi',
        resultat_defi: resultatDefi,
      })
    );
  };

  const unlockedAchievementObj = recentAchievement
    ? INITIAL_ACHIEVEMENTS.find((a) => a.id === recentAchievement)
    : null;

  useEffect(() => {
    if (!recentAchievement) return;
    const timer = setTimeout(() => {
      clearRecentAchievement();
    }, 5000);
    return () => clearTimeout(timer);
  }, [recentAchievement, clearRecentAchievement]);

  const handleReset = () => {
    if (
      window.confirm(
        'Veux-tu vraiment réinitialiser toute ta progression, tes records et tes succès ?'
      )
    ) {
      resetProgress();
      setActiveTab('game1');
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-slate-50 text-slate-900 flex flex-col">
      <header className="shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                Trigo Master <span className="text-indigo-600">1re Spé</span>
              </h1>
              <span className="hidden sm:inline text-xs font-medium text-slate-400">
                • Cercle trigonométrique & automatismes
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              title="Série de bonnes réponses consécutives (record personnel)"
              className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800"
            >
              <Flame className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
              <span>{progress.currentGlobalStreak}</span>
              <span className="text-amber-600/80 font-normal">
                (Max : {progress.bestStreak})
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                toggleSecondeMode();
                if (!progress.secondeMode && activeTab === 'game3') {
                  setActiveTab('game1');
                }
              }}
              title="Restreint l'entraînement au demi-cercle [0 ; π] au programme de Seconde"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all ${
                progress.secondeMode
                  ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              {progress.secondeMode ? 'Mode Seconde : Actif' : 'Mode Seconde'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Réinitialiser la progression"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {unlockedAchievementObj && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-bounce">
          <div className="flex items-start gap-3 rounded-2xl border-2 border-amber-400 bg-white p-4 shadow-xl">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="flex-1 text-xs">
              <div className="font-extrabold uppercase tracking-wider text-amber-600">
                Succès débloqué !
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {unlockedAchievementObj.title}
              </div>
              <p className="mt-0.5 text-slate-600 leading-snug">
                {unlockedAchievementObj.description}
              </p>
            </div>
            <button
              onClick={clearRecentAchievement}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 min-h-0 flex flex-col px-4 py-2.5 gap-2.5">
        <nav className="shrink-0 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('game1')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'game1'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            1. Angles & Radians
          </button>

          <button
            disabled={!progress.game2Unlocked}
            onClick={() => {
              setActiveTab('game2');
              dismissNewUnlock('tab_game2');
            }}
            title={
              progress.game2Unlocked
                ? 'Valeurs remarquables et équations trigonométriques'
                : 'Valide le palier π/6 dans le Mini-jeu 1 pour débloquer'
            }
            className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              !progress.game2Unlocked
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                : newlyUnlockedItems.includes('tab_game2')
                ? 'bg-white text-indigo-700 border-2 border-emerald-500 ring-2 ring-emerald-400/40'
                : activeTab === 'game2'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300'
            }`}
          >
            {newlyUnlockedItems.includes('tab_game2') && <UnlockPointer />}
            {progress.game2Unlocked ? (
              <Calculator className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            2. Valeurs & Équations
          </button>

          {!progress.secondeMode && (
            <button
              disabled={!progress.game3Unlocked}
              onClick={() => {
                setActiveTab('game3');
                dismissNewUnlock('tab_game3');
              }}
              title={
                progress.game3Unlocked
                  ? 'Formules de symétrie et angles associés'
                  : 'Résous 3 équations trigonométriques dans le Mini-jeu 2 pour débloquer'
              }
              className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                !progress.game3Unlocked
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  : newlyUnlockedItems.includes('tab_game3')
                  ? 'bg-white text-indigo-700 border-2 border-emerald-500 ring-2 ring-emerald-400/40'
                  : activeTab === 'game3'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300'
              }`}
            >
              {newlyUnlockedItems.includes('tab_game3') && <UnlockPointer />}
              {progress.game3Unlocked ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              3. Angles associés
            </button>
          )}

          <button
            disabled={!progress.game2Unlocked}
            onClick={() => {
              setActiveTab('game4');
              dismissNewUnlock('tab_game4');
            }}
            title={
              progress.game2Unlocked
                ? 'Sprint 90s et mode Survie'
                : 'Valide le palier π/6 dans le Mini-jeu 1 pour débloquer le Mode Défi'
            }
            className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              !progress.game2Unlocked
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                : newlyUnlockedItems.includes('tab_game4')
                ? 'bg-white text-indigo-700 border-2 border-emerald-500 ring-2 ring-emerald-400/40'
                : activeTab === 'game4'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300'
            }`}
          >
            {newlyUnlockedItems.includes('tab_game4') && <UnlockPointer />}
            {progress.game2Unlocked ? (
              <Zap className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            4. Mode Défi
          </button>

          <button
            onClick={() => setActiveTab('achievements')}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'achievements'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-amber-300'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Succès ({progress.unlockedAchievements.length}/{INITIAL_ACHIEVEMENTS.length})
          </button>
        </nav>

        <div className="flex-1 min-h-0 flex flex-col">
          {activeTab === 'game1' && (
            <Game1Radians
              unlockedTiers={progress.unlockedTiers}
              tierMastery={progress.tierMastery}
              extendedWindingUnlocked={progress.extendedWindingUnlocked}
              secondeMode={progress.secondeMode}
              newlyUnlockedItems={newlyUnlockedItems}
              onDismissUnlock={dismissNewUnlock}
              onAnswer={(isCorrect, tier, helpLevel, isExtendedWinding) => {
                suivreReponse('game1', isCorrect, helpLevel, tier, isExtendedWinding);
                recordAnswer({
                  isCorrect,
                  game: 'game1',
                  tier,
                  helpLevelUsed: helpLevel,
                  isExtendedWinding,
                });
              }}
            />
          )}

          {activeTab === 'game2' && (
            <Game2Values
              equationsUnlocked={progress.game2EquationsUnlocked}
              secondeMode={progress.secondeMode}
              newlyUnlockedItems={newlyUnlockedItems}
              onDismissUnlock={dismissNewUnlock}
              onAnswer={(isCorrect, subMode, helpLevel) => {
                suivreReponse('game2', isCorrect, helpLevel, subMode);
                recordAnswer({
                  isCorrect,
                  game: subMode,
                  helpLevelUsed: helpLevel,
                });
              }}
            />
          )}

          {activeTab === 'game3' && !progress.secondeMode && (
            <Game3Formulas
              onAnswer={(isCorrect, helpLevel) => {
                suivreReponse('game3', isCorrect, helpLevel);
                recordAnswer({
                  isCorrect,
                  game: 'game3',
                  helpLevelUsed: helpLevel,
                });
              }}
            />
          )}

          {activeTab === 'game4' && (
            <Game4Challenge
              progress={progress}
              onFinishChallenge={handleFinishChallenge}
              onStepAnswer={(isCorrect) => {
                suivreReponse('game4', isCorrect, 1);
                recordAnswer({
                  isCorrect,
                  game: 'game2_qcm',
                  helpLevelUsed: 1,
                });
              }}
            />
          )}

          {activeTab === 'achievements' && (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Tableau des succès</h2>
                  <p className="text-xs text-slate-500">
                    Valide les paliers et relève les défis pour collectionner tous les badges.
                  </p>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                  {progress.unlockedAchievements.length} / {INITIAL_ACHIEVEMENTS.length} débloqués
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {INITIAL_ACHIEVEMENTS.map((ach) => {
                  const isUnlocked = progress.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${
                        isUnlocked
                          ? 'border-amber-200 bg-amber-50/50'
                          : 'border-slate-200 bg-slate-50/60 opacity-65'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isUnlocked
                            ? 'bg-amber-500 text-white shadow-2xs'
                            : 'bg-slate-200 text-slate-400'
                        }`}
                      >
                        {isUnlocked ? (
                          <Trophy className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-bold text-slate-800">{ach.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {ach.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
