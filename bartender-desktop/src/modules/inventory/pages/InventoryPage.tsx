import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, PackageOpen } from "lucide-react";
import type { InventoryItem } from "../types/inventory";
import {
  adjustStock,
  bulkRestock,
  createInventoryItem,
  deleteInventoryItem,
  getInventory,
  getInventoryWithProducts,
  updateInventoryItem,
  type BulkRestockEntry,
  type BulkRestockResult,
  type StockAdjustType,
} from "../services/inventoryService";
import { useInventoryUiStore } from "../store/inventoryUiStore";
import { useInventoryTutorial } from "../hooks/useInventoryTutorial";
import { socketService } from "../../../services/socket";
import {
  computeInventoryAnalytics,
  getStockStatus,
  type InventoryStockStatus,
} from "../utils/inventoryHelpers";
import InventoryTopBar from "../components/header/InventoryTopBar";
import InventoryKpiStrip from "../components/header/InventoryKpiStrip";
import InventoryTableView from "../components/stock/InventoryTableView";
import QuickStockAdjustModal from "../components/stock/QuickStockAdjustModal";
import InventoryRestockPanel from "../components/restock/InventoryRestockPanel";
import InventoryAnalyticsPanel from "../components/analytics/InventoryAnalyticsPanel";
import InventoryCard from "../components/InventoryCard";
import InventoryDetailDrawer from "../components/InventoryDetailDrawer";
import InventoryForm from "../components/InventoryForm";
import InventoryTutorial from "../components/tutorial/InventoryTutorial";
import InventoryPagination from "../components/shared/InventoryPagination";

const PAGE_SIZE = 10;

type StatusFilter = "all" | InventoryStockStatus;
type SectorFilter = "" | "bar" | "kitchen" | "general";

