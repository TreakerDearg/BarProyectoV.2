export function aggregateTableStatus(tables) {
  const stats = { available: 0, occupied: 0, reserved: 0, maintenance: 0 };
  for (const t of tables) {
    if (stats[t.status] !== undefined) stats[t.status] += 1;
  }
  return Object.entries(stats).map(([status, count]) => ({ _id: status, count }));
}

export function buildTablesSummary(tables) {
  const summary = {
    available: 0,
    occupied: 0,
    reserved: 0,
    maintenance: 0,
    total: tables.length,
  };
  for (const t of tables) {
    if (summary[t.status] !== undefined) summary[t.status] += 1;
  }
  return summary;
}

export function buildTablesByZone(tables) {
  const emptyZone = () => ({
    available: 0,
    occupied: 0,
    reserved: 0,
    maintenance: 0,
    total: 0,
    capacity: 0,
  });

  const zones = {
    indoor: emptyZone(),
    outdoor: emptyZone(),
    bar: emptyZone(),
  };

  for (const t of tables || []) {
    const zoneKey = zones[t.location] ? t.location : "indoor";
    const zone = zones[zoneKey];
    zone.total += 1;
    zone.capacity += Number(t.capacity) || 0;
    if (zone[t.status] !== undefined) {
      zone[t.status] += 1;
    }
  }

  return zones;
}

export function countPendingItemsByType(orders, type) {
  let count = 0;
  for (const order of orders || []) {
    if (order.status === "cancelled" || order.status === "completed") continue;
    for (const item of order.items || []) {
      const itemType = item?.product?.type || item?.type;
      if (itemType === type && (item?.status === "pending" || item?.status === "preparing")) {
        count += item.quantity || 1;
      }
    }
  }
  return count;
}

export function calculateOperationalLoad(orders, type) {
  const pendingCount = countPendingItemsByType(orders, type);
  return Math.min(pendingCount * 10, 100);
}

export function formatUpcomingReservations(reservations) {
  return (reservations || []).map((r) => ({
    id: r._id?.toString(),
    name: r.customerName,
    partySize: r.guests,
    startTime: r.startTime,
    status: r.status,
    isVIP: Boolean(r.isVIP),
    tableNumber: r.tableId?.number ?? null,
    dietaryCount: Array.isArray(r.guestDietaryRestrictions)
      ? r.guestDietaryRestrictions.length
      : 0,
    source: r.source ?? "web",
    deposit: Number(r.deposit) || 0,
  }));
}
