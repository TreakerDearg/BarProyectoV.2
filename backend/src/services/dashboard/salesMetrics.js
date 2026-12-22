export function calculateProductMetrics(orders) {
  const productMap = {};

  for (const order of orders || []) {
    if (order.status === "cancelled") continue;
    for (const item of order.items || []) {
      const product = item.product;
      if (!product) continue;
      const key = product._id?.toString() || item.name;
      if (!productMap[key]) {
        productMap[key] = {
          name: product.name || item.name,
          type: product.type,
          category: product.category || "CLASSIC",
          drinkStyle: product.drinkStyle || "classic",
          qty: 0,
          revenue: 0,
          cost: product.cost || 0,
        };
      }
      productMap[key].qty += item.quantity || 0;
      productMap[key].revenue += (item.quantity || 0) * (item.price || 0);
    }
  }

  return {
    sorted: Object.values(productMap).sort((a, b) => b.qty - a.qty),
  };
}

export function calculateSalesByDay(orders, days, rangeStart) {
  const salesMap = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(rangeStart);
    d.setDate(d.getDate() + i);
    salesMap[d.toISOString().split("T")[0]] = { orders: 0, total: 0 };
  }

  for (const o of orders || []) {
    if (o.status === "cancelled") continue;
    const key = new Date(o.createdAt).toISOString().split("T")[0];
    if (salesMap[key]) {
      salesMap[key].total += o.total || 0;
      salesMap[key].orders += 1;
    }
  }

  return Object.entries(salesMap).map(([date, v]) => ({ date, ...v }));
}

export function calculateHourlyPerformance(orders, discounts, todayStart) {
  const hourlyMap = {};
  for (let i = 16; i <= 24; i++) {
    const key = i === 24 ? "00:00" : `${i}:00`;
    hourlyMap[key] = { time: key, sales: 0, discounts: 0 };
  }

  for (const o of orders || []) {
    if (o.status === "cancelled" || new Date(o.createdAt) < todayStart) continue;
    let hour = new Date(o.createdAt).getHours();
    if (hour < 4) hour = 24;
    const key = hour === 24 ? "00:00" : `${hour}:00`;
    if (hourlyMap[key]) hourlyMap[key].sales += o.total || 0;
  }

  for (const d of discounts || []) {
    if (d.status === "REJECTED" || new Date(d.createdAt) < todayStart) continue;
    let hour = new Date(d.createdAt).getHours();
    if (hour < 4) hour = 24;
    const key = hour === 24 ? "00:00" : `${hour}:00`;
    if (hourlyMap[key]) hourlyMap[key].discounts += d.amountApplied || 0;
  }

  return Object.values(hourlyMap);
}

export function calculateRevenueByField(orders, field) {
  const map = {};

  for (const o of orders || []) {
    if (o.status === "cancelled") continue;
    for (const item of o.items || []) {
      const val = (item.product && item.product[field]) || item[field] || "Sin categoría";
      map[val] = (map[val] || 0) + (item.price || 0) * (item.quantity || 0);
    }
  }

  return Object.entries(map)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function calculatePeakHours(orders) {
  const hourCounts = new Array(24).fill(0);

  for (const o of orders || []) {
    if (o.status === "cancelled" || !o?.createdAt) continue;
    const hour = new Date(o.createdAt).getHours();
    if (hour >= 0 && hour < 24) {
      hourCounts[hour] += 1;
    }
  }

  return hourCounts.map((count, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    count,
  }));
}

