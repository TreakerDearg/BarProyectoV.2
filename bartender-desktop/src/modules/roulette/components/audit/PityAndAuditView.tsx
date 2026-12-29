import type { RouletteConfig, RouletteLogEntry } from "../../types/roulette";
import PityVault from "../PityVault";
import RouletteLogs from "../RouletteLogs";
import TicketRedeemCard from "./TicketRedeemCard";

interface PityAndAuditViewProps {
  config: RouletteConfig;
  logs: RouletteLogEntry[];
  onConfigSaved: (next: RouletteConfig) => void;
  onRefreshLogs: () => void;
}

export default function PityAndAuditView({
  config,
  logs,
  onConfigSaved,
  onRefreshLogs,
}: PityAndAuditViewProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <div className="xl:col-span-5 space-y-4">
        <TicketRedeemCard onRedeemed={onRefreshLogs} />
        <PityVault config={config} onConfigSaved={onConfigSaved} />
      </div>

      <div className="xl:col-span-7">
        <RouletteLogs logs={logs} onRefresh={onRefreshLogs} />
      </div>
    </div>
  );
}
