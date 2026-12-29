interface Props {
  needleBounce?: boolean;
  isActive?: boolean;
}

export default function RoulettePointer({ needleBounce = false, isActive = false }: Props) {
  return (
    <div
      aria-hidden="true"
      className={`absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-none transition-transform duration-150 ${
        needleBounce ? "scale-110 -translate-y-0.5" : ""
      }`}
    >
      <svg width="26" height="30" viewBox="0 0 26 30" className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]">
        <path
          d="M 4 3 L 22 3 L 13 27 Z"
          fill="#F0B429"
          stroke="#18181B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle
          cx="13"
          cy="9"
          r="2.6"
          fill={isActive ? "#34D399" : "#18181B"}
        />
      </svg>
    </div>
  );
}
