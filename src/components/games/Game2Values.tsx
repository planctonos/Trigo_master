import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Calculator,
  Lock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Target,
} from 'lucide-react';
import type { TrigoPoint } from '../../types/game';
import { ALL_TRIGO_POINTS, REMARKABLE_VALUES_LATEX } from '../../data/anglesData';
import { UnitCircle } from '../UnitCircle';
import { MathDisplay } from '../MathDisplay';
import { UnlockPointer } from '../UnlockPointer';

interface Game2ValuesProps {
  equationsUnlocked: boolean;
  secondeMode: boolean;
  newlyUnlockedItems: string[];
  onDismissUnlock: (key: string) => void;
  onAnswer: (isCorrect: boolean, subMode: 'game2_qcm' | 'game2_eq', helpLevel: number) => void;
}

interface QcmQuestion {
  point: TrigoPoint;
  fn: 'cos' | 'sin';
  correctLatex: string;
  choices: string[];
}

interface EquationQuestion {
  fn: 'cos' | 'sin';
  targetValueLatex: string;
  solutionPoints: TrigoPoint[];
}

export function Game2Values({
  equationsUnlocked,
  secondeMode,
  newlyUnlockedItems,
  onDismissUnlock,
  onAnswer,
}: Game2ValuesProps) {
  const [subMode, setSubMode] = useState<'qcm' | 'equations'>('qcm');
  const [localStreak, setLocalStreak] = useState<number>(0);

  // État pour le mode QCM Valeurs remarquables
  const [qcmQuestion, setQcmQuestion] = useState<QcmQuestion | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [qcmStatus, setQcmStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // État pour le mode Équations trigonométriques
  const [eqQuestion, setEqQuestion] = useState<EquationQuestion | null>(null);
  const [selectedPointIds, setSelectedPointIds] = useState<string[]>([]);
  const [eqStatus, setEqStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const helpLevel = useMemo(() => {
    if (localStreak < 2) return 3;
    if (localStreak < 5) return 2;
    if (localStreak < 8) return 1;
    return 0;
  }, [localStreak]);

  // Points remarquables disponibles selon le mode (Seconde : [0 ; pi], 1re Spé : ]-pi ; pi])
  const remarkablePoints = useMemo(
    () =>
      ALL_TRIGO_POINTS.filter(
        (p) => p.isStandardRemarkable && (!secondeMode || p.k12 >= 0)
      ),
    [secondeMode]
  );

  // Génération d'une question QCM
  const generateQcmQuestion = useCallback(
    (excludeId?: string) => {
      const pool = remarkablePoints.filter((p) => p.id !== excludeId);
      const source = pool.length > 0 ? pool : remarkablePoints;
      const pt = source[Math.floor(Math.random() * source.length)];
      const fn: 'cos' | 'sin' = Math.random() < 0.5 ? 'cos' : 'sin';
      const correctVal = fn === 'cos' ? pt.cosLatex : pt.sinLatex;

      const distractors = new Set<string>();
      // Ajout systématique de l'opposé ou de la valeur croisée cos/sin comme piège pertinent
      const oppositeVal = correctVal.startsWith('-')
        ? correctVal.slice(1)
        : correctVal === '0'
        ? '1'
        : `-${correctVal}`;
      if (oppositeVal !== correctVal) distractors.add(oppositeVal);

      const swappedVal = fn === 'cos' ? pt.sinLatex : pt.cosLatex;
      if (swappedVal !== correctVal) distractors.add(swappedVal);

      while (distractors.size < 3) {
        const candidate =
          REMARKABLE_VALUES_LATEX[Math.floor(Math.random() * REMARKABLE_VALUES_LATEX.length)];
        if (candidate !== correctVal) {
          distractors.add(candidate);
        }
      }

      const choices = [correctVal, ...Array.from(distractors)].sort(() => Math.random() - 0.5);

      setQcmQuestion({
        point: pt,
        fn,
        correctLatex: correctVal,
        choices,
      });
      setSelectedChoice(null);
      setQcmStatus('idle');
    },
    [remarkablePoints]
  );

  // Génération d'une équation trigonométrique cos(x) = a ou sin(x) = a
  const generateEquationQuestion = useCallback(
    (excludeVal?: string) => {
      const fn: 'cos' | 'sin' = Math.random() < 0.5 ? 'cos' : 'sin';

      // Ensemble des valeurs de cos ou sin atteintes par les points remarquables autorisés
      const possibleValues = Array.from(
        new Set(remarkablePoints.map((p) => (fn === 'cos' ? p.cosLatex : p.sinLatex)))
      );
      const filteredValues = possibleValues.filter((v) => v !== excludeVal);
      const valuesPool = filteredValues.length > 0 ? filteredValues : possibleValues;

      const targetVal = valuesPool[Math.floor(Math.random() * valuesPool.length)];
      const solutions = remarkablePoints.filter(
        (p) => (fn === 'cos' ? p.cosLatex : p.sinLatex) === targetVal
      );

      setEqQuestion({
        fn,
        targetValueLatex: targetVal,
        solutionPoints: solutions,
      });
      setSelectedPointIds([]);
      setEqStatus('idle');
    },
    [remarkablePoints]
  );

  useEffect(() => {
    generateQcmQuestion();
    generateEquationQuestion();
  }, [secondeMode, generateQcmQuestion, generateEquationQuestion]);

  // Validation d'une réponse QCM
  const handleSelectQcmChoice = (choice: string) => {
    if (qcmStatus !== 'idle' || !qcmQuestion) return;

    setSelectedChoice(choice);
    const isCorrect = choice === qcmQuestion.correctLatex;

    if (isCorrect) {
      setQcmStatus('correct');
      setLocalStreak((s) => s + 1);
    } else {
      setQcmStatus('wrong');
      setLocalStreak((s) => Math.max(0, s - 2));
    }

    onAnswer(isCorrect, 'game2_qcm', helpLevel);
  };

  // Sélection / désélection d'un point sur le cercle en mode Équations
  const handleToggleEquationPoint = (pt: TrigoPoint) => {
    if (eqStatus !== 'idle' || !eqQuestion) return;

    setSelectedPointIds((prev) =>
      prev.includes(pt.id) ? prev.filter((id) => id !== pt.id) : [...prev, pt.id]
    );
  };

  // Validation de l'équation trigonométrique
  const handleValidateEquation = () => {
    if (eqStatus !== 'idle' || !eqQuestion || selectedPointIds.length === 0) return;

    const expectedIds = eqQuestion.solutionPoints.map((p) => p.id);
    const isCorrect =
      selectedPointIds.length === expectedIds.length &&
      expectedIds.every((id) => selectedPointIds.includes(id));

    if (isCorrect) {
      setEqStatus('correct');
      setLocalStreak((s) => s + 1);
    } else {
      setEqStatus('wrong');
      setLocalStreak((s) => Math.max(0, s - 2));
    }

    onAnswer(isCorrect, 'game2_eq', helpLevel);
  };

  const handleRequestHint = () => {
    setLocalStreak((s) => Math.max(0, s - 2));
  };

  const isEquationsNew = newlyUnlockedItems.includes('game2_equations');

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
      {/* Sélecteur de sous-mode compact */}
      <div className="shrink-0 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setSubMode('qcm')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-semibold transition-all ${
            subMode === 'qcm'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300'
          }`}
        >
          <Calculator className="h-3.5 w-3.5" />
          1. Valeurs remarquables (cos / sin)
        </button>

        <button
          type="button"
          disabled={!equationsUnlocked}
          onClick={() => {
            setSubMode('equations');
            onDismissUnlock('game2_equations');
          }}
          title={
            equationsUnlocked
              ? 'Résoudre des équations cos(x) = a et sin(x) = a sur le cercle'
              : 'Obtiens 10 bonnes réponses en Valeurs remarquables pour débloquer les équations'
          }
          className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-semibold transition-all ${
            !equationsUnlocked
              ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              : isEquationsNew
              ? 'bg-white text-indigo-700 border-2 border-emerald-500 ring-2 ring-emerald-400/40'
              : subMode === 'equations'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300'
          }`}
        >
          {isEquationsNew && <UnlockPointer />}
          {equationsUnlocked ? (
            <Target className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
          2. Résoudre des équations
        </button>
      </div>

      {/* --- MODE A : VALEURS REMARQUABLES (QCM) --- */}
      {subMode === 'qcm' && qcmQuestion && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                Lecture sur les axes
              </span>
              <span className="text-xs font-medium text-slate-500">
                {qcmQuestion.fn === 'cos'
                  ? 'Cosinus = abscisse (axe horizontal)'
                  : 'Sinus = ordonnée (axe vertical)'}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 py-4 text-center">
              <MathDisplay
                latex={`\\${qcmQuestion.fn}\\left(${qcmQuestion.point.radLatex}\\right) = \\text{ ?}`}
                className="text-3xl font-bold text-indigo-700"
              />
            </div>

            {/* Grille des 4 propositions */}
            <div className="grid grid-cols-2 gap-2.5">
              {qcmQuestion.choices.map((choice) => {
                let style =
                  'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40';
                if (qcmStatus !== 'idle') {
                  if (choice === qcmQuestion.correctLatex) {
                    style =
                      'border-emerald-500 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500/30';
                  } else if (choice === selectedChoice) {
                    style = 'border-rose-500 bg-rose-100 text-rose-900';
                  } else {
                    style = 'border-slate-200 bg-slate-50 text-slate-400 opacity-70';
                  }
                }

                return (
                  <button
                    key={choice}
                    disabled={qcmStatus !== 'idle'}
                    onClick={() => handleSelectQcmChoice(choice)}
                    className={`rounded-xl border py-3 text-lg font-bold transition-all ${style}`}
                  >
                    <MathDisplay latex={choice} />
                  </button>
                );
              })}
            </div>

            {qcmStatus === 'correct' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900 space-y-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Exact !
                </p>
                <p className="text-xs">
                  Pour <MathDisplay latex={qcmQuestion.point.radLatex} /> :{' '}
                  <MathDisplay latex={`\\cos = ${qcmQuestion.point.cosLatex}`} /> et{' '}
                  <MathDisplay latex={`\\sin = ${qcmQuestion.point.sinLatex}`} />.
                </p>
                <button
                  onClick={() => generateQcmQuestion(qcmQuestion.point.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Question suivante <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {qcmStatus === 'wrong' && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-900 space-y-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <XCircle className="h-4 w-4 text-rose-600" /> Pas tout à fait...
                </p>
                <p className="text-xs">
                  Observe la projection du point orange sur l'axe{' '}
                  {qcmQuestion.fn === 'cos' ? 'horizontal (cos)' : 'vertical (sin)'} :{' '}
                  <MathDisplay
                    latex={`\\${qcmQuestion.fn}\\left(${qcmQuestion.point.radLatex}\\right) = ${qcmQuestion.correctLatex}`}
                  />
                  .
                </p>
                <button
                  onClick={() => generateQcmQuestion(qcmQuestion.point.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Continuer <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 h-full min-h-0">
            <UnitCircle
              activePoints={remarkablePoints}
              helpLevel={helpLevel}
              interactive={false}
              highlightedPointId={qcmQuestion.point.id}
              feedbackStatus={qcmStatus}
              onRequestHint={handleRequestHint}
            />
          </div>
        </div>
      )}

      {/* --- MODE B : ÉQUATIONS TRIGONOMÉTRIQUES --- */}
      {subMode === 'equations' && eqQuestion && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                Résolution sur {secondeMode ? '[0 ; π]' : ']-π ; π]'}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {selectedPointIds.length} point{selectedPointIds.length > 1 ? 's' : ''} sélectionné
                {selectedPointIds.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 py-4 text-center">
              <MathDisplay
                latex={`\\${eqQuestion.fn}(x) = ${eqQuestion.targetValueLatex}`}
                className="text-3xl font-bold text-indigo-700"
              />
            </div>

            {eqStatus === 'idle' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Clique sur <strong>tous les points</strong> du cercle ayant pour{' '}
                  {eqQuestion.fn === 'cos' ? 'abscisse' : 'ordonnée'}{' '}
                  <MathDisplay latex={eqQuestion.targetValueLatex} /> (il peut y avoir 1 ou 2
                  solutions), puis valide.
                </p>

                <button
                  type="button"
                  disabled={selectedPointIds.length === 0}
                  onClick={handleValidateEquation}
                  className={`w-full rounded-xl py-2.5 text-xs font-bold transition-all ${
                    selectedPointIds.length === 0
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                  }`}
                >
                  Valider mes solutions ({selectedPointIds.length})
                </button>
              </div>
            )}

            {eqStatus === 'correct' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900 space-y-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Parfait !
                </p>
                <p className="text-xs">
                  {eqQuestion.solutionPoints.length === 1 ? (
                    <>
                      L'unique solution sur {secondeMode ? '[0 ; π]' : ']-π ; π]'} est{' '}
                      <MathDisplay latex={`x = ${eqQuestion.solutionPoints[0].radLatex}`} />.
                    </>
                  ) : (
                    <>
                      Les deux solutions sur {secondeMode ? '[0 ; π]' : ']-π ; π]'} sont{' '}
                      <MathDisplay latex={`x_1 = ${eqQuestion.solutionPoints[0].radLatex}`} /> et{' '}
                      <MathDisplay latex={`x_2 = ${eqQuestion.solutionPoints[1].radLatex}`} />.
                    </>
                  )}
                </p>
                <button
                  onClick={() => generateEquationQuestion(eqQuestion.targetValueLatex)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Équation suivante <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {eqStatus === 'wrong' && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-900 space-y-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <XCircle className="h-4 w-4 text-rose-600" /> Incomplet ou inexact...
                </p>
                <p className="text-xs">
                  {eqQuestion.solutionPoints.length === 1 ? (
                    <>
                      La solution attendue (en orange) est{' '}
                      <MathDisplay latex={`x = ${eqQuestion.solutionPoints[0].radLatex}`} />.
                    </>
                  ) : (
                    <>
                      Les deux solutions attendues (en orange) sont{' '}
                      <MathDisplay latex={`x_1 = ${eqQuestion.solutionPoints[0].radLatex}`} /> et{' '}
                      <MathDisplay latex={`x_2 = ${eqQuestion.solutionPoints[1].radLatex}`} />.
                    </>
                  )}
                </p>
                <button
                  onClick={() => generateEquationQuestion(eqQuestion.targetValueLatex)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Continuer <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 h-full min-h-0">
            <UnitCircle
              activePoints={remarkablePoints}
              helpLevel={helpLevel}
              interactive={eqStatus === 'idle'}
              selectedPointIds={selectedPointIds}
              highlightedPointId={
                eqStatus === 'wrong' ? eqQuestion.solutionPoints[0]?.id || null : null
              }
              secondaryHighlightId={
                eqStatus === 'wrong' ? eqQuestion.solutionPoints[1]?.id || null : null
              }
              feedbackStatus={eqStatus}
              onRequestHint={handleRequestHint}
              onSelectPoint={handleToggleEquationPoint}
            />
          </div>
        </div>
      )}
    </div>
  );
}