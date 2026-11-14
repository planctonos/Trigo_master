import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Zap,
  Heart,
  Timer,
  Trophy,
  Play,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Flame,
} from 'lucide-react';
import type { AngleTier, PlayerProgress, TrigoPoint } from '../../types/game';
import {
  ALL_TRIGO_POINTS,
  REMARKABLE_VALUES_LATEX,
  getPointsUpToTier,
} from '../../data/anglesData';
import { UnitCircle, type SymmetryType } from '../UnitCircle';
import { MathDisplay } from '../MathDisplay';

type ChallengeMode = 'sprint' | 'survival';
type QuestionKind = 'place_angle' | 'eval_value' | 'symmetry';

interface ChallengeQuestion {
  id: string;
  kind: QuestionKind;
  promptTitle: string;
  promptLatex: string;
  targetPoint?: TrigoPoint;
  choices?: string[];
  correctChoice?: string;
  circlePoints: TrigoPoint[];
  highlightedId?: string | null;
  secondaryId?: string | null;
  symmetry?: SymmetryType;
  explanationLatex: string;
}

interface FailedQuestionRecord {
  question: ChallengeQuestion;
  userAnswerLatex: string;
}

interface Game4ChallengeProps {
  progress: PlayerProgress;
  onFinishChallenge: (params: {
    mode: 'sprint' | 'survival';
    score: number;
    correctCount: number;
    flashUnlocked: boolean;
  }) => void;
  onStepAnswer?: (isCorrect: boolean) => void;
}

const SYMMETRIES_POOL: {
  prompt: string;
  answer: string;
  choices: string[];
  k12: number;
  symmetry: SymmetryType;
  expl: string;
}[] = [
  {
    prompt: '\\cos(-x)',
    answer: '\\cos(x)',
    choices: ['\\cos(x)', '-\\cos(x)', '\\sin(x)', '-\\sin(x)'],
    k12: -2,
    symmetry: 'x',
    expl: '\\cos(-x) = \\cos(x)',
  },
  {
    prompt: '\\sin(-x)',
    answer: '-\\sin(x)',
    choices: ['-\\sin(x)', '\\sin(x)', '\\cos(x)', '-\\cos(x)'],
    k12: -2,
    symmetry: 'x',
    expl: '\\sin(-x) = -\\sin(x)',
  },
  {
    prompt: '\\cos(\\pi - x)',
    answer: '-\\cos(x)',
    choices: ['-\\cos(x)', '\\cos(x)', '\\sin(x)', '-\\sin(x)'],
    k12: 10,
    symmetry: 'y',
    expl: '\\cos(\\pi - x) = -\\cos(x)',
  },
  {
    prompt: '\\sin(\\pi - x)',
    answer: '\\sin(x)',
    choices: ['\\sin(x)', '-\\sin(x)', '\\cos(x)', '-\\cos(x)'],
    k12: 10,
    symmetry: 'y',
    expl: '\\sin(\\pi - x) = \\sin(x)',
  },
  {
    prompt: '\\cos(\\pi + x)',
    answer: '-\\cos(x)',
    choices: ['-\\cos(x)', '\\cos(x)', '-\\sin(x)', '\\sin(x)'],
    k12: -10,
    symmetry: 'origin',
    expl: '\\cos(\\pi + x) = -\\cos(x)',
  },
  {
    prompt: '\\sin(\\pi + x)',
    answer: '-\\sin(x)',
    choices: ['-\\sin(x)', '\\sin(x)', '-\\cos(x)', '\\cos(x)'],
    k12: -10,
    symmetry: 'origin',
    expl: '\\sin(\\pi + x) = -\\sin(x)',
  },
  {
    prompt: '\\cos\\left(\\frac{\\pi}{2} - x\\right)',
    answer: '\\sin(x)',
    choices: ['\\sin(x)', '-\\sin(x)', '\\cos(x)', '-\\cos(x)'],
    k12: 4,
    symmetry: 'bisector',
    expl: '\\cos(\\frac{\\pi}{2} - x) = \\sin(x)',
  },
  {
    prompt: '\\sin\\left(\\frac{\\pi}{2} - x\\right)',
    answer: '\\cos(x)',
    choices: ['\\cos(x)', '-\\cos(x)', '\\sin(x)', '-\\sin(x)'],
    k12: 4,
    symmetry: 'bisector',
    expl: '\\sin(\\frac{\\pi}{2} - x) = \\cos(x)',
  },
];

