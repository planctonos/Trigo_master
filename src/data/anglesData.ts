export type AngleTier = 'pi' | 'pi_2' | 'pi_4' | 'pi_3' | 'pi_6' | 'pi_12';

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

export const TIER_ORDER: AngleTier[] = ['pi', 'pi_2', 'pi_4', 'pi_3', 'pi_6', 'pi_12'];

export const TIER_LABELS: Record<AngleTier, { title: string; subtitle: string; latex: string }> = {
  pi: {
    title: 'Palier 1 : Demi-tours',
    subtitle: 'Multiples de π',
    latex: '0,\\; \\pm\\pi,\\; \\pm 2\\pi'
  },
  pi_2: {
    title: 'Palier 2 : Quarts de tour',
    subtitle: 'Multiples de π/2',
    latex: '\\frac{\\pi}{2}',
  },
  pi_4: {
    title: 'Palier 3 : Huitièmes de tour',
    subtitle: 'Multiples de π/4',
    latex: '\\frac{\\pi}{4}',
  },
  pi_3: {
    title: 'Palier 4 : Sixièmes de tour',
    subtitle: 'Multiples de π/3',
    latex: '\\frac{\\pi}{3}',
  },
  pi_6: {
    title: 'Palier 5 : Douzièmes de tour',
    subtitle: 'Tous les multiples de π/6',
    latex: '\\frac{\\pi}{6}',
  },
  pi_12: {
    title: 'Palier Ultime : Précision chirurgicale',
    subtitle: 'Multiples de π/12',
    latex: '\\frac{\\pi}{12}',
  },
};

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

function formatPiFractionLatex(k12: number): string {
  if (k12 === 0) return '0';
  if (k12 === 12) return '\\pi';
  if (k12 === -12) return '-\\pi';

  const sign = k12 < 0 ? '-' : '';
  const absK = Math.abs(k12);
  const divisor = gcd(absK, 12);
  const num = absK / divisor;
  const den = 12 / divisor;

  const numStr = num === 1 ? '\\pi' : `${num}\\pi`;
  if (den === 1) return `${sign}${numStr}`;
  return `${sign}\\frac{${numStr}}{${den}}`;
}

function getTierForK12(k12: number): AngleTier {
  const absK = Math.abs(k12);
  if (absK % 12 === 0) return 'pi';
  if (absK % 6 === 0) return 'pi_2';
  if (absK % 3 === 0) return 'pi_4';
  if (absK % 4 === 0) return 'pi_3';
  if (absK % 2 === 0) return 'pi_6';
  return 'pi_12';
}

const EXACT_VALUES: Record<number, { cos: string; sin: string }> = {
  0: { cos: '1', sin: '0' },
  1: { cos: '\\frac{\\sqrt{6}+\\sqrt{2}}{4}', sin: '\\frac{\\sqrt{6}-\\sqrt{2}}{4}' },
  2: { cos: '\\frac{\\sqrt{3}}{2}', sin: '\\frac{1}{2}' },
  3: { cos: '\\frac{\\sqrt{2}}{2}', sin: '\\frac{\\sqrt{2}}{2}' },
  4: { cos: '\\frac{1}{2}', sin: '\\frac{\\sqrt{3}}{2}' },
  5: { cos: '\\frac{\\sqrt{6}-\\sqrt{2}}{4}', sin: '\\frac{\\sqrt{6}+\\sqrt{2}}{4}' },
  6: { cos: '0', sin: '1' },
  7: { cos: '-\\frac{\\sqrt{6}-\\sqrt{2}}{4}', sin: '\\frac{\\sqrt{6}+\\sqrt{2}}{4}' },
  8: { cos: '-\\frac{1}{2}', sin: '\\frac{\\sqrt{3}}{2}' },
  9: { cos: '-\\frac{\\sqrt{2}}{2}', sin: '\\frac{\\sqrt{2}}{2}' },
  10: { cos: '-\\frac{\\sqrt{3}}{2}', sin: '\\frac{1}{2}' },
  11: { cos: '-\\frac{\\sqrt{6}+\\sqrt{2}}{4}', sin: '\\frac{\\sqrt{6}-\\sqrt{2}}{4}' },
  12: { cos: '-1', sin: '0' },
  [-11]: { cos: '-\\frac{\\sqrt{6}+\\sqrt{2}}{4}', sin: '-\\frac{\\sqrt{6}-\\sqrt{2}}{4}' },
  [-10]: { cos: '-\\frac{\\sqrt{3}}{2}', sin: '-\\frac{1}{2}' },
  [-9]: { cos: '-\\frac{\\sqrt{2}}{2}', sin: '-\\frac{\\sqrt{2}}{2}' },
  [-8]: { cos: '-\\frac{1}{2}', sin: '-\\frac{\\sqrt{3}}{2}' },
  [-7]: { cos: '-\\frac{\\sqrt{6}-\\sqrt{2}}{4}', sin: '-\\frac{\\sqrt{6}+\\sqrt{2}}{4}' },
  [-6]: { cos: '0', sin: '-1' },
  [-5]: { cos: '\\frac{\\sqrt{6}-\\sqrt{2}}{4}', sin: '-\\frac{\\sqrt{6}+\\sqrt{2}}{4}' },
  [-4]: { cos: '\\frac{1}{2}', sin: '-\\frac{\\sqrt{3}}{2}' },
  [-3]: { cos: '\\frac{\\sqrt{2}}{2}', sin: '-\\frac{\\sqrt{2}}{2}' },
  [-2]: { cos: '\\frac{\\sqrt{3}}{2}', sin: '-\\frac{1}{2}' },
  [-1]: { cos: '\\frac{\\sqrt{6}+\\sqrt{2}}{4}', sin: '-\\frac{\\sqrt{6}-\\sqrt{2}}{4}' },
};

// Les 24 points de ]-pi ; pi] indexés par k12 de -11 à 12
export const ALL_TRIGO_POINTS: TrigoPoint[] = Array.from({ length: 24 }, (_, idx) => {
  const k12 = idx - 11; // -11 à 12
  const rad = (k12 * Math.PI) / 12;
  const tier = getTierForK12(k12);
  return {
    id: `pt_${k12}`,
    k12,
    rad,
    radLatex: formatPiFractionLatex(k12),
    cosLatex: EXACT_VALUES[k12].cos,
    sinLatex: EXACT_VALUES[k12].sin,
    cosVal: Math.cos(rad),
    sinVal: Math.sin(rad),
    tier,
    isStandardRemarkable: tier !== 'pi_12',
  };
});

/** Retourne tous les points actifs jusqu'au palier donné (inclus) */
export function getPointsUpToTier(maxTier: AngleTier, secondeMode = false): TrigoPoint[] {
  const maxIndex = TIER_ORDER.indexOf(maxTier);
  return ALL_TRIGO_POINTS.filter((pt) => {
    const ptIndex = TIER_ORDER.indexOf(pt.tier);
    if (ptIndex > maxIndex) return false;
    // En mode Seconde : uniquement [0 ; pi]
    if (secondeMode && pt.k12 < 0) return false;
    return true;
  });
}

/** Valeurs remarquables classiques pour les QCM du mini-jeu 2 */
export const REMARKABLE_VALUES_LATEX = [
  '0',
  '1',
  '-1',
  '\\frac{1}{2}',
  '-\\frac{1}{2}',
  '\\frac{\\sqrt{2}}{2}',
  '-\\frac{\\sqrt{2}}{2}',
  '\\frac{\\sqrt{3}}{2}',
  '-\\frac{\\sqrt{3}}{2}',
];