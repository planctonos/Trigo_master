import { useState, useMemo, useEffect, useCallback } from 'react';
import { Lock, CheckCircle2, ArrowRight, RotateCcw, Repeat } from 'lucide-react';
import type { AngleTier, TrigoPoint } from '../../types/game';
import { ALL_TRIGO_POINTS, TIER_ORDER, TIER_LABELS, getPointsUpToTier } from '../../data/anglesData';
import { ANSWERS_TO_UNLOCK_NEXT } from '../../hooks/useProgression';
import { UnitCircle } from '../UnitCircle';
import { MathDisplay } from '../MathDisplay';
import { UnlockPointer } from '../UnlockPointer';

interface Game1RadiansProps {
  unlockedTiers: AngleTier[];
  tierMastery: Record<AngleTier, number>;
  extendedWindingUnlocked: boolean;
  secondeMode: boolean;
  newlyUnlockedItems: string[];
  onDismissUnlock: (key: string) => void;
  onAnswer: (
    isCorrect: boolean,
    tier: AngleTier,
    helpLevel: number,
    isExtendedWinding: boolean
  ) => void;
}

interface QuestionPrompt {
  point: TrigoPoint;
  displayedLatex: string;
  isWound: boolean;
  decompositionLatex: string | null;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

function formatFractionLatex(num: number, den: number): string {
  if (num === 0) return '0';
  const sign = num < 0 ? '-' : '';
  const absN = Math.abs(num);
  const div = gcd(absN, den);
  const n = absN / div;
  const d = den / div;

  const numStr = n === 1 ? '\\pi' : `${n}\\pi`;
  return d === 1 ? `${sign}${numStr}` : `${sign}\\frac{${numStr}}{${d}}`;
}

function generateArbitraryFractionQuestion(
  maxTier: AngleTier,
  excludeLatex?: string
): QuestionPrompt {
  const tierDens: Record<AngleTier, number[]> = {
    pi: [1],
    pi_2: [1, 2],
    pi_4: [1, 2, 4],
    pi_3: [1, 2, 3],
    pi_6: [1, 2, 3, 4, 6],
    pi_12: [1, 2, 3, 4, 6, 12],
  };

  const allowedDens = tierDens[maxTier];
  const targetDen = allowedDens[allowedDens.length - 1];

  for (let attempt = 0; attempt < 30; attempt++) {
    const q =
      Math.random() < 0.7
        ? targetDen
        : allowedDens[Math.floor(Math.random() * allowedDens.length)];

    const maxP = Math.max(5, q * 6);
    let p = Math.floor(Math.random() * (2 * maxP + 1)) - maxP;

    if (Math.abs(p) <= q) {
      p = p >= 0 ? p + 2 * q : p - 2 * q;
    }

    const div = gcd(p, q);
    const simpP = p / div;
    const simpQ = q / div;

    const totalK12 = simpP * (12 / simpQ);

    let mainK12 = ((totalK12 % 24) + 24) % 24;
    if (mainK12 > 12) mainK12 -= 24;

    const point = ALL_TRIGO_POINTS.find((pt) => pt.k12 === mainK12);
    if (!point) continue;

    const displayedLatex = formatFractionLatex(simpP, simpQ);
    if (displayedLatex === excludeLatex) continue;

    const kTurns = Math.round((totalK12 - mainK12) / 24);
    if (kTurns === 0) continue;

    const multipleTwoPiNum = kTurns * 2 * simpQ;
    const multipleTwoPiLatex = formatFractionLatex(multipleTwoPiNum, simpQ);
    const turnsExplained =
      kTurns === 1
        ? '+ 2\\pi'
        : kTurns === -1
        ? '- 2\\pi'
        : kTurns > 0
        ? `+ ${kTurns} \\times 2\\pi`
        : `- ${Math.abs(kTurns)} \\times 2\\pi`;

    const decompositionLatex = `${displayedLatex} = ${point.radLatex} ${turnsExplained} \\quad \\left(= ${point.radLatex} ${
      multipleTwoPiNum >= 0 ? '+' : ''
    }${multipleTwoPiLatex}\\right)`;

    return {
      point,
      displayedLatex,
      isWound: true,
      decompositionLatex,
    };
  }

  const fallbackPt = ALL_TRIGO_POINTS.find((pt) => pt.k12 === 2)!;
  return {
    point: fallbackPt,
    displayedLatex: '\\frac{13\\pi}{6}',
    isWound: true,
    decompositionLatex: '\\frac{13\\pi}{6} = \\frac{\\pi}{6} + 2\\pi',
  };
}

function buildStandardVariants(pt: TrigoPoint, secondeMode: boolean): QuestionPrompt[] {
  if (secondeMode) {
    if (pt.k12 === 0) {
      return [
        { point: pt, displayedLatex: '0', isWound: false, decompositionLatex: null },
        {
          point: pt,
          displayedLatex: '2\\pi',
          isWound: true,
          decompositionLatex: '2\\pi = 0 + 2\\pi',
        },
      ];
    }
    return [{ point: pt, displayedLatex: pt.radLatex, isWound: false, decompositionLatex: null }];
  }

  const turnsList = [0];
  if (pt.k12 === 0) turnsList.push(1, -1);
  else if (pt.k12 === 12) turnsList.push(-1);
  else if (pt.k12 > 0) turnsList.push(-1);
  else turnsList.push(1);

  return turnsList.map((turns) => {
    if (turns === 0) {
      return { point: pt, displayedLatex: pt.radLatex, isWound: false, decompositionLatex: null };
    }
    const totalK12 = pt.k12 + 24 * turns;
    const latex = formatFractionLatex(totalK12, 12);
    const turnsStr = turns > 0 ? '+ 2\\pi' : '- 2\\pi';
    return {
      point: pt,
      displayedLatex: latex,
      isWound: true,
      decompositionLatex: `${latex} = ${pt.radLatex} ${turnsStr}`,
    };
  });
}

export function Game1Radians({
  unlockedTiers,
  tierMastery,
  extendedWindingUnlocked,
  secondeMode,
  newlyUnlockedItems,
  onDismissUnlock,
  onAnswer,
}: Game1RadiansProps) {
  const latestUnlocked = unlockedTiers[unlockedTiers.length - 1] || 'pi';
  const [selectedTier, setSelectedTier] = useState<AngleTier>(latestUnlocked);
  const [extendedWinding, setExtendedWinding] = useState<boolean>(extendedWindingUnlocked);
  const [localStreak, setLocalStreak] = useState<number>(0);

  const [question, setQuestion] = useState<QuestionPrompt | null>(null);
  const [clickedPoint, setClickedPoint] = useState<TrigoPoint | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    if (extendedWindingUnlocked) {
      setExtendedWinding(true);
    } else {
      setExtendedWinding(false);
    }
  }, [extendedWindingUnlocked]);

  const helpLevel = useMemo(() => {
    if (localStreak < 2) return 3;
    if (localStreak < 4) return 2;
    if (localStreak < 6) return 1;
    return 0;
  }, [localStreak]);

  const activePoints = useMemo(
    () => getPointsUpToTier(selectedTier, secondeMode),
    [selectedTier, secondeMode]
  );

  const pickNextQuestion = useCallback(
    (excludeDisplayLatex?: string) => {
      if (extendedWindingUnlocked && extendedWinding && !secondeMode && Math.random() < 0.8) {
        const arbitraryQ = generateArbitraryFractionQuestion(selectedTier, excludeDisplayLatex);
        setQuestion(arbitraryQ);
        setClickedPoint(null);
        setStatus('idle');
        return;
      }

      const tierSpecificPoints = activePoints.filter((p) => p.tier === selectedTier);
      const chosenPointPool =
        tierSpecificPoints.length > 0 && Math.random() < 0.7 ? tierSpecificPoints : activePoints;

      const allVariants = chosenPointPool.flatMap((pt) => buildStandardVariants(pt, secondeMode));
      const candidates = allVariants.filter((v) => v.displayedLatex !== excludeDisplayLatex);
      const finalPool = candidates.length > 0 ? candidates : allVariants;

      const nextQ = finalPool[Math.floor(Math.random() * finalPool.length)];
      setQuestion(nextQ);
      setClickedPoint(null);
      setStatus('idle');
    },
    [activePoints, selectedTier, extendedWindingUnlocked, extendedWinding, secondeMode]
  );

  useEffect(() => {
    pickNextQuestion();
  }, [selectedTier, secondeMode, extendedWinding, pickNextQuestion]);

  const handleSelectPoint = (point: TrigoPoint) => {
    if (status !== 'idle' || !question) return;

    setClickedPoint(point);
    const isCorrect = point.id === question.point.id;

    if (isCorrect) {
      setStatus('correct');
      setLocalStreak((s) => s + 1);
    } else {
      setStatus('wrong');
      setLocalStreak((s) => Math.max(0, s - 2));
    }

    onAnswer(
      isCorrect,
      selectedTier,
      helpLevel,
      extendedWindingUnlocked && extendedWinding && question.isWound
    );
  };

  const handleRequestHint = () => {
    setLocalStreak((s) => Math.max(0, s - 2));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
      {/* Rangée unique : 6 paliers + 7e bouton Grand enroulement */}
      <div
        className={`shrink-0 grid grid-cols-2 sm:grid-cols-4 ${
          secondeMode ? 'lg:grid-cols-6' : 'lg:grid-cols-7'
        } gap-1.5`}
      >
        {TIER_ORDER.map((tier) => {
          const isUnlocked = unlockedTiers.includes(tier);
          const count = tierMastery[tier] || 0;
          const isMastered = count >= ANSWERS_TO_UNLOCK_NEXT;
          const isActive = selectedTier === tier;
          const isNew = newlyUnlockedItems.includes(`tier_${tier}`);

          return (
            <button
              key={tier}
              disabled={!isUnlocked}
              onClick={() => {
                setSelectedTier(tier);
                onDismissUnlock(`tier_${tier}`);
              }}
              className={`relative flex flex-col items-start rounded-xl border px-2 py-1.5 text-left transition-all ${
                !isUnlocked
                  ? 'border-slate-200 bg-slate-100/70 text-slate-400 cursor-not-allowed'
                  : isNew
                  ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-400/50'
                  : isActive
                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              {isNew && <UnlockPointer />}

              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  <MathDisplay latex={TIER_LABELS[tier].latex} />
                </span>
                {!isUnlocked && <Lock className="h-3 w-3 text-slate-400" />}
                {isMastered && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              </div>
              <div className="text-[10px] font-medium text-slate-600 line-clamp-1">
                {TIER_LABELS[tier].subtitle}
              </div>
              {isUnlocked && (
                <div className="mt-1 flex w-full items-center gap-1.5">
                  <div className="flex-1 bg-slate-200 h-1 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full transition-all"
                      style={{
                        width: `${Math.min(100, (count / ANSWERS_TO_UNLOCK_NEXT) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-slate-500">
                    {Math.min(count, ANSWERS_TO_UNLOCK_NEXT)}/{ANSWERS_TO_UNLOCK_NEXT}
                  </span>
                </div>
              )}
            </button>
          );
        })}

        {/* 7e bouton : Grand enroulement de la droite réelle */}
        {!secondeMode && (
          <button
            type="button"
            disabled={!extendedWindingUnlocked}
            onClick={() => {
              setExtendedWinding((v) => !v);
              onDismissUnlock('extended_winding');
            }}
            title={
              extendedWindingUnlocked
                ? 'Active ou désactive les fractions pπ/q quelconques sur toute la droite réelle'
                : `Épreuve ultime : se débloque automatiquement après avoir validé π/12 (${ANSWERS_TO_UNLOCK_NEXT}/${ANSWERS_TO_UNLOCK_NEXT})`
            }
            className={`relative flex flex-col justify-between rounded-xl border px-2 py-1.5 text-left transition-all ${
              !extendedWindingUnlocked
                ? 'border-slate-200 bg-slate-100/70 text-slate-400 cursor-not-allowed'
                : newlyUnlockedItems.includes('extended_winding')
                ? 'border-emerald-500 bg-purple-600 text-white ring-2 ring-emerald-400/60 shadow-xs'
                : extendedWinding
                ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                : 'border-purple-200 bg-purple-50/60 text-purple-900 hover:border-purple-400'
            }`}
          >
            {newlyUnlockedItems.includes('extended_winding') && <UnlockPointer />}

            <div className="flex w-full items-center justify-between">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                  !extendedWindingUnlocked
                    ? 'text-slate-400'
                    : extendedWinding
                    ? 'text-white'
                    : 'text-purple-700'
                }`}
              >
                <Repeat className="h-3 w-3" /> Enroulement
              </span>
              {!extendedWindingUnlocked && <Lock className="h-3 w-3 text-slate-400" />}
            </div>

            <div
              className={`text-[10px] font-medium line-clamp-1 ${
                !extendedWindingUnlocked
                  ? 'text-slate-400'
                  : extendedWinding
                  ? 'text-purple-100'
                  : 'text-purple-700/80'
              }`}
            >
              Fractions <MathDisplay latex="\frac{p\pi}{q}" />
            </div>

            <div className="mt-1 flex w-full items-center justify-between">
              <span
                className={`rounded px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                  !extendedWindingUnlocked
                    ? 'bg-slate-200 text-slate-500'
                    : extendedWinding
                    ? 'bg-white/20 text-white'
                    : 'bg-purple-200/70 text-purple-800'
                }`}
              >
                {!extendedWindingUnlocked
                  ? `π/12 : ${tierMastery.pi_12 || 0}/${ANSWERS_TO_UNLOCK_NEXT}`
                  : extendedWinding
                  ? 'Activé'
                  : 'Désactivé'}
              </span>
            </div>
          </button>
        )}
      </div>

      {/* Zone de jeu */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {TIER_LABELS[selectedTier].title}
            </span>
            <h3 className="text-sm font-bold text-slate-800">
              Place le point image du réel :
            </h3>
          </div>

          {question && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 py-4 text-center">
              <MathDisplay
                latex={`x = ${question.displayedLatex}`}
                className="text-3xl font-bold text-indigo-700"
              />
            </div>
          )}

          {status === 'idle' && (
            <p className="text-xs text-slate-500">
              {question && question.isWound
                ? 'Ramène cette fraction dans ]-π ; π] en extrayant le plus grand multiple pair de π au numérateur.'
                : 'Clique directement sur le point correspondant sur le cercle trigonométrique.'}
            </p>
          )}

          {status === 'correct' && question && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900 space-y-2">
              <p className="text-sm font-semibold">Exact !</p>
              {question.decompositionLatex && (
                <div className="rounded-lg bg-white/80 px-2.5 py-1.5 text-xs font-medium text-emerald-950 overflow-x-auto">
                  <MathDisplay latex={question.decompositionLatex} />
                </div>
              )}
              <p className="text-xs">
                Mesure principale : <MathDisplay latex={question.point.radLatex} /> —{' '}
                <MathDisplay latex={`\\cos(x) = ${question.point.cosLatex}`} /> et{' '}
                <MathDisplay latex={`\\sin(x) = ${question.point.sinLatex}`} />.
              </p>
              <button
                onClick={() => pickNextQuestion(question.displayedLatex)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Angle suivant <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {status === 'wrong' && question && clickedPoint && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-900 space-y-2">
              <p className="text-sm font-semibold">Pas tout à fait...</p>
              {question.decompositionLatex && (
                <div className="rounded-lg bg-white/80 px-2.5 py-1.5 text-xs font-medium text-rose-950 overflow-x-auto">
                  <MathDisplay latex={question.decompositionLatex} />
                </div>
              )}
              <p className="text-xs">
                Tu as cliqué sur <MathDisplay latex={clickedPoint.radLatex} /> (en rouge). Le point
                attendu <MathDisplay latex={question.point.radLatex} /> est en orange.
              </p>
              <button
                onClick={() => pickNextQuestion(question.displayedLatex)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Continuer <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 h-full min-h-0">
          <UnitCircle
            activePoints={activePoints}
            helpLevel={helpLevel}
            interactive={status === 'idle'}
            selectedPointId={clickedPoint?.id || null}
            highlightedPointId={status === 'wrong' ? question?.point.id || null : null}
            feedbackStatus={status}
            onRequestHint={handleRequestHint}
            onSelectPoint={handleSelectPoint}
          />
        </div>
      </div>
    </div>
  );
}