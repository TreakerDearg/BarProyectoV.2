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
    total: Number(source.total) || 0,
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
    closedAt: source.closedAt || null,
  };
};

export const toOrderListDTO = (orders = []) => orders.map(toOrderDTO);
