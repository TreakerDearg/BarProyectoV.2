import InventoryItem from "../../models/InventoryItem.js";

export async function getInventoryMetrics(includeDetails = false) {
  const activeFilter = { isActive: { $ne: false } };

  const items = await InventoryItem.find(activeFilter)
    .select("name stock minStock unit sector location cost")
    .sort({ stock: 1, minStock: -1 })
    .lean();

  let outOfStock = 0;
  let lowStock = 0;
  let stockValue = 0;

  const bySector = {
    bar: { outOfStock: 0, lowStock: 0 },
    kitchen: { outOfStock: 0, lowStock: 0 },
    general: { outOfStock: 0, lowStock: 0 },
  };

  const criticalItems = [];

  for (const item of items) {
    const stock = Number(item.stock) || 0;
    const minStock = Number(item.minStock) || 0;
    const cost = Number(item.cost) || 0;
    const sector = bySector[item.sector] ? item.sector : "general";

    stockValue += stock * cost;

    if (stock <= 0) {
      outOfStock += 1;
      bySector[sector].outOfStock += 1;
      criticalItems.push({ ...item, severity: "out" });
    } else if (stock <= minStock) {
      lowStock += 1;
      bySector[sector].lowStock += 1;
      criticalItems.push({ ...item, severity: "low" });
    }
  }

  const totalItems = items.length;
  const totalCritical = outOfStock + lowStock;
  const optimalItems = Math.max(0, totalItems - totalCritical);

  return {
    totalItems,
    optimalItems,
    outOfStock,
    lowStock,
    totalCritical,
    stockValue: Math.round(stockValue),
    bySector,
    criticalItems: includeDetails ? criticalItems.slice(0, 24) : [],
  };
}
