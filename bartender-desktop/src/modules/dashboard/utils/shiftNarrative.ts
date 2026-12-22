import type { DashboardStats, DashboardView } from "../types/dashboard.types";
import type { DashboardPermissions } from "../../../utils/permissions";
import { formatCurrency, pluralize } from "./formatters";

export interface ShiftNarrative {
  headline: string;
  detail: string;
  tone: "calm" | "busy" | "attention" | "critical";
  actionLabel?: string;
  actionPath?: string;
}

export function buildShiftNarrative(
  data: DashboardStats | null,
  view: DashboardView,
  range: string,
  permissions: DashboardPermissions
): ShiftNarrative {
  if (!data) {
    return {
      headline: "Cargando estado del turno",
      detail: "Sincronizando pedidos, mesas e inventario.",
      tone: "calm",
    };
  }

  const activeOrders = data.activeOrdersCount ?? 0;
  const kitchenLoad = data.kitchenLoad ?? 0;
  const barLoad = data.barLoad ?? 0;
  const outOfStock = data.inventory?.outOfStock ?? 0;
  const lowStock = data.inventory?.lowStock ?? 0;
  const tablesOccupied = data.tablesSummary?.occupied ?? 0;
  const tablesTotal = data.tablesSummary?.total ?? 0;
  const reservations = data.reservationsToday ?? 0;

  if (view === "inventory") {
    if (outOfStock > 0) {
      return {
        headline: `${pluralize(outOfStock, "producto agotado", "productos agotados")} requieren reposición`,
        detail:
          lowStock > 0
            ? `Además hay ${pluralize(lowStock, "insumo", "insumos")} por debajo del mínimo configurado.`
            : "Conviene reponer antes de abrir o durante el relevo de turno.",
        tone: "critical",
        actionLabel: "Ir a inventario",
        actionPath: "/inventory",
      };
    }
    if (lowStock > 0) {
      return {
        headline: `${pluralize(lowStock, "producto", "productos")} en nivel bajo`,
        detail: "No hay faltantes totales, pero conviene programar compra o reposición.",
        tone: "attention",
        actionLabel: "Gestionar stock",
        actionPath: "/inventory",
      };
    }
    return {
      headline: "Stock al día en barra y cocina",
      detail: `Los ${data.inventory?.totalItems ?? 0} insumos activos están por encima de su mínimo.`,
      tone: "calm",
    };
  }

  if (view === "analytics") {
    const periodLabel = range === "1" ? "hoy" : `los últimos ${range} días`;
    if ((data.totalOrders ?? 0) === 0) {
      return {
        headline: `Sin ventas cerradas en ${periodLabel}`,
        detail: "Cuando se registren pedidos o cobros aparecerán aquí las tendencias y el ticket promedio.",
        tone: "calm",
      };
    }
    const peakInfo = data.peakHour != null ? ` Hora pico alrededor de las ${String(data.peakHour).padStart(2, "0")}:00.` : "";
    return {
      headline: `${formatCurrency(data.periodSales)} facturados en ${pluralize(data.totalOrders, "cuenta", "cuentas")} durante ${periodLabel}`,
      detail: `Ticket promedio de ${formatCurrency(data.avgTicket)}.${peakInfo}`,
      tone: "calm",
    };
  }

  if (kitchenLoad > 80 || barLoad > 80) {
    const area = kitchenLoad > 80 && barLoad > 80 ? "Cocina y barra" : kitchenLoad > 80 ? "Cocina" : "Barra";
    return {
      headline: `${area} con alta demanda (${pluralize(activeOrders, "comanda activa", "comandas activas")})`,
      detail:
        data.avgOrderTimeMin != null
          ? `Espera promedio de ${data.avgOrderTimeMin} min. Conviene priorizar entregas pendientes.`
          : "Revisar cola de preparación para evitar demoras en salón.",
      tone: "critical",
      actionLabel: "Ver pedidos activos",
      actionPath: "/orders",
    };
  }

  if (activeOrders > 0) {
    const salonPart =
      tablesTotal > 0 ? `${tablesOccupied} de ${tablesTotal} mesas ocupadas` : "servicio en marcha";
    const resPart =
      reservations > 0 ? ` y ${pluralize(reservations, "reserva", "reservas")} para hoy` : "";
    const stockPart =
      permissions.canViewInventoryData && outOfStock > 0
        ? ` Atención: ${pluralize(outOfStock, "producto sin stock", "productos sin stock")}.`
        : "";
    return {
      headline: `${pluralize(activeOrders, "comanda en marcha", "comandas en marcha")}, ${salonPart}${resPart}`,
      detail:
        data.avgOrderTimeMin != null
          ? `Demora promedio actual de ${data.avgOrderTimeMin} min.${stockPart}`
          : `Barra al ${barLoad}% y cocina al ${kitchenLoad}%.${stockPart}`,
      tone: outOfStock > 0 ? "attention" : "busy",
      actionLabel: outOfStock > 0 && permissions.canViewInventoryData ? "Ver faltantes" : "Abrir pedidos",
      actionPath: outOfStock > 0 && permissions.canViewInventoryData ? "/inventory" : "/orders",
    };
  }

  if (permissions.canViewInventoryData && outOfStock > 0) {
    return {
      headline: `Servicio en calma: sin comandas activas`,
      detail: `${tablesTotal > 0 ? `${data.tablesSummary.available} mesas libres. ` : ""}Hay ${pluralize(outOfStock, "insumo agotado", "insumos agotados")} y ${pluralize(lowStock, "bajo mínimo", "bajos mínimo")} para revisar.`,
      tone: "attention",
      actionLabel: "Revisar faltantes",
      actionPath: "/inventory",
    };
  }

  return {
    headline: "Servicio en calma: sin comandas pendientes",
    detail:
      reservations > 0
        ? `Salón despejado con ${pluralize(reservations, "reserva confirmada", "reservas confirmadas")} para hoy.`
        : tablesTotal > 0
          ? `${data.tablesSummary.available} de ${tablesTotal} mesas disponibles para recibir clientes.`
          : "Todo listo para iniciar la toma de pedidos.",
    tone: "calm",
  };
}
