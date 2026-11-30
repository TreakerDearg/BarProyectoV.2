// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — Reservation API
// Endpoints: /reservations/check-availability, /reservations, /reservations/my,
//            /reservations/available/tables
// ─────────────────────────────────────────────────────────────────────────────

import { api } from './client';
import type {
  AvailabilityCheckResponse,
  CreateReservationPayload,
  ReservationDTO,
  AvailableTableDTO,
  TimeSlotDTO,
} from '../types/api';

function generateDefaultSlots(date: string): TimeSlotDTO[] {
  const times = ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00'];
  return times.map((t) => {
    const start = new Date(`${date}T${t}:00`);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    return {
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      available: true,
      tableCount: 3,
    };
  });
}

// ── Check availability ────────────────────────────────────────────────────────
export async function checkAvailability(
  date: string,
  guests: number
): Promise<AvailabilityCheckResponse> {
  try {
    const dayStart = new Date(date + 'T18:00:00');
    const dayEnd = new Date(date + 'T23:59:59');

    const res = await api.get<any>('/reservations/check-availability', {
      params: {
        start: dayStart.toISOString(),
        end: dayEnd.toISOString(),
        date,
        guests,
      },
    });

    const data = res.data?.data ?? res.data;

    let slots: TimeSlotDTO[] = [];
    if (Array.isArray(data)) {
      slots = data;
    } else if (Array.isArray(data?.slots)) {
      slots = data.slots;
    }

    if (slots.length === 0) {
      slots = generateDefaultSlots(date);
    }

    return {
      available: slots.some((s) => s.available),
      slots,
      date: data?.date ?? date,
      guests: data?.guests ?? guests,
    };
  } catch (error) {
    console.warn('[reservationApi] Fallback de disponibilidad activado:', error);
    const fallback = generateDefaultSlots(date);
    return {
      available: true,
      slots: fallback,
      date,
      guests,
    };
  }
}

// ── Create reservation ────────────────────────────────────────────────────────
export async function createReservation(
  payload: CreateReservationPayload
): Promise<ReservationDTO> {
  const res = await api.post<any>('/reservations', payload);
  return res.data?.data ?? res.data;
}

// ── My reservations (requires auth) ──────────────────────────────────────────
export async function getMyReservationsFromApi(params?: {
  upcoming?: boolean;
  limit?: number;
}): Promise<ReservationDTO[]> {
  try {
    const res = await api.get<any>('/reservations/my', { params });
    const raw = res.data?.data ?? res.data ?? [];
    const arr = Array.isArray(raw) ? raw : (raw?.reservations ?? raw?.items ?? []);
    return Array.isArray(arr) ? arr : [];
  } catch {
    // Fallback: endpoint genérico con filtro de usuario via token
    const res = await api.get<any>('/reservations', { params: { ...params, own: true } });
    const raw = res.data?.data ?? [];
    return Array.isArray(raw) ? raw : [];
  }
}

// ── Get available tables ─────────────────────────────────────────────────────
export async function getAvailableTables(
  startTime: string,
  endTime: string,
  guests: number
): Promise<AvailableTableDTO[]> {
  const res = await api.get<any>('/reservations/available/tables', {
    params: { startTime, endTime, guests },
  });
  const raw = res.data?.data ?? res.data ?? [];
  return Array.isArray(raw) ? raw : [];
}