export function calculatePaymentMetrics(payments, tables, orders = []) {
  const byMethod = {
    cash: { count: 0, amount: 0 },
    transfer: { count: 0, amount: 0 },
    card: { count: 0, amount: 0 },
    qr: { count: 0, amount: 0 },
    wallet: { count: 0, amount: 0 },
    split: { count: 0, amount: 0 },
  };

  const tableRevenue = {};
  let totalPayments = 0;
  let totalAmount = 0;
  let totalDiscounts = 0;

  if (Array.isArray(payments) && payments.length > 0) {
    totalPayments = payments.length;
    totalAmount = payments.reduce((acc, p) => acc + (p.amount || 0), 0);
    totalDiscounts = payments.reduce((acc, p) => acc + (p.discountTotal || 0), 0);

    for (const p of payments) {
      if (byMethod[p.method]) {
        byMethod[p.method].count += 1;
        byMethod[p.method].amount += p.amount || 0;
      }
      const tableId = p.table?.toString();
      if (tableId) {
        tableRevenue[tableId] = (tableRevenue[tableId] || 0) + (p.amount || 0);
      }
    }
  } else {
    const paidOrders = (orders || []).filter(
      (o) =>
        o.status !== "cancelled" &&
        (o.paymentStatus === "paid" || o.status === "completed") &&
        (o.total || 0) > 0
    );

    totalPayments = paidOrders.length;
    for (const o of paidOrders) {
      const amount = o.total || 0;
      totalAmount += amount;
      totalDiscounts += o.discountTotal || 0;
      const methodKey = byMethod[o.paymentMethod] ? o.paymentMethod : "cash";
      byMethod[methodKey].count += 1;
      byMethod[methodKey].amount += amount;

      const tableId = o.table?.toString();
      if (tableId) {
        tableRevenue[tableId] = (tableRevenue[tableId] || 0) + amount;
      }
    }
  }

  const topTables = Object.entries(tableRevenue)
    .map(([tableId, revenue]) => {
      const table = tables.find((t) => t._id.toString() === tableId);
      return {
        tableId,
        tableNumber: table?.number ?? "N/A",
        revenue,
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const tablesWithPayments = Object.keys(tableRevenue).length;
  const avgPaymentPerTable = tablesWithPayments > 0 ? totalAmount / tablesWithPayments : 0;

  return {
    totalPayments,
    totalAmount,
    totalDiscounts,
    cashPayments: byMethod.cash.count,
    transferPayments: byMethod.transfer.count,
    cardPayments: byMethod.card.count,
    qrPayments: byMethod.qr.count,
    cashAmount: byMethod.cash.amount,
    transferAmount: byMethod.transfer.amount,
    cardAmount: byMethod.card.amount,
    qrAmount: byMethod.qr.amount,
    walletAmount: byMethod.wallet.amount + byMethod.split.amount,
    avgPaymentPerTable,
    topTables,
  };
}

export function calculateVersusStats(sortedProducts) {
  const topDrinks = sortedProducts.filter((p) => p.type === "drink").slice(0, 5);
  const authorDrinks = sortedProducts
    .filter((p) => p.type === "drink" && p.drinkStyle === "author")
    .slice(0, 5);
  const classicDrinks = sortedProducts
    .filter((p) => p.type === "drink" && p.drinkStyle === "classic")
    .slice(0, 5);

  const maxQty = topDrinks[0]?.qty || 1;
  const headToHead = topDrinks.map((p, idx) => {
    const profit = p.revenue - p.cost * p.qty;
    const margin = p.revenue > 0 ? (profit / p.revenue) * 100 : 0;
    return {
      rank: idx + 1,
      name: p.name,
      type: p.drinkStyle === "author" ? "Autor" : "Clásico",
      category: String(p.category || "CLASSIC").toUpperCase(),
      sold: p.qty,
      revenue: p.revenue,
      profit: profit.toFixed(0),
      margin: margin.toFixed(1),
      perf: Math.round((p.qty / maxQty) * 100),
    };
  });

  if (authorDrinks.length < 1 || classicDrinks.length < 1) {
    return { headToHead, radarData: [] };
  }

  const authorQty = authorDrinks.reduce((acc, d) => acc + d.qty, 0);
  const classicQty = classicDrinks.reduce((acc, d) => acc + d.qty, 0);
  const authorRev = authorDrinks.reduce((acc, d) => acc + d.revenue, 0);
  const classicRev = classicDrinks.reduce((acc, d) => acc + d.revenue, 0);
  const peakQty = Math.max(authorQty, classicQty, 1);
  const peakRev = Math.max(authorRev, classicRev, 1);

  const radarData = [
    {
      subject: "Volumen",
      A: Math.round((authorQty / peakQty) * 100),
      B: Math.round((classicQty / peakQty) * 100),
      fullMark: 100,
    },
    {
      subject: "Ingresos",
      A: Math.round((authorRev / peakRev) * 100),
      B: Math.round((classicRev / peakRev) * 100),
      fullMark: 100,
    },
  ];

  return { headToHead, radarData };
}
