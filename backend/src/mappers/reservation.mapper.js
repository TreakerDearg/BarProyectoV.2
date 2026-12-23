const toId = (value) => value?._id?.toString?.() || value?.toString?.() || null;

export const toReservationDTO = (reservation) => {
  if (!reservation) return null;

  const source = typeof reservation.toObject === "function"
    ? reservation.toObject()
    : reservation;

  const id = toId(source._id);
  const tableObj = source.tableId && typeof source.tableId === "object"
    ? {
        _id: toId(source.tableId),
        id: toId(source.tableId),
        number: source.tableId.number ?? null,
        capacity: source.tableId.capacity ?? null,
        status: source.tableId.status ?? null,
        location: source.tableId.location ?? null,
      }
    : null;

  return {
    _id: id,
    id,
    customerName: source.customerName || "",
    customerPhone: source.customerPhone || "",
    customerEmail: source.customerEmail || "",
    guests: Number(source.guests) || 0,
    startTime: source.startTime || null,
    endTime: source.endTime || null,
    dayKey: source.dayKey || null,
    timeSlot: source.timeSlot || null,
    tableId: tableObj || toId(source.tableId),
    table: tableObj,
    status: source.status || "pending",
    posSessionId: source.posSessionId || null,
    notes: source.notes || "",
    source: source.source || "admin",
    isVIP: Boolean(source.isVIP),
    deposit: Number(source.deposit) || 0,
    tags: Array.isArray(source.tags) ? source.tags : [],
    guestDietaryRestrictions: Array.isArray(source.guestDietaryRestrictions)
      ? source.guestDietaryRestrictions
      : [],
    seatedAt: source.seatedAt || null,
    cancelledAt: source.cancelledAt || null,
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
  };
};

export const toReservationListDTO = (reservations = []) => reservations.map(toReservationDTO);
