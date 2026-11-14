import React, { useState, useEffect } from 'react';
import { HelpCircle, Eye } from 'lucide-react';
import type { TrigoPoint } from '../types/game';
import { MathDisplay } from './MathDisplay';

export type SymmetryType = 'x' | 'y' | 'origin' | 'bisector' | null;

interface UnitCircleProps {
  activePoints: TrigoPoint[];
  helpLevel: number;
  interactive: boolean;
  selectedPointId?: string | null;
  selectedPointIds?: string[];
  highlightedPointId?: string | null;
  secondaryHighlightId?: string | null;
  symmetryType?: SymmetryType;
  feedbackStatus?: 'idle' | 'correct' | 'wrong';
  onRequestHint?: () => void;
  onSelectPoint?: (point: TrigoPoint) => void;
}

const CX = 250;
const CY = 250;
const R = 175;

function toSvgCoords(rad: number): { x: number; y: number } {
  return {
    x: CX + R * Math.cos(rad),
    y: CY - R * Math.sin(rad),
  };
}

function toLabelCoords(rad: number, offset = 30): { x: number; y: number } {
  return {
    x: CX + (R + offset) * Math.cos(rad),
    y: CY - (R + offset) * Math.sin(rad),
  };
}

export const UnitCircle: React.FC<UnitCircleProps> = ({
  activePoints,
  helpLevel,
  interactive,
  selectedPointId = null,
  selectedPointIds = [],
  highlightedPointId = null,
  secondaryHighlightId = null,
  symmetryType = null,
  feedbackStatus = 'idle',
  onRequestHint,
  onSelectPoint,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<TrigoPoint | null>(null);
  const [tempHintBoost, setTempHintBoost] = useState<number>(0);

  // Réinitialise le coup de pouce temporaire à chaque nouvelle question
  useEffect(() => {
    setTempHintBoost(0);
  }, [highlightedPointId, secondaryHighlightId, feedbackStatus]);

  const effectiveHelp = Math.min(3, helpLevel + tempHintBoost);

  const handleHintClick = () => {
    setTempHintBoost((b) => Math.min(3, b + 1));
    if (onRequestHint) onRequestHint();
  };

  // Point actif pour l'affichage des projections (point survolé ou point mis en évidence)
  const focusPoint =
    hoveredPoint ||
    activePoints.find((p) => p.id === highlightedPointId) ||
    activePoints.find((p) => p.id === selectedPointId) ||
    null;

  return (
    <div className="flex flex-col items-center justify-center h-full rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
      {/* Barre supérieure compacte du cercle (niveau d'aide + coup de pouce) */}
      <div className="w-full flex items-center justify-between gap-2 px-1 pb-1">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Eye className="h-3.5 w-3.5 text-indigo-500" />
          <span>
            Repères :{' '}
            <strong className="text-slate-700">
              {effectiveHelp === 3
                ? 'Complets'
                : effectiveHelp === 2
                ? 'Quadrants & angles'
                : effectiveHelp === 1
                ? 'Points seuls'
                : 'Cercle nu'}
            </strong>
          </span>
        </div>

        {interactive && effectiveHelp < 3 && (
          <button
            type="button"
            onClick={handleHintClick}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Coup de pouce
          </button>
        )}
      </div>

      {/* SVG du cercle trigonométrique calibré pour tenir à l'écran */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        <svg
          viewBox="0 0 500 500"
          className="w-full h-auto max-w-[min(100%,560px)] max-h-[calc(100vh-160px)] select-none overflow-visible"
        >
          {/* Grille légère de fond */}
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="2.2"
          />

          {/* Cercles concentriques d'aide visuelle (niveau >= 2) */}
          {effectiveHelp >= 2 && (
            <>
              <circle
                cx={CX}
                cy={CY}
                r={R * 0.5}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1={CX - R}
                y1={CY - R}
                x2={CX + R}
                y2={CY + R}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <line
                x1={CX - R}
                y1={CY + R}
                x2={CX + R}
                y2={CY - R}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            </>
          )}

          {/* Axes principaux (cosinus horizontal, sinus vertical) */}
          <line
            x1={CX - R - 28}
            y1={CY}
            x2={CX + R + 32}
            y2={CY}
            stroke="#475569"
            strokeWidth="1.5"
          />
          <polygon
            points={`${CX + R + 34},${CY} ${CX + R + 26},${CY - 4} ${CX + R + 26},${CY + 4}`}
            fill="#475569"
          />

          <line
            x1={CX}
            y1={CY + R + 28}
            x2={CX}
            y2={CY - R - 32}
            stroke="#475569"
            strokeWidth="1.5"
          />
          <polygon
            points={`${CX},${CY - R - 34} ${CX - 4},${CY - R - 26} ${CX + 4},${CY - R - 26}`}
            fill="#475569"
          />

          {/* Noms des axes */}
          <text
            x={CX + R + 36}
            y={CY + 4}
            fontSize="12"
            fontWeight="700"
            fill="#475569"
          >
            cos
          </text>
          <text
            x={CX + 8}
            y={CY - R - 24}
            fontSize="12"
            fontWeight="700"
            fill="#475569"
          >
            sin
          </text>

          {/* Repères gradués 1/2 et -1/2 sur les axes (niveau >= 2) */}
          {effectiveHelp >= 2 && (
            <g fill="#64748b" fontSize="10" fontWeight="600">
              <line x1={CX + R * 0.5} y1={CY - 4} x2={CX + R * 0.5} y2={CY + 4} stroke="#64748b" />
              <text x={CX + R * 0.5 - 8} y={CY + 15}>
                1/2
              </text>

              <line x1={CX - R * 0.5} y1={CY - 4} x2={CX - R * 0.5} y2={CY + 4} stroke="#64748b" />
              <text x={CX - R * 0.5 - 12} y={CY + 15}>
                -1/2
              </text>

              <line x1={CX - 4} y1={CY - R * 0.5} x2={CX + 4} y2={CY - R * 0.5} stroke="#64748b" />
              <text x={CX + 7} y={CY - R * 0.5 + 3}>
                1/2
              </text>

              <line x1={CX - 4} y1={CY + R * 0.5} x2={CX + 4} y2={CY + R * 0.5} stroke="#64748b" />
              <text x={CX + 7} y={CY + R * 0.5 + 3}>
                -1/2
              </text>
            </g>
          )}

          {/* Tracé d'axe de symétrie pour les angles associés */}
          {symmetryType === 'x' && (
            <line
              x1={CX - R - 18}
              y1={CY}
              x2={CX + R + 18}
              y2={CY}
              stroke="#6366f1"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
          )}
          {symmetryType === 'y' && (
            <line
              x1={CX}
              y1={CY - R - 18}
              x2={CX}
              y2={CY + R + 18}
              stroke="#6366f1"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
          )}
          {symmetryType === 'origin' &&
            highlightedPointId &&
            secondaryHighlightId && (() => {
              const p1 = activePoints.find((p) => p.id === highlightedPointId);
              const p2 = activePoints.find((p) => p.id === secondaryHighlightId);
              if (!p1 || !p2) return null;
              const c1 = toSvgCoords(p1.rad);
              const c2 = toSvgCoords(p2.rad);
              return (
                <line
                  x1={c1.x}
                  y1={c1.y}
                  x2={c2.x}
                  y2={c2.y}
                  stroke="#6366f1"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
              );
            })()}
          {symmetryType === 'bisector' && (
            <line
              x1={CX - R * 0.82}
              y1={CY + R * 0.82}
              x2={CX + R * 0.82}
              y2={CY - R * 0.82}
              stroke="#8b5cf6"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          )}

          {/* Rayons et projections orthogonales du point survolé ou ciblé */}
          {focusPoint && effectiveHelp >= 1 && (() => {
            const pt = toSvgCoords(focusPoint.rad);
            return (
              <g pointerEvents="none">
                <line
                  x1={CX}
                  y1={CY}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#6366f1"
                  strokeWidth="1.8"
                />
                <line
                  x1={pt.x}
                  y1={pt.y}
                  x2={pt.x}
                  y2={CY}
                  stroke="#0ea5e9"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <line
                  x1={pt.x}
                  y1={pt.y}
                  x2={CX}
                  y2={pt.y}
                  stroke="#f43f5e"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              </g>
            );
          })()}

          {/* Points du cercle trigonométrique */}
          {activePoints.map((pt) => {
            const coords = toSvgCoords(pt.rad);
            const labelPos = toLabelCoords(pt.rad, 28);

            const isSelected =
              pt.id === selectedPointId || selectedPointIds.includes(pt.id);
            const isHighlighted = pt.id === highlightedPointId;
            const isSecondary = pt.id === secondaryHighlightId;

            let fill = '#ffffff';
            let stroke = '#4f46e5';
            let radius = 6;

            if (isSelected) {
              if (feedbackStatus === 'correct') {
                fill = '#10b981';
                stroke = '#047857';
                radius = 8.5;
              } else if (feedbackStatus === 'wrong') {
                fill = '#ef4444';
                stroke = '#b91c1c';
                radius = 8.5;
              } else {
                fill = '#4f46e5';
                stroke = '#312e81';
                radius = 8;
              }
            } else if (isHighlighted) {
              fill = '#f97316';
              stroke = '#c2410c';
              radius = 8.5;
            } else if (isSecondary) {
              fill = '#8b5cf6';
              stroke = '#5b21b6';
              radius = 8;
            } else if (hoveredPoint?.id === pt.id && interactive) {
              fill = '#6366f1';
              stroke = '#312e81';
              radius = 8;
            }

            // Affichage des étiquettes selon le niveau d'aide
            const showLabel =
              isSelected ||
              isHighlighted ||
              isSecondary ||
              effectiveHelp === 3 ||
              (effectiveHelp === 2 && pt.k12 % 3 === 0);

            return (
              <g
                key={pt.id}
                onMouseEnter={() => interactive && setHoveredPoint(pt)}
                onMouseLeave={() => setHoveredPoint(null)}
                onClick={() => {
                  if (interactive && onSelectPoint) {
                    onSelectPoint(pt);
                  }
                }}
                className={interactive ? 'cursor-pointer' : ''}
              >
                {/* Zone de clic agrandie invisible pour faciliter la sélection */}
                <circle cx={coords.x} cy={coords.y} r={15} fill="transparent" />

                {/* Point visible */}
                <circle
                  cx={coords.x}
                  cy={coords.y}
                  r={radius}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2.2"
                  className="transition-all duration-150"
                />

                {/* Étiquette de mesure principale (agrandie lors de la réponse) */}
                {showLabel && (() => {
                  const isEmphasized = isSelected || isHighlighted || isSecondary;
                  const boxW = isEmphasized ? 84 : 56;
                  const boxH = isEmphasized ? 38 : 28;
                  const adjustedLabelPos = isEmphasized
                    ? toLabelCoords(pt.rad, 34)
                    : labelPos;

                  let badgeStyle = 'text-[11px] font-bold text-slate-700';
                  if (isSelected) {
                    badgeStyle =
                      feedbackStatus === 'correct'
                        ? 'text-base font-extrabold text-emerald-800 bg-emerald-100/95 border border-emerald-400 rounded-lg px-1.5 py-0.5 shadow-xs'
                        : feedbackStatus === 'wrong'
                        ? 'text-base font-extrabold text-rose-800 bg-rose-100/95 border border-rose-400 rounded-lg px-1.5 py-0.5 shadow-xs'
                        : 'text-base font-extrabold text-indigo-800 bg-indigo-100/95 border border-indigo-300 rounded-lg px-1.5 py-0.5 shadow-xs';
                  } else if (isHighlighted) {
                    badgeStyle =
                      'text-base font-extrabold text-orange-800 bg-orange-100/95 border border-orange-400 rounded-lg px-1.5 py-0.5 shadow-xs';
                  } else if (isSecondary) {
                    badgeStyle =
                      'text-base font-extrabold text-purple-800 bg-purple-100/95 border border-purple-400 rounded-lg px-1.5 py-0.5 shadow-xs';
                  }

                  return (
                    <foreignObject
                      x={adjustedLabelPos.x - boxW / 2}
                      y={adjustedLabelPos.y - boxH / 2}
                      width={boxW}
                      height={boxH}
                      pointerEvents="none"
                    >
                      <div className="flex h-full w-full items-center justify-center">
                        <span className={`transition-all duration-150 ${badgeStyle}`}>
                          <MathDisplay latex={pt.radLatex} />
                        </span>
                      </div>
                    </foreignObject>
                  );
                })()}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};