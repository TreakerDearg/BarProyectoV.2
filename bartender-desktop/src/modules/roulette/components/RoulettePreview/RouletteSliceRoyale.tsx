import type { RouletteRarity } from "../../types/roulette";
import { RARITY_META, formatShortLabel } from "../../utils/rouletteMath";

interface Props {
  index?: number;
  startAngle: number;
  sliceAngle: number;
  label: string;
  rarity: RouletteRarity | string;
  isWinner?: boolean;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export default function RouletteSliceRoyale({
  index = 0,
  startAngle,
  sliceAngle,
  label,
  rarity = "COMMON",
  isWinner = false,
}: Props) {
  const radius = 94;
  const center = 100;
  const meta = RARITY_META[rarity as RouletteRarity] ?? RARITY_META.COMMON;
  const fillColor = index % 2 === 0 ? meta.slicePair[0] : meta.slicePair[1];

  const isFullCircle = sliceAngle >= 359.99;
  const start = polarToCartesian(center, center, radius, startAngle);
  const end = polarToCartesian(center, center, radius, startAngle + sliceAngle);
  const largeArcFlag = sliceAngle > 180 ? 1 : 0;

  const pathData = isFullCircle
    ? `M ${center} ${center - radius} A ${radius} ${radius} 0 1 1 ${center - 0.01} ${center - radius} Z`
    : `M ${center} ${center} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y} Z`;

  const midAngle = startAngle + sliceAngle / 2;
  const textRadius = radius * 0.63;
  const textPos = polarToCartesian(center, center, textRadius, midAngle);
  const displayLabel = formatShortLabel(label, sliceAngle);

  // Flip label orientation on the lower half so text never reads upside-down
  const normalizedMid = ((midAngle % 360) + 360) % 360;
  const textRotation =
    normalizedMid > 90 && normalizedMid < 270 ? normalizedMid + 90 : normalizedMid - 90;

  const fontSize =
    sliceAngle >= 55 ? 4.4 : sliceAngle >= 30 ? 3.8 : sliceAngle >= 18 ? 3.2 : 2.6;

  return (
    <g>
      <path
        d={pathData}
        fill={fillColor}
        stroke={isWinner ? "#F0B429" : "rgba(9, 9, 11, 0.72)"}
        strokeWidth={isWinner ? 1.8 : 0.7}
        opacity={isWinner ? 1 : 0.96}
      />

      {!isFullCircle && (
        <path
          d={`M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`}
          fill="none"
          stroke={meta.hex}
          strokeWidth={isWinner ? 2.4 : 1.3}
          opacity={isWinner ? 1 : 0.85}
        />
      )}

      {sliceAngle >= 11 && (
        <text
          x={textPos.x}
          y={textPos.y}
          fill="#FAFAFA"
          fontSize={fontSize}
          fontWeight="700"
          textAnchor="middle"
          dominantBaseline="central"
          transform={`rotate(${textRotation} ${textPos.x} ${textPos.y})`}
          className="pointer-events-none select-none"
          style={{
            letterSpacing: "0.04em",
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.85)",
          }}
        >
          {displayLabel}
        </text>
      )}
    </g>
  );
}
