import { useState, useCallback, useEffect, useRef } from "react";
import {
  createReservation,
  getAvailableReservationTables,
  checkReservationAvailability,
  getReservationAvailabilityHeatmap,
  type ReservationSlotDTO,
} from "@/lib/api/bartender";
import type { GuestDietaryEntry } from "@/lib/types/reservation";

export type AvailabilityStatus = "available" | "limited" | "unavailable" | "loading";
export type AvailabilityMap = Record<string, AvailabilityStatus>;
export type PreferredZone = "indoor" | "outdoor" | "bar";

export interface CreatedReservationInfo {
  id?: string;
  tableNumber?: number;
  tableLocation?: string;
}

export interface ReservationState {
  // Selección
  date: string;
  startIso: string;
  endIso: string;
  guests: number;
  preferredZone: PreferredZone;
  tableId?: string;

  // Datos del cliente
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  occasion: string;
  notes: string;

  // Restricciones por invitado
  guestDietaryRestrictions: GuestDietaryEntry[];

  // UI State
  currentStep: number;
  completedSteps: number[];
  loading: boolean;
  loadingTables: boolean;
  loadingAvailability: boolean;
  error: string | null;
  success: boolean;
  message: string | null;

  // Disponibilidad
  slots: ReservationSlotDTO[];
  availability: AvailabilityMap;
  availableTables: Array<{ _id?: string; number?: number; capacity?: number; location?: string }>;
  createdReservation: CreatedReservationInfo | null;
}

export function getTodayLocalDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const INITIAL_STATE: ReservationState = {
  date: getTodayLocalDate(),
  startIso: "",
  endIso: "",
  guests: 2,
  preferredZone: "indoor",
  tableId: undefined,
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  occasion: "",
  notes: "",
  guestDietaryRestrictions: [],
  currentStep: 0,
  completedSteps: [],
  loading: false,
  loadingTables: false,
  loadingAvailability: false,
  error: null,
  success: false,
  message: null,
  slots: [],
  availability: {},
  availableTables: [],
  createdReservation: null,
};

function normalizeGuestDietaryEntries(value: unknown): GuestDietaryEntry[] {
  if (!Array.isArray(value)) return [];

  return value.map((entry) => {
    const candidate = entry as Partial<GuestDietaryEntry> | undefined;

    return {
      guestName: typeof candidate?.guestName === "string" ? candidate.guestName : "",
      restrictions: Array.isArray(candidate?.restrictions) ? candidate.restrictions : [],
      notes: typeof candidate?.notes === "string" ? candidate.notes : "",
    };
  });
}

function buildFallbackSlots(date: string, available: boolean): ReservationSlotDTO[] {
  const hours = [
    { h: 18, m: 0 },
    { h: 18, m: 30 },
    { h: 19, m: 0 },
    { h: 19, m: 30 },
    { h: 20, m: 0 },
    { h: 20, m: 30 },
    { h: 21, m: 0 },
    { h: 21, m: 30 },
    { h: 22, m: 0 },
    { h: 22, m: 30 },
    { h: 23, m: 0 },
    { h: 23, m: 30 },
  ];

  return hours.map(({ h, m }) => {
    const start = new Date(
      `${date}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`
    );
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    return {
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      available,
      tableCount: available ? 2 : 0,
    };
  });
}

function mapSlotsToAvailabilityMap(slots: ReservationSlotDTO[]): AvailabilityMap {
  const map: AvailabilityMap = {};
  for (const s of slots) {
    if (!s.available) map[s.startTime] = "unavailable";
    else if (s.tableCount <= 2) map[s.startTime] = "limited";
    else map[s.startTime] = "available";
  }
  return map;
}

