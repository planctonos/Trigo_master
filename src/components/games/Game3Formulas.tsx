import React, { useState, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { ALL_TRIGO_POINTS } from '../../data/anglesData';
import { UnitCircle, type SymmetryType } from '../UnitCircle';
import { MathDisplay } from '../MathDisplay';

interface FormulaQuestion {
  id: string;
  promptLatex: string;
  answerLatex: string;
  choices: string[];
  explanationLatex: string;
  /** k12 du point associé par rapport à x = pi/6 (k12 = 2) */
  associatedK12: number;
  /** Axe ou centre de symétrie tracé sur le cercle */
  symmetry: SymmetryType;
}

const FORMULAS_BANK: FormulaQuestion[] = [
  {
    id: 'cos_neg',
    promptLatex: '\\cos(-x)',
    answerLatex: '\\cos(x)',
    choices: ['\\cos(x)', '-\\cos(x)', '\\sin(x)', '-\\sin(x)'],
    explanationLatex: '\\text{Symétrie par rapport à l’axe des abscisses : même cosinus.}',
    associatedK12: -2,
    symmetry: 'x',
  },
  {
    id: 'sin_neg',
    promptLatex: '\\sin(-x)',
    answerLatex: '-\\sin(x)',
    choices: ['-\\sin(x)', '\\sin(x)', '\\cos(x)', '-\\cos(x)'],
    explanationLatex: '\\text{Symétrie par rapport à l’axe des abscisses : ordonnée opposée.}',
    associatedK12: -2,
    symmetry: 'x',
  },
  {
    id: 'cos_pi_minus',
    promptLatex: '\\cos(\\pi - x)',
    answerLatex: '-\\cos(x)',
    choices: ['-\\cos(x)', '\\cos(x)', '\\sin(x)', '-\\sin(x)'],
    explanationLatex: '\\text{Symétrie par rapport à l’axe des ordonnées : abscisse opposée.}',
    associatedK12: 10,
    symmetry: 'y',
  },
  {
    id: 'sin_pi_minus',
    promptLatex: '\\sin(\\pi - x)',
    answerLatex: '\\sin(x)',
    choices: ['\\sin(x)', '-\\sin(x)', '\\cos(x)', '-\\cos(x)'],
    explanationLatex: '\\text{Symétrie par rapport à l’axe des ordonnées : même sinus.}',
    associatedK12: 10,
    symmetry: 'y',
  },
  {
    id: 'cos_pi_plus',
    promptLatex: '\\cos(\\pi + x)',
    answerLatex: '-\\cos(x)',
    choices: ['-\\cos(x)', '\\cos(x)', '-\\sin(x)', '\\sin(x)'],
    explanationLatex: '\\text{Symétrie centrale par rapport à } O \\text{ : abscisse opposée.}',
    associatedK12: -10,
    symmetry: 'origin',
  },
  {
    id: 'sin_pi_plus',
    promptLatex: '\\sin(\\pi + x)',
    answerLatex: '-\\sin(x)',
    choices: ['-\\sin(x)', '\\sin(x)', '-\\cos(x)', '\\cos(x)'],
    explanationLatex: '\\text{Symétrie centrale par rapport à } O \\text{ : ordonnée opposée.}',
    associatedK12: -10,
    symmetry: 'origin',
  },
  {
    id: 'cos_half_minus',
    promptLatex: '\\cos\\left(\\frac{\\pi}{2} - x\\right)',
    answerLatex: '\\sin(x)',
    choices: ['\\sin(x)', '-\\sin(x)', '\\cos(x)', '-\\cos(x)'],
    explanationLatex: '\\text{Symétrie par rapport à la première bissectrice } y = x \\text{ : échange cos et sin.}',
    associatedK12: 4,
    symmetry: 'bisector',
  },
  {
    id: 'sin_half_minus',
    promptLatex: '\\sin\\left(\\frac{\\pi}{2} - x\\right)',
    answerLatex: '\\cos(x)',
    choices: ['\\cos(x)', '-\\cos(x)', '\\sin(x)', '-\\sin(x)'],
    explanationLatex: '\\text{Symétrie par rapport à la première bissectrice } y = x \\text{ : échange sin et cos.}',
    associatedK12: 4,
    symmetry: 'bisector',
  },
];

interface Game3FormulasProps {
  onAnswer: (isCorrect: boolean, helpLevel: number) => void;
}

export const Game3Formulas: React.FC<Game3FormulasProps> = ({ onAnswer }) => {
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [shuffledChoices, setShuffledChoices] = useState<string[]>(() =>
    [...FORMULAS_BANK[0].choices].sort(() => Math.random() - 0.5)
  );
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [localStreak, setLocalStreak] = useState<number>(0);

  const helpLevel = useMemo(() => {
    if (localStreak < 2) return 3;
    if (localStreak < 4) return 2;
    if (localStreak < 6) return 1;
    return 0;
  }, [localStreak]);

  const handleRequestHint = () => {
    setLocalStreak((s) => Math.max(0, s - 2));
  };

  const remarkablePoints = useMemo(
    () => ALL_TRIGO_POINTS.filter((p) => p.isStandardRemarkable),
    []
  );

  const currentQ = FORMULAS_BANK[questionIdx];

  const handleSelect = (choice: string) => {
    if (status !== 'idle') return;
    setSelectedChoice(choice);
    const isCorrect = choice === currentQ.answerLatex;

    if (isCorrect) {
      setStatus('correct');
      setLocalStreak((s) => s + 1);
    } else {
      setStatus('wrong');
      setLocalStreak((s) => Math.max(0, s - 2));
    }
    onAnswer(isCorrect, helpLevel);
  };

  const nextQuestion = () => {
    const nextIdx =
      (questionIdx + 1 + Math.floor(Math.random() * (FORMULAS_BANK.length - 1))) %
      FORMULAS_BANK.length;
    setQuestionIdx(nextIdx);
    setShuffledChoices([...FORMULAS_BANK[nextIdx].choices].sort(() => Math.random() - 0.5));
    setSelectedChoice(null);
    setStatus('idle');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div>
          <span className="inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-800">
            Angles associés & Symétries
          </span>
          <h3 className="mt-2 text-lg font-bold text-slate-800">
            Simplifie l’expression trigonométrique :
          </h3>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 py-5 text-center">
          <MathDisplay
            latex={`${currentQ.promptLatex} = \\text{ ?}`}
            className="text-3xl font-bold text-indigo-700"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {shuffledChoices.map((choice) => {
            let btnStyle = 'border-slate-200 bg-white hover:border-indigo-400 text-slate-800';
            if (status !== 'idle') {
              if (choice === currentQ.answerLatex) {
                btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20';
              } else if (choice === selectedChoice) {
                btnStyle = 'border-rose-500 bg-rose-50 text-rose-900';
              } else {
                btnStyle = 'border-slate-200 bg-slate-50 text-slate-400';
              }
            }

            return (
              <button
                key={choice}
                disabled={status !== 'idle'}
                onClick={() => handleSelect(choice)}
                className={`rounded-xl border py-4 text-lg font-semibold transition-all ${btnStyle}`}
              >
                <MathDisplay latex={choice} />
              </button>
            );
          })}
        </div>

        {status !== 'idle' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <p className="text-sm text-slate-700">
              <MathDisplay latex={currentQ.explanationLatex} />
            </p>
            <button
              onClick={nextQuestion}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Formule suivante <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="lg:col-span-7">
        <UnitCircle
          activePoints={remarkablePoints}
          helpLevel={helpLevel}
          interactive={false}
          highlightedPointId={helpLevel >= 1 || status !== 'idle' ? 'pt_2' : null}
          secondaryHighlightId={
            helpLevel >= 1 || status !== 'idle' ? `pt_${currentQ.associatedK12}` : null
          }
          symmetryType={status !== 'idle' ? currentQ.symmetry : null}
          onRequestHint={handleRequestHint}
        />
      </div>
    </div>
  );
};