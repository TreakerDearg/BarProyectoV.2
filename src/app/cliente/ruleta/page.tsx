"use client";

import { Sparkles, History, Award } from "lucide-react";
import { useRoulette } from "@/hooks/useRoulette";
import { RouletteHero } from "@/components/cliente/roulette/RouletteHero";
import { RouletteWheel } from "@/components/cliente/roulette/RouletteWheel";
import { RouletteSpinButton } from "@/components/cliente/roulette/RouletteSpinButton";
import { RouletteStatus } from "@/components/cliente/roulette/RouletteStatus";
import { RouletteResultModal } from "@/components/cliente/roulette/RouletteResultModal";
import { RouletteEmptyState } from "@/components/cliente/roulette/RouletteEmptyState";
import { RouletteErrorState } from "@/components/cliente/roulette/RouletteErrorState";
import styles from "./Ruleta.module.css";

const RARITY_LABELS: Record<string, string> = {
  COMMON: "Clásico",
  RARE: "Raro",
  EPIC: "Épico",
  LEGENDARY: "Legendario",
};

const RARITY_STYLE: Record<string, string> = {
  COMMON: styles.rarityCOMMON,
  RARE: styles.rarityRARE,
  EPIC: styles.rarityEPIC,
  LEGENDARY: styles.rarityLEGENDARY,
};

function RuletteLoadingSkeleton() {
  return (
    <div className={styles.loadingWrapper} aria-label="Cargando ruleta" role="status">
      <div className={styles.skeletonWheel} aria-hidden="true" />
      <div className={styles.skeletonLine} aria-hidden="true" />
      <div className={styles.skeletonButton} aria-hidden="true" />
      <span className="sr-only">Cargando…</span>
    </div>
  );
}

export default function RulettePage() {
  const {
    phase,
    drinks,
    result,
    history,
    isAddingToCart,
    spin,
    onAnimationComplete,
    addToCart,
    spinAgain,
    retry,
    dismissResult,
  } = useRoulette();

  if (phase === "loading") {
    return (
      <main className={styles.page}>
        <RuletteLoadingSkeleton />
      </main>
    );
  }

  if (phase === "empty") {
    return (
      <main className={styles.page}>
        <RouletteEmptyState />
      </main>
    );
  }

  if (phase === "error" && drinks.length === 0) {
    return (
      <main className={styles.page}>
        <RouletteErrorState onRetry={retry} />
      </main>
    );
  }

  const isModalOpen = phase === "result";
  const isSpinDisabled = phase === "spinning" || phase === "revealing";

  return (
    <main className={styles.page}>
      <div className={styles.splitContainer}>
        {/* Columna Izquierda: Escenario de la Rueda */}
        <section className={styles.wheelColumn}>
          <RouletteHero totalDrinks={drinks.length} />

          <div className={styles.wheelSection}>
            <RouletteWheel
              drinks={drinks}
              phase={phase}
              targetAngle={result?.targetAngle ?? null}
              onAnimationComplete={onAnimationComplete}
            />
          </div>

          <div className={styles.controls}>
            <RouletteStatus
              phase={phase}
              winnerName={result?.drink?.name}
              winnerRarity={result?.drink?.rarity}
            />
            <RouletteSpinButton
              phase={phase}
              onSpin={spin}
            />
          </div>
        </section>

        {/* Columna Derecha: Premios Disponibles e Historial */}
        <aside className={styles.infoColumn}>
          {/* Premios en esta ruleta */}
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <div className={styles.panelTitleWrap}>
                <div className={styles.panelIcon}>
                  <Award size={17} />
                </div>
                <div>
                  <h2 className={styles.panelTitle}>Premios de esta Noche</h2>
                  <span className={styles.panelSub}>
                    {drinks.length} tragos activos en juego
                  </span>
                </div>
              </div>
              <Sparkles size={16} className="text-[#F0B429]" />
            </div>

            <div className={styles.drinksList}>
              {drinks.map((drink) => {
                const rarity = (drink.rarity ?? "COMMON").toUpperCase();
                return (
                  <div key={drink._id} className={styles.drinkRow}>
                    <div className={styles.drinkRowLeft}>
                      <span className={styles.drinkName}>{drink.name}</span>
                      {drink.category && (
                        <span className={styles.drinkCat}>{drink.category}</span>
                      )}
                    </div>
                    <div className={styles.drinkRowRight}>
                      {typeof drink.probability === "number" && (
                        <span className={styles.probTag}>
                          {drink.probability.toFixed(0)}%
                        </span>
                      )}
                      <span className={`${styles.rarityPill} ${RARITY_STYLE[rarity] ?? styles.rarityCOMMON}`}>
                        {RARITY_LABELS[rarity] ?? rarity}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Historial de tiradas de la sesión */}
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <div className={styles.panelTitleWrap}>
                <div className={styles.panelIcon}>
                  <History size={17} />
                </div>
                <div>
                  <h2 className={styles.panelTitle}>Tus Últimas Tiradas</h2>
                  <span className={styles.panelSub}>
                    {history.length === 0
                      ? "Girá para registrar tu primer trago"
                      : `${history.length} ${history.length === 1 ? "giro" : "giros"} en esta sesión`}
                  </span>
                </div>
              </div>
            </div>

            {history.length > 0 && (
              <div className={styles.historyList}>
                {history.map((item) => {
                  const rarity = (item.rarity ?? "COMMON").toUpperCase();
                  return (
                    <div key={item.id} className={styles.historyItem}>
                      <span className={styles.historyName}>{item.name}</span>
                      <span className={`${styles.rarityPill} ${RARITY_STYLE[rarity] ?? styles.rarityCOMMON}`}>
                        {RARITY_LABELS[rarity] ?? rarity}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Modal de celebración */}
      <RouletteResultModal
        result={result?.drink ?? null}
        isOpen={isModalOpen}
        isAdding={isAddingToCart}
        onAddToCart={addToCart}
        onSpinAgain={spinAgain}
        onClose={dismissResult}
      />
    </main>
  );
}