function playFeedbackTone(isCorrect: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (isCorrect) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // Ré5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // La5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(165, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.09, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    }
  } catch {
    // Ignorer si l'audio est bloqué par le navigateur
  }
}

export const Game4Challenge: React.FC<Game4ChallengeProps> = ({
  progress,
  onFinishChallenge,
  onStepAnswer,
}) => {
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [mode, setMode] = useState<ChallengeMode>('sprint');

  const [timeLeft, setTimeLeft] = useState<number>(90);
  const [lives, setLives] = useState<number>(3);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [totalAnswered, setTotalAnswered] = useState<number>(0);
  const [flashTimestamps, setFlashTimestamps] = useState<number[]>([]);
  const [flashAchieved, setFlashAchieved] = useState<boolean>(false);

  const [currentQ, setCurrentQ] = useState<ChallengeQuestion | null>(null);
  const [flashFeedback, setFlashFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lastPointsGained, setLastPointsGained] = useState<number>(0);
  const [clickedPointId, setClickedPointId] = useState<string | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [failedList, setFailedList] = useState<FailedQuestionRecord[]>([]);
  const [reviewingErrors, setReviewingErrors] = useState<boolean>(false);

  const maxUnlockedTier: AngleTier =
    progress.unlockedTiers[progress.unlockedTiers.length - 1] || 'pi';

  const unlockedCirclePoints = useMemo(
    () => getPointsUpToTier(maxUnlockedTier, progress.secondeMode),
    [maxUnlockedTier, progress.secondeMode]
  );

  const remarkablePoints = useMemo(
    () =>
      ALL_TRIGO_POINTS.filter(
        (p) => p.isStandardRemarkable && (!progress.secondeMode || p.k12 >= 0)
      ),
    [progress.secondeMode]
  );

  const masteryMultiplier = useMemo(() => {
    let bonus = 1.0;
    if (progress.game2EquationsUnlocked) bonus += 0.2;
    if (progress.unlockedTiers.includes('pi_12')) bonus += 0.3;
    if (!progress.secondeMode && progress.game3Unlocked) bonus += 0.3;
    if (!progress.secondeMode && progress.extendedWindingUnlocked) bonus += 0.2;
    return Number(bonus.toFixed(1));
  }, [
    progress.game2EquationsUnlocked,
    progress.unlockedTiers,
    progress.secondeMode,
    progress.game3Unlocked,
    progress.extendedWindingUnlocked,
  ]);

  const generateQuestion = useCallback((): ChallengeQuestion => {
    const availableKinds: QuestionKind[] = ['place_angle'];
    if (progress.game2Unlocked || unlockedCirclePoints.length >= 8) {
      availableKinds.push('eval_value');
    }
    if (progress.game3Unlocked && !progress.secondeMode) {
      availableKinds.push('symmetry');
    }

    const kind = availableKinds[Math.floor(Math.random() * availableKinds.length)];

    if (kind === 'eval_value') {
      const pt = remarkablePoints[Math.floor(Math.random() * remarkablePoints.length)];
      const fn: 'cos' | 'sin' = Math.random() < 0.5 ? 'cos' : 'sin';
      const correctVal = fn === 'cos' ? pt.cosLatex : pt.sinLatex;

      const distractors = new Set<string>();
      const opp = correctVal.startsWith('-')
        ? correctVal.slice(1)
        : correctVal === '0'
        ? '1'
        : `-${correctVal}`;
      if (opp !== correctVal) distractors.add(opp);
      while (distractors.size < 3) {
        const rand =
          REMARKABLE_VALUES_LATEX[Math.floor(Math.random() * REMARKABLE_VALUES_LATEX.length)];
        if (rand !== correctVal) distractors.add(rand);
      }

      return {
        id: `q_${Date.now()}_${Math.random()}`,
        kind: 'eval_value',
        promptTitle: 'Valeur exacte :',
        promptLatex: `\\${fn}\\left(${pt.radLatex}\\right) = \\text{ ?}`,
        choices: [correctVal, ...Array.from(distractors)].sort(() => Math.random() - 0.5),
        correctChoice: correctVal,
        circlePoints: remarkablePoints,
        highlightedId: pt.id,
        explanationLatex: `\\${fn}\\left(${pt.radLatex}\\right) = ${correctVal}`,
      };
    }

    if (kind === 'symmetry') {
      const item = SYMMETRIES_POOL[Math.floor(Math.random() * SYMMETRIES_POOL.length)];
      return {
        id: `q_${Date.now()}_${Math.random()}`,
        kind: 'symmetry',
        promptTitle: 'Angle associé :',
        promptLatex: `${item.prompt} = \\text{ ?}`,
        choices: [...item.choices].sort(() => Math.random() - 0.5),
        correctChoice: item.answer,
        circlePoints: remarkablePoints,
        highlightedId: 'pt_2',
        secondaryId: `pt_${item.k12}`,
        symmetry: item.symmetry,
        explanationLatex: item.expl,
      };
    }

    const pt = unlockedCirclePoints[Math.floor(Math.random() * unlockedCirclePoints.length)];
    return {
      id: `q_${Date.now()}_${Math.random()}`,
      kind: 'place_angle',
      promptTitle: 'Place sur le cercle :',
      promptLatex: `x = ${pt.radLatex}`,
      targetPoint: pt,
      circlePoints: unlockedCirclePoints,
      explanationLatex: `${pt.radLatex} : \\cos = ${pt.cosLatex},\\; \\sin = ${pt.sinLatex}`,
    };
  }, [
    progress.game2Unlocked,
    progress.game3Unlocked,
    progress.secondeMode,
    unlockedCirclePoints,
    remarkablePoints,
  ]);

  const endGame = useCallback(
    (finalScore: number, finalCorrect: number, flashOk: boolean) => {
      setPhase('summary');
      onFinishChallenge({
        mode,
        score: finalScore,
        correctCount: finalCorrect,
        flashUnlocked: flashOk,
      });
    },
    [mode, onFinishChallenge]
  );

  useEffect(() => {
    if (phase !== 'playing' || mode !== 'sprint') return;
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(interval);
          endGame(score, correctCount, flashAchieved);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, mode, score, correctCount, flashAchieved, endGame]);

  const startGame = (selectedMode: ChallengeMode) => {
    setMode(selectedMode);
    setTimeLeft(90);
    setLives(3);
    setScore(0);
    setCombo(0);
    setCorrectCount(0);
    setTotalAnswered(0);
    setFlashTimestamps([]);
    setFlashAchieved(false);
    setFailedList([]);
    setReviewingErrors(false);
    setFlashFeedback('idle');
    setClickedPointId(null);
    setSelectedChoice(null);
    setCurrentQ(generateQuestion());
    setPhase('playing');
  };

  const handleAnswerSubmission = (
    isCorrect: boolean,
    userAnswerLatex: string,
    pointIdClicked?: string
  ) => {
    if (!currentQ || flashFeedback !== 'idle') return;

    const now = Date.now();
    setTotalAnswered((t) => t + 1);
    if (pointIdClicked) setClickedPointId(pointIdClicked);
    playFeedbackTone(isCorrect);

    if (onStepAnswer) {
      onStepAnswer(isCorrect);
    }

    if (isCorrect) {
      const nextCombo = combo + 1;
      const comboMultiplier = Math.min(3, 1 + Math.floor(combo / 3));
      const gained = Math.round(100 * comboMultiplier * masteryMultiplier);
      const nextScore = score + gained;
      const nextCorrect = correctCount + 1;

      setCombo(nextCombo);
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      setLastPointsGained(gained);
      setFlashFeedback('correct');

      const updatedStamps = [...flashTimestamps, now].slice(-4);
      setFlashTimestamps(updatedStamps);
      if (updatedStamps.length === 4 && updatedStamps[3] - updatedStamps[0] <= 10000) {
        setFlashAchieved(true);
      }

      setTimeout(() => {
        setFlashFeedback('idle');
        setClickedPointId(null);
        setSelectedChoice(null);
        setCurrentQ(generateQuestion());
      }, 650);
    } else {
      setCombo(0);
      setFlashTimestamps([]);
      setFlashFeedback('wrong');
      setFailedList((prev) => [...prev, { question: currentQ, userAnswerLatex }]);

      if (mode === 'survival') {
        const nextLives = lives - 1;
        setLives(nextLives);
        if (nextLives <= 0) {
          setTimeout(() => {
            endGame(score, correctCount, flashAchieved);
          }, 950);
          return;
        }
      }

      setTimeout(() => {
        setFlashFeedback('idle');
        setClickedPointId(null);
        setSelectedChoice(null);
        setCurrentQ(generateQuestion());
      }, 950);
    }
  };

  const multiplier = Math.min(3, 1 + Math.floor(combo / 3));
  const maxMasteryMultiplier = progress.secondeMode ? 1.5 : 2.0;
  const effectiveHelpLevel = mode === 'survival' && lives < 3 && combo === 0 ? 2 : 1;

  // --- ÉCRAN 1 : LOBBY ---
  if (phase === 'lobby') {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-xl font-bold text-slate-800">Mode Défi — Automatismes</h2>
          <p className="mt-1 text-sm text-slate-600">
            Cercle semi-nu (repères sans étiquettes), questions piochées uniquement parmi tes paliers
            débloqués.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-amber-900">
                  Bonus de difficulté actuel : ×{masteryMultiplier.toFixed(1)}
                </span>
                <span className="rounded-md bg-amber-200/80 px-2 py-0.5 text-xs font-bold text-amber-900">
                  Max possible : ×{maxMasteryMultiplier.toFixed(1)}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-amber-800/90">
                {masteryMultiplier >= maxMasteryMultiplier
                  ? 'Bonus maximal atteint ! Toutes les notions disponibles sont débloquées.'
                  : 'Plus tu débloques de paliers (π/12, équations, angles associés, grand enroulement), plus chaque bonne réponse rapporte de points !'}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-lg bg-amber-500 px-3 py-1 text-xs font-extrabold text-white">
                {Math.round(100 * masteryMultiplier)} pts / réponse
              </span>
              <div className="mt-0.5 text-[11px] font-semibold text-amber-800">
                (jusqu'à {Math.round(100 * maxMasteryMultiplier)} pts de base)
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col justify-between rounded-2xl border-2 border-indigo-100 bg-indigo-50/40 p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white">
                    <Timer className="h-3.5 w-3.5" /> Sprint 90 secondes
                  </span>
                  <span className="text-xs font-semibold text-indigo-700">
                    Record : {progress.bestSprintScore || 0} pts
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800">Contre-la-montre</h3>
                <p className="text-sm text-slate-600">
                  Enchaîne un maximum de réponses justes en 1 min 30. Chaque série de 3 bonnes
                  réponses augmente ton multiplicateur (×1, ×2, ×3).
                </p>
              </div>
              <button
                onClick={() => startGame('sprint')}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition-colors"
              >
                <Play className="h-4 w-4" /> Lancer le Sprint
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border-2 border-rose-100 bg-rose-50/40 p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">
                    <Heart className="h-3.5 w-3.5" /> Survie (3 cœurs)
                  </span>
                  <span className="text-xs font-semibold text-rose-700">
                    Record : {progress.bestSurvivalStreak || 0} réponses
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800">Sans chronomètre</h3>
                <p className="text-sm text-slate-600">
                  Prends le temps de réfléchir : tu disposes de 3 vies. Chaque erreur te coûte un
                  cœur mais réactive temporairement les aides visuelles.
                </p>
              </div>
              <button
                onClick={() => startGame('survival')}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white hover:bg-rose-700 transition-colors"
              >
                <Play className="h-4 w-4" /> Lancer le mode Survie
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- ÉCRAN 3 : BILAN DE FIN DE DÉFI ---
  if (phase === 'summary') {
    const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Défi terminé — {mode === 'sprint' ? 'Sprint 90s' : 'Mode Survie'}
              </span>
              <h2 className="text-2xl font-bold text-slate-800">Tableau de bord de la session</h2>
            </div>
            {flashAchieved && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-800">
                <Zap className="h-4 w-4 text-amber-600" /> Succès Éclair trigonométrique validé !
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <div className="text-xs font-semibold text-slate-500">Score</div>
              <div className="mt-1 text-2xl font-extrabold text-indigo-600">{score}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <div className="text-xs font-semibold text-slate-500">Bonnes réponses</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-600">
                {correctCount} / {totalAnswered}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <div className="text-xs font-semibold text-slate-500">Précision</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-800">{accuracy} %</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <div className="text-xs font-semibold text-slate-500">Record personnel</div>
              <div className="mt-1 flex items-center justify-center gap-1 text-2xl font-extrabold text-amber-600">
                <Trophy className="h-5 w-5" />
                {mode === 'sprint'
                  ? Math.max(score, progress.bestSprintScore || 0)
                  : Math.max(correctCount, progress.bestSurvivalStreak || 0)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => startGame(mode)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <RotateCcw className="h-4 w-4" /> Rejouer ce mode
            </button>
            <button
              onClick={() => setPhase('lobby')}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Changer de mode
            </button>
            {failedList.length > 0 && (
              <button
                onClick={() => setReviewingErrors((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
              >
                <AlertCircle className="h-4 w-4" />
                {reviewingErrors
                  ? 'Masquer mes erreurs'
                  : `Revoir mes erreurs (${failedList.length})`}
              </button>
            )}
          </div>

          {reviewingErrors && failedList.length > 0 && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-slate-700">Correction détaillée des erreurs :</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {failedList.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 text-sm space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {item.question.promptTitle} <MathDisplay latex={item.question.promptLatex} />
                    </div>
                    <div className="text-rose-700">
                      Ta réponse : <MathDisplay latex={item.userAnswerLatex} />
                    </div>
                    <div className="text-emerald-800 font-medium">
                      Correction : <MathDisplay latex={item.question.explanationLatex} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- ÉCRAN 2 : PARTIE EN COURS ---
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-5">
          {mode === 'sprint' ? (
            <div
              className={`flex items-center gap-2 text-lg font-extrabold ${
                timeLeft <= 15 ? 'text-rose-600 animate-pulse' : 'text-slate-800'
              }`}
            >
              <Timer className="h-5 w-5 text-indigo-600" />
              {timeLeft} s
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((h) => (
                <Heart
                  key={h}
                  className={`h-6 w-6 transition-all ${
                    h <= lives ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
                  }`}
                />
              ))}
            </div>
          )}

          <div className="h-6 w-px bg-slate-200" />

          <div className="flex items-center gap-1.5 text-sm font-bold text-amber-600">
            <Flame className="h-4 w-4" />
            Combo ×{multiplier}
          </div>

          {flashAchieved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              <Zap className="h-3.5 w-3.5" /> Éclair !
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Score</div>
            <div className="text-xl font-extrabold text-indigo-600">{score}</div>
          </div>
          <button
            onClick={() => endGame(score, correctCount, flashAchieved)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100"
          >
            Arrêter
          </button>
        </div>
      </div>

      {currentQ && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div
            className={`lg:col-span-5 rounded-2xl border-2 p-6 shadow-xs space-y-5 transition-all duration-200 ${
              flashFeedback === 'correct'
                ? 'border-emerald-500 bg-emerald-50 scale-[1.01]'
                : flashFeedback === 'wrong'
                ? 'border-rose-500 bg-rose-50'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between min-h-[28px]">
              <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                {currentQ.promptTitle}
              </span>
              {flashFeedback === 'correct' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Bravo ! +{lastPointsGained} pts
                </span>
              )}
              {flashFeedback === 'wrong' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                  <XCircle className="h-3.5 w-3.5" /> Raté !
                </span>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 py-6 text-center">
              <MathDisplay
                latex={currentQ.promptLatex}
                className="text-3xl font-bold text-indigo-700"
              />
            </div>

            {currentQ.kind === 'place_angle' ? (
              <p className="text-sm text-slate-500">
                Clique directement sur le point correspondant sur le cercle.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {currentQ.choices?.map((choice) => {
                  let btnStyle =
                    'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40';
                  if (flashFeedback !== 'idle') {
                    if (choice === currentQ.correctChoice) {
                      btnStyle =
                        'border-emerald-500 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500/30';
                    } else if (choice === selectedChoice) {
                      btnStyle = 'border-rose-500 bg-rose-100 text-rose-900';
                    }
                  }
                  return (
                    <button
                      key={choice}
                      disabled={flashFeedback !== 'idle'}
                      onClick={() => {
                        setSelectedChoice(choice);
                        handleAnswerSubmission(choice === currentQ.correctChoice, choice);
                      }}
                      className={`rounded-xl border py-4 text-lg font-semibold transition-all ${btnStyle}`}
                    >
                      <MathDisplay latex={choice} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <UnitCircle
              activePoints={currentQ.circlePoints}
              helpLevel={effectiveHelpLevel}
              interactive={currentQ.kind === 'place_angle' && flashFeedback === 'idle'}
              selectedPointId={clickedPointId}
              highlightedPointId={
                flashFeedback === 'wrong' && currentQ.kind === 'place_angle'
                  ? currentQ.targetPoint?.id || null
                  : currentQ.highlightedId || null
              }
              secondaryHighlightId={currentQ.secondaryId || null}
              symmetryType={
                flashFeedback !== 'idle' && currentQ.symmetry ? currentQ.symmetry : null
              }
              feedbackStatus={flashFeedback}
              onSelectPoint={(pt) => {
                if (currentQ.kind === 'place_angle' && currentQ.targetPoint) {
                  handleAnswerSubmission(
                    pt.id === currentQ.targetPoint.id,
                    pt.radLatex,
                    pt.id
                  );
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};