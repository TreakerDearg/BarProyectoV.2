const toId = (value) => value?._id?.toString?.() || value?.toString?.() || null;

const mapTableField = (table) => {
  if (!table) return null;
  if (typeof table === "object" && (table.number !== undefined || table.location !== undefined)) {
    return {
      _id: toId(table),
      number: table.number ?? null,
      status: table.status || "occupied",
      location: table.location || "indoor",
      capacity: Number(table.capacity) || 0,
    };
  }
  return toId(table);
};

const mapProductField = (product) => {
  if (!product) return undefined;
  if (typeof product === "object" && typeof product.name === "string") {
    return {
      _id: toId(product),
      name: product.name,
      type: product.type || "drink",
      price: Number(product.price) || 0,
    };
  }
  return toId(product) || undefined;
};

const mapDiscountEntries = (discounts = []) => {
  if (!Array.isArray(discounts)) return [];
  return discounts
    .map((entry) => {
      if (!entry) return null;
      if (typeof entry === "string" || entry?._bsontype === "ObjectId") {
        return { _id: String(entry), type: "FLAT", value: 0, amount: 0, reason: "OTHER" };
      }
      if (typeof entry === "object") {
        return {
          _id: toId(entry._id) || toId(entry.discountId),
          type: entry.type || "PERCENT",
          value: Number(entry.value) || 0,
          amount: Number(entry.amount ?? entry.amountApplied ?? 0),
          reason: entry.reason || "OTHER",
          note: entry.note || "",
          promotionId: toId(entry.promotionId),
          promotionName: entry.promotionName || "",
          items: Array.isArray(entry.items) ? entry.items.map(String) : [],
          appliedAt: entry.appliedAt || entry.createdAt || null,
        };
      }
      return null;
    })
    .filter(Boolean);
};

export const toOrderDTO = (order) => {
  if (!order) return null;

  const source = typeof order.toObject === "function" ? order.toObject() : order;
  const orderId = toId(source._id);
  const tableId = toId(source.table);

  return {
    _id: orderId,
    id: orderId,
    status: source.status || "pending",
    sessionStatus: source.sessionStatus || "open",
    table: mapTableField(source.table),
    tableId,
    sessionId: source.sessionId || null,
    userId: toId(source.userId),
    notes: source.notes || "",
    priority: source.priority || "normal",
    items: (source.items || []).map((item) => {
      const itemId = toId(item._id);
      return {
        _id: itemId,
        id: itemId,
        product: mapProductField(item.product),
        productId: toId(item.product),
        menu: toId(item.menu) || undefined,
        menuId: toId(item.menu),
        recipeId: toId(item.recipeId) || undefined,
        variantId: toId(item.variantId) || undefined,
        variantName: item.variantName || "",
        isReward: Boolean(item.isReward),
        rewardCode: item.rewardCode || "",
        name: item.name || (typeof item.product === "object" ? item.product?.name : "") || "",
        quantity: Number(item.quantity) || 0,
        price: Number(item.price) || 0,
        type: item.type || "drink",
        status: item.status || "pending",
        startedAt: item.startedAt || null,
        readyAt: item.readyAt || null,
        notes: item.notes || "",
        menuItems: Array.isArray(item.menuItems) ? item.menuItems.map(toId).filter(Boolean) : [],
      };
    }),
    subtotal: Number(source.subtotal) || 0,
    discountTotal: Number(source.discountTotal) || 0,
    discounts: mapDiscountEntries(source.discounts),
    total: Number(source.total) || 0,
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
    closedAt: source.closedAt || null,
  };
};

export const toOrderListDTO = (orders = []) => orders.map(toOrderDTO);
