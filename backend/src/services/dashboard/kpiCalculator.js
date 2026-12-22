const pctChange = (current, previous) => {
  if (previous == null || previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 100);
};

const sumOrderCost = (orders) => {
  let totalCost = 0;
  for (const order of orders) {
    for (const item of order.items || []) {
      const cost = item.product?.cost || 0;
      totalCost += cost * (item.quantity || 0);
    }
  }
  return totalCost;
};

const calculateAvgPrepTime = (orders) => {
  const itemDurations = [];

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items || []) {
      if (item.startedAt && item.readyAt) {
        const diffMin =
          (new Date(item.readyAt).getTime() - new Date(item.startedAt).getTime()) / 60000;
        if (diffMin >= 0 && diffMin <= 240) {
          itemDurations.push(diffMin);
        }
      }
    }
  }

  if (itemDurations.length > 0) {
    const avg = itemDurations.reduce((acc, v) => acc + v, 0) / itemDurations.length;
    return Math.round(avg);
  }

  const completed = orders.filter(
    (o) =>
      (o.status === "completed" || o.status === "delivered") &&
      o.createdAt &&
      o.updatedAt
  );

  if (completed.length === 0) return null;

  const totalMin = completed.reduce((acc, o) => {
    const diff =
      (new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime()) / 60000;
    return acc + Math.max(0, diff);
  }, 0);

  return Math.round(totalMin / completed.length);
};

export function calculateKPIs(orders, reservationsToday, todayStart, previousOrders = []) {
  const nonCancelled = orders.filter((o) => o.status !== "cancelled");
  const prevNonCancelled = previousOrders.filter((o) => o.status !== "cancelled");

  const totalSales = nonCancelled.reduce((acc, o) => acc + (o.total || 0), 0);
  const totalOrders = nonCancelled.length;
  const avgTicket = totalOrders > 0 ? +(totalSales / totalOrders).toFixed(2) : 0;

  const todayValidOrders = nonCancelled.filter(
    (o) => new Date(o.createdAt) >= todayStart
  );
  const todayOrders = todayValidOrders.length;
  const todaySales = todayValidOrders.reduce((acc, o) => acc + (o.total || 0), 0);

  const prevSales = prevNonCancelled.reduce((acc, o) => acc + (o.total || 0), 0);
  const prevOrders = prevNonCancelled.length;
  const prevAvgTicket =
    prevOrders > 0 ? +(prevSales / prevOrders).toFixed(2) : 0;

  const totalCost = sumOrderCost(nonCancelled);
  const totalProfit = +(totalSales - totalCost).toFixed(2);
  const profitMargin =
    totalSales > 0 ? +((totalProfit / totalSales) * 100).toFixed(2) : 0;

  const prevProfit = prevSales - sumOrderCost(prevNonCancelled);

  const allOrdersCount = orders.length;
  const completedOrders = orders.filter(
    (o) => o.status === "completed" || o.status === "delivered"
  ).length;
  const cancelledOrders = orders.filter((o) => o.status === "cancelled").length;

  const completionRate =
    allOrdersCount > 0 ? +((completedOrders / allOrdersCount) * 100).toFixed(2) : 0;
  const cancellationRate =
    allOrdersCount > 0 ? +((cancelledOrders / allOrdersCount) * 100).toFixed(2) : 0;

  const hourlyOrders = {};
  for (const order of nonCancelled) {
    const hour = new Date(order.createdAt).getHours();
    hourlyOrders[hour] = (hourlyOrders[hour] || 0) + 1;
  }
  const peakEntry = Object.entries(hourlyOrders).sort((a, b) => b[1] - a[1])[0];
  const peakHour = peakEntry ? peakEntry[0] : null;

  const totalItems = nonCancelled.reduce(
    (acc, o) => acc + (o.items?.reduce((s, it) => s + (it.quantity || 1), 0) || 0),
    0
  );
  const avgItemsPerOrder =
    totalOrders > 0 ? +(totalItems / totalOrders).toFixed(2) : 0;

  const avgOrderTimeMin = calculateAvgPrepTime(nonCancelled);

  return {
    totalSales,
    periodSales: totalSales,
    todaySales,
    totalOrders,
    todayOrders,
    avgTicket,
    reservationsToday,
    avgOrderTimeMin,
    totalProfit,
    profitMargin,
    completionRate,
    cancellationRate,
    peakHour,
    avgItemsPerOrder,
    trends: {
      salesPct: pctChange(totalSales, prevSales),
      ordersPct: pctChange(totalOrders, prevOrders),
      ticketPct: pctChange(avgTicket, prevAvgTicket),
      profitPct: pctChange(totalProfit, prevProfit),
    },
  };
}
