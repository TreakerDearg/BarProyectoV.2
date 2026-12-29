import type { SpinPhase, RouletteDrink } from "../../types/roulette";
import type { ContiguousSlice } from "../../utils/rouletteMath";
import RouletteWheelRoyale from "./RouletteWheelRoyale";

interface Props {
  slices: ContiguousSlice[];
  phase: SpinPhase;
  targetAngle: number | null;
  onWheelLanded: () => void;
  revealedResult?: RouletteDrink | null;
  onSpinClick?: () => void;
}

export default function RoulettePreview({
  slices,
  phase,
  targetAngle,
  onWheelLanded,
  revealedResult,
  onSpinClick,
}: Props) {
  return (
    <div className="flex items-center justify-center w-full py-2">
      <RouletteWheelRoyale
        slices={slices}
        phase={phase}
        targetAngle={targetAngle}
        onLanded={onWheelLanded}
        revealedDrinkId={revealedResult?._id ?? null}
        onSpinClick={onSpinClick}
      />
    </div>
  );
}
