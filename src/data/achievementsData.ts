import { Achievement } from '../types/game';

export const INITIAL_ACHIEVEMENTS: Omit<Achievement, 'unlocked' | 'unlockedAt'>[] = [
  {
    id: 'first_step',
    title: 'Premier tour de piste',
    description: 'Valider ta toute première réponse juste sur le cercle.',
    icon: 'Compass',
  },
  {
    id: 'tier_pi4_master',
    title: 'La diagonale du carré',
    description: 'Maîtriser le palier π/4 dans le mini-jeu des radians.',
    icon: 'Square',
  },
  {
    id: 'tier_pi6_master',
    title: 'L’horloger du cercle',
    description: 'Maîtriser tous les multiples de π/6 et débloquer le Mini-jeu 2.',
    icon: 'Clock',
  },
  {
    id: 'tier_pi12_master',
    title: 'Chirurgien du radian',
    description: 'Dompter le palier ultime des multiples de π/12.',
    icon: 'Crosshair',
  },
  {
    id: 'no_help_win',
    title: 'Sans filet !',
    description: 'Réussir une question lorsque toutes les aides visuelles ont disparu.',
    icon: 'EyeOff',
  },
  {
    id: 'streak_5',
    title: 'Sur une lancée',
    description: 'Enchaîner 5 bonnes réponses consécutives sans erreur.',
    icon: 'Flame',
  },
  {
    id: 'streak_15',
    title: 'Inarrêtable',
    description: 'Enchaîner 15 bonnes réponses consécutives sans erreur.',
    icon: 'Zap',
  },
  {
    id: 'values_explorer',
    title: 'Abscisse et Ordonnée',
    description: 'Obtenir 10 bonnes réponses au Mini-jeu 2 (Cosinus & Sinus).',
    icon: 'Target',
  },
  {
    id: 'equation_solver',
    title: 'Double solution',
    description: 'Résoudre 5 équations trigonométriques sur ]-π ; π].',
    icon: 'GitFork',
  },
  {
    id: 'formula_master',
    title: 'Maître des symétries',
    description: 'Valider 10 formules d’angles associés dans le Mini-jeu 3.',
    icon: 'Sparkles',
  },
  {
    id: 'winding_master',
    title: 'Bobine de fil',
    description:
      'Débloquer le mode Grand enroulement (en validant π/12 à 8/8) puis réussir 5 fractions pπ/q quelconques.',
    icon: 'Compass',
  },
  {
    id: 'trigo_flash',
    title: 'Éclair trigonométrique',
    description: 'Enchaîner 4 bonnes réponses consécutives en moins de 10 secondes en Mode Défi.',
    icon: 'Zap',
  },
  {
    id: 'challenge_champion',
    title: 'Mention Très Bien',
    description: 'Dépasser 1 500 points en mode Sprint ou 15 bonnes réponses en mode Survie.',
    icon: 'Award',
  },
];