export default function InventoryPage() {
  const {
    tab,
    setTab,
    view,
    setView,
    pageView,
    setPageView,
    selectedItem,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
  } = useInventoryUiStore();

  const {
    isOpen: tutorialOpen,
    openTutorial,
    closeTutorial,
    completeTutorial,
  } = useInventoryTutorial();

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sectorFilter, setSectorFilter] = useState<SectorFilter>("");
  const [stockPage, setStockPage] = useState(1);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [adjustingItem, setAdjustingItem] = useState<InventoryItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getInventoryWithProducts().catch(() =>
        getInventory({ limit: 500 })
      );
      setItems(Array.isArray(list) ? list : []);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al sincronizar el inventario"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    socketService.connect();
    const onRefresh = () => {
      void loadData();
    };
    socketService.on("inventory:created", onRefresh);
    socketService.on("inventory:updated", onRefresh);
    socketService.on("inventory:stock_changed", (d) => {
      if (!d.itemId) return;
      setItems((prev) =>
        prev.map((entry) =>
          entry._id === d.itemId ? { ...entry, stock: d.stock } : entry
        )
      );
    });
    return () => {
      socketService.off("inventory:created", onRefresh);
      socketService.off("inventory:updated", onRefresh);
      socketService.off("inventory:stock_changed");
    };
  }, [loadData]);

  const analytics = useMemo(() => computeInventoryAnalytics(items), [items]);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category).filter(Boolean))),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && getStockStatus(item) !== statusFilter) {
        return false;
      }
      if (sectorFilter && item.sector !== sectorFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q) ||
        (item.supplier || "").toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, sectorFilter]);

  const totalStockPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safeStockPage = Math.min(Math.max(stockPage, 1), totalStockPages);
  const paginatedItems = useMemo(() => {
    const start = (safeStockPage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safeStockPage]);

  const handleSave = async (item: InventoryItem, imageFile?: File | null) => {
    if (item._id) {
      await updateInventoryItem(item._id, item, imageFile);
    } else {
      await createInventoryItem(item, imageFile);
    }
    setEditingItem(null);
    setPageView("list");
    await loadData();
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInventoryItem(id);
      setItems((prev) => prev.filter((i) => i._id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar el insumo"
      );
    }
  };

  const handleAdjust = async (
    id: string,
    amount: number,
    type: StockAdjustType,
    reason: string
  ) => {
    const updated = await adjustStock(id, amount, type, reason);
    setItems((prev) =>
      prev.map((entry) =>
        entry._id === id
          ? { ...entry, stock: updated?.stock ?? entry.stock }
          : entry
      )
    );
    await loadData();
  };

  const handleBulkRestock = async (
    entries: BulkRestockEntry[]
  ): Promise<BulkRestockResult> => {
    const result = await bulkRestock(entries);
    if (result.updated.length > 0) {
      const updatedMap = new Map(
        result.updated.map((u) => [String(u._id), u.stock])
      );
      setItems((prev) =>
        prev.map((entry) => {
          const nextStock = entry._id ? updatedMap.get(String(entry._id)) : undefined;
          return nextStock !== undefined ? { ...entry, stock: nextStock } : entry;
        })
      );
      void loadData();
    }
    return result;
  };

  const handleExportCsv = () => {
    const headers = [
      "Nombre",
      "Categoría",
      "Sector",
      "Stock",
      "Mínimo",
      "Máximo",
      "Unidad",
      "Costo",
      "Proveedor",
    ];
    const rows = filteredItems.map((i) =>
      [
        `"${i.name.replace(/"/g, '""')}"`,
        `"${(i.category || "").replace(/"/g, '""')}"`,
        i.sector,
        i.stock,
        i.minStock,
        i.maxStock,
        i.unit,
        i.cost,
        `"${(i.supplier || "").replace(/"/g, '""')}"`,
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "inventario.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (pageView === "form") {
    return (
      <div className="p-4 lg:p-6 max-w-[1440px] mx-auto">
        <InventoryForm
          item={editingItem}
          categories={categories}
          onSave={handleSave}
          onClose={() => {
            setEditingItem(null);
            setPageView("list");
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      <InventoryTutorial
        isOpen={tutorialOpen}
        onClose={closeTutorial}
        onComplete={completeTutorial}
      />

      <InventoryTopBar
        tab={tab}
        onTabChange={setTab}
        view={view}
        onViewChange={setView}
        totalCount={analytics.total}
        alertCount={analytics.alertCount}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setStockPage(1);
        }}
        loading={loading}
        onRefresh={() => void loadData()}
        onExport={handleExportCsv}
        onOpenTutorial={openTutorial}
        onCreate={() => {
          setEditingItem(null);
          setPageView("form");
        }}
      />

      <InventoryKpiStrip
        total={analytics.total}
        empty={analytics.empty}
        critical={analytics.critical}
        low={analytics.low}
        totalValue={analytics.totalValue}
        estimatedRestockCost={analytics.estimatedRestockCost}
      />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {tab === "stock" && (
        <>
          {/* Filtros compactos */}
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Todos", count: analytics.total },
                  { id: "empty", label: "Sin stock", count: analytics.empty },
                  { id: "critical", label: "Críticos", count: analytics.critical },
                  { id: "low", label: "Bajos", count: analytics.low },
                  { id: "optimal", label: "Óptimos", count: analytics.optimal },
                ] as const
              ).map((pill) => {
                const active = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(pill.id);
                      setStockPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      active
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span className="text-[11px] opacity-80 dash-tabular">
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "", label: "Todos los sectores" },
                  { id: "bar", label: `Barra (${analytics.countBySector.bar})` },
                  { id: "kitchen", label: `Cocina (${analytics.countBySector.kitchen})` },
                  { id: "general", label: `General (${analytics.countBySector.general})` },
                ] as const
              ).map((sec) => {
                const active = sectorFilter === sec.id;
                return (
                  <button
                    key={sec.id || "all"}
                    type="button"
                    onClick={() => {
                      setSectorFilter(sec.id);
                      setStockPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                      active
                        ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading && items.length === 0 ? (
            <div className="dash-panel h-64 animate-pulse" />
          ) : filteredItems.length === 0 ? (
            <div className="dash-panel py-14 text-center space-y-2">
              <PackageOpen
                size={24}
                className="mx-auto text-[var(--dash-text-muted)]"
              />
              <p className="text-sm font-medium text-[var(--dash-text)]">
                No hay insumos para estos filtros
              </p>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Prueba limpiar la búsqueda o crea un nuevo insumo.
              </p>
            </div>
          ) : view === "list" ? (
            <div className="space-y-3">
              <InventoryTableView
                items={paginatedItems}
                onView={openDrawer}
                onEdit={(item) => {
                  setEditingItem(item);
                  setPageView("form");
                }}
                onAdjust={setAdjustingItem}
                onDelete={handleDelete}
              />
              <InventoryPagination
                page={safeStockPage}
                pageSize={PAGE_SIZE}
                totalItems={filteredItems.length}
                onPageChange={setStockPage}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {paginatedItems.map((item) => (
                  <InventoryCard
                    key={item._id}
                    item={item}
                    onView={openDrawer}
                    onEdit={(i) => {
                      setEditingItem(i);
                      setPageView("form");
                    }}
                    onAdjust={setAdjustingItem}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
              <InventoryPagination
                page={safeStockPage}
                pageSize={PAGE_SIZE}
                totalItems={filteredItems.length}
                onPageChange={setStockPage}
              />
            </div>
          )}
        </>
      )}

      {tab === "restock" && (
        <InventoryRestockPanel
          items={items}
          onBulkRestock={handleBulkRestock}
        />
      )}

      {tab === "analytics" && (
        <InventoryAnalyticsPanel
          items={items}
          onAdjust={setAdjustingItem}
        />
      )}

      <InventoryDetailDrawer
        item={selectedItem}
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        onEdit={(item) => {
          setEditingItem(item);
          setPageView("form");
        }}
        onAdjust={setAdjustingItem}
        onDelete={handleDelete}
      />

      <QuickStockAdjustModal
        item={adjustingItem}
        onClose={() => setAdjustingItem(null)}
        onSubmit={handleAdjust}
      />
    </div>
  );
}