export function useReservationLogic() {
  const [state, setState] = useState<ReservationState>(INITIAL_STATE);
  const requestSeqRef = useRef(0);

  // ── Disponibilidad en 1 sola consulta ──────────────────────────

  const loadAvailabilitySlots = useCallback(
    async (dateValue: string, guestsValue: number) => {
      if (!dateValue) return;
      const reqId = ++requestSeqRef.current;

      setState((prev) => ({
        ...prev,
        loadingAvailability: true,
        error: null,
      }));

      try {
        const sampleStartDate = new Date(`${dateValue}T20:00:00`);
        const sampleEndDate = new Date(sampleStartDate.getTime() + 90 * 60 * 1000);

        const data = await checkReservationAvailability({
          date: dateValue,
          start: sampleStartDate.toISOString(),
          end: sampleEndDate.toISOString(),
          guests: guestsValue,
        });

        if (requestSeqRef.current !== reqId) return;

        let rawSlots: ReservationSlotDTO[] = [];

        if (Array.isArray(data.slots) && data.slots.length > 0) {
          rawSlots = data.slots;
        } else {
          // Compatibilidad con backend sin campo `slots`: obtener mapa real por mesa/horario en 1 llamada
          try {
            const heatmap = await getReservationAvailabilityHeatmap(dateValue);
            if (requestSeqRef.current !== reqId) return;

            const matchingTables = (heatmap.tables ?? []).filter(
              (t) => t.capacity >= guestsValue && t.status !== "maintenance"
            );
            const timeList =
              Array.isArray(heatmap.timeSlots) && heatmap.timeSlots.length > 0
                ? heatmap.timeSlots
                : [
                    "18:00",
                    "18:30",
                    "19:00",
                    "19:30",
                    "20:00",
                    "20:30",
                    "21:00",
                    "21:30",
                    "22:00",
                    "22:30",
                    "23:00",
                    "23:30",
                  ];

            rawSlots = timeList.map((hhmm) => {
              const slotStart = new Date(`${dateValue}T${hhmm}:00`);
              const slotEnd = new Date(slotStart.getTime() + 90 * 60 * 1000);
              const freeCount = matchingTables.reduce((count, table) => {
                const entry = table.slots?.find((s) => s.timeSlot === hhmm);
                return entry ? (entry.available ? count + 1 : count) : count + 1;
              }, 0);

              return {
                startTime: slotStart.toISOString(),
                endTime: slotEnd.toISOString(),
                available: freeCount > 0,
                tableCount: freeCount,
              };
            });
          } catch {
            rawSlots = buildFallbackSlots(dateValue, Boolean(data.available));
          }
        }

        const nowMs = Date.now();
        const normalizedSlots = rawSlots.map((slot) => {
          const startMs = new Date(slot.startTime).getTime();
          const isPast = Number.isFinite(startMs) && startMs < nowMs - 5 * 60 * 1000;
          return {
            ...slot,
            available: !isPast && Boolean(slot.available),
            tableCount: isPast ? 0 : slot.tableCount,
          };
        });

        setState((prev) => ({
          ...prev,
          slots: normalizedSlots,
          availability: mapSlotsToAvailabilityMap(normalizedSlots),
          loadingAvailability: false,
        }));
      } catch (e) {
        if (requestSeqRef.current !== reqId) return;
        setState((prev) => ({
          ...prev,
          loadingAvailability: false,
          slots: buildFallbackSlots(dateValue, false),
          error: e instanceof Error ? e.message : "Error al verificar disponibilidad",
        }));
      }
    },
    []
  );

  // Cargar disponibilidad inicial al montar y refrescar cada 45s sin saturar red
  useEffect(() => {
    void loadAvailabilitySlots(state.date, state.guests);
    const interval = setInterval(() => {
      void loadAvailabilitySlots(state.date, state.guests);
    }, 45000);
    return () => clearInterval(interval);
  }, [state.date, state.guests, loadAvailabilitySlots]);

  // ── Selectores ────────────────────────────────────────────────

  const setDate = useCallback((date: string) => {
    setState((prev) => ({
      ...prev,
      date,
      startIso: "",
      endIso: "",
      tableId: undefined,
      availableTables: [],
      error: null,
    }));
  }, []);

  const setGuests = useCallback((guests: number) => {
    const safeGuests = Math.max(1, Math.min(20, Number.isFinite(guests) ? guests : 1));

    setState((prev) => ({
      ...prev,
      guests: safeGuests,
      startIso: "",
      endIso: "",
      tableId: undefined,
      availableTables: [],
      error: null,
      guestDietaryRestrictions: normalizeGuestDietaryEntries(
        prev.guestDietaryRestrictions
      ).slice(0, safeGuests),
    }));
  }, []);

  const setPreferredZone = useCallback((preferredZone: PreferredZone) => {
    setState((prev) => {
      const matchingTable = prev.availableTables.find(
        (t) => t.location === preferredZone
      );
      return {
        ...prev,
        preferredZone,
        tableId: matchingTable?._id,
      };
    });
  }, []);

  const setFormValue = useCallback(
    (
      field:
        | "customerName"
        | "customerPhone"
        | "customerEmail"
        | "notes"
        | "occasion",
      value: string
    ) => {
      setState((prev) => ({ ...prev, [field]: value, error: null }));
    },
    []
  );

  const setStep = useCallback((step: number) => {
    setState((prev) => ({ ...prev, currentStep: step }));
  }, []);

  const setTableId = useCallback((tableId: string | undefined) => {
    setState((prev) => ({ ...prev, tableId }));
  }, []);

  // ── Restricciones dietéticas ──────────────────────────────────

  const setGuestDietaryRestrictions = useCallback(
    (restrictions: GuestDietaryEntry[]) => {
      setState((prev) => ({
        ...prev,
        guestDietaryRestrictions: normalizeGuestDietaryEntries(restrictions),
      }));
    },
    []
  );

  const updateGuestDietary = useCallback(
    (index: number, entry: GuestDietaryEntry) => {
      setState((prev) => {
        const list = normalizeGuestDietaryEntries(prev.guestDietaryRestrictions);
        list[index] = normalizeGuestDietaryEntries([entry])[0];
        return { ...prev, guestDietaryRestrictions: list };
      });
    },
    []
  );

  const checkAvailability = useCallback(
    async (start: string, end: string) => {
      try {
        setState((prev) => ({ ...prev, loadingAvailability: true, error: null }));
        const data = await checkReservationAvailability({
          start,
          end,
          guests: state.guests,
        });
        return data.available;
      } catch (e) {
        setState((prev) => ({
          ...prev,
          error: e instanceof Error ? e.message : "Error al verificar disponibilidad",
        }));
        return false;
      } finally {
        setState((prev) => ({ ...prev, loadingAvailability: false }));
      }
    },
    [state.guests]
  );

  const selectTimeSlot = useCallback(
    async (start: string, end: string) => {
      setState((prev) => ({
        ...prev,
        startIso: start,
        endIso: end,
        loadingTables: true,
        availableTables: [],
        tableId: undefined,
        currentStep: 2,
        completedSteps: [0, 1],
        error: null,
      }));

      try {
        const tablesResponse = await getAvailableReservationTables({
          startTime: start,
          endTime: end,
          guests: state.guests,
        });
        const tables = Array.isArray(tablesResponse) ? tablesResponse : [];

        setState((prev) => {
          const zoneMatch = tables.find(
            (t: { location?: string }) => t.location === prev.preferredZone
          );
          return {
            ...prev,
            availableTables: tables,
            tableId: zoneMatch?._id ?? tables[0]?._id,
          };
        });
      } catch (e) {
        setState((prev) => ({
          ...prev,
          error:
            e instanceof Error
              ? e.message
              : "Error al cargar mesas disponibles",
        }));
      } finally {
        setState((prev) => ({ ...prev, loadingTables: false }));
      }
    },
    [state.guests]
  );

  // ── Submit ────────────────────────────────────────────────────

  const submitReservation = useCallback(async () => {
    if (!state.startIso || !state.endIso) {
      setState((prev) => ({
        ...prev,
        error: "Elegí un horario disponible antes de confirmar tu mesa.",
      }));
      return;
    }
    if (!state.customerName.trim() || !state.customerPhone.trim()) {
      setState((prev) => ({
        ...prev,
        error: "Completá tu nombre completo y teléfono para confirmar.",
      }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null, message: null }));

    const zoneLabels: Record<PreferredZone, string> = {
      indoor: "Salón Interior",
      outdoor: "Terraza Exterior",
      bar: "Barra VIP",
    };

    const noteParts: string[] = [];
    if (state.occasion.trim()) noteParts.push(`Ocasión: ${state.occasion.trim()}`);
    noteParts.push(`Zona preferida: ${zoneLabels[state.preferredZone]}`);
    if (state.notes.trim()) noteParts.push(state.notes.trim());

    try {
      const response = (await createReservation({
        customerName: state.customerName.trim(),
        customerPhone: state.customerPhone.trim(),
        customerEmail: state.customerEmail.trim() || undefined,
        startTime: state.startIso,
        endTime: state.endIso,
        guests: state.guests,
        date: state.date,
        preferredZone: state.preferredZone,
        tableId: state.tableId,
        notes: noteParts.join(" · "),
        guestDietaryRestrictions: normalizeGuestDietaryEntries(
          state.guestDietaryRestrictions
        )
          .map((g, idx) => ({
            guestName: g.guestName.trim() || `Invitado ${idx + 1}`,
            restrictions: g.restrictions,
            notes: g.notes?.trim() || undefined,
          }))
          .filter((g) => g.restrictions.length > 0),
      })) as {
        id?: string;
        _id?: string;
        table?: { number?: number | null; location?: string | null } | null;
        tableId?: { number?: number; location?: string } | string;
      } | null;

      const populatedTable =
        response?.table && typeof response.table === "object"
          ? response.table
          : response && typeof response.tableId === "object" && response.tableId !== null
            ? response.tableId
            : null;

      setState((prev) => ({
        ...prev,
        success: true,
        message: "Reserva confirmada. Te esperamos en Nebula.",
        createdReservation: {
          id: response?.id ?? response?._id,
          tableNumber:
            typeof populatedTable?.number === "number"
              ? populatedTable.number
              : undefined,
          tableLocation: populatedTable?.location ?? prev.preferredZone,
        },
      }));
    } catch (e) {
      setState((prev) => ({
        ...prev,
        error: e instanceof Error ? e.message : "Error al crear la reserva",
      }));
    } finally {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, [state]);

  // ── Reset & Edit ──────────────────────────────────────────────

  const resetReservation = useCallback(() => {
    setState({ ...INITIAL_STATE, date: getTodayLocalDate() });
  }, []);

  const editStep = useCallback((step: number) => {
    setState((prev) => ({
      ...prev,
      currentStep: step,
      completedSteps: prev.completedSteps.filter((s) => s < step),
    }));
  }, []);

  return {
    state,
    setDate,
    setGuests,
    setPreferredZone,
    setFormValue,
    setStep,
    setTableId,
    setGuestDietaryRestrictions,
    updateGuestDietary,
    loadAvailabilitySlots,
    checkAvailability,
    selectTimeSlot,
    submitReservation,
    resetReservation,
    editStep,
  };
}
