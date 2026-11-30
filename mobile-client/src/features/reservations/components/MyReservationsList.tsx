// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — MyReservationsList (v4: Nocturne Obsidian & Liquid Amber)
// Lista de reservas pasadas y próximas del cliente con badges de estado.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CalendarDays, Users, Clock } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NSkeleton } from '../../../components/shared/NSkeleton';
import type { ReservationDTO } from '../../../types/api';

const STATUS_LABEL: Record<string, string> = {
  pending:   'Pendiente',
  confirmed: 'Confirmada',
  seated:    'En mesa',
  completed: 'Completada',
  cancelled: 'Cancelada',
  'no-show': 'No asistió',
};

const STATUS_COLOR: Record<string, string> = {
  pending:   Colors.warning,
  confirmed: Colors.success,
  seated:    Colors.primary,
  completed: Colors.info,
  cancelled: Colors.error,
  'no-show': NocturneColors.outline,
};

function formatReservationDate(iso: string): string {
  const d = new Date(iso);
  return (
    d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  );
}

interface MyReservationsListProps {
  reservations: ReservationDTO[];
  loading:      boolean;
}

export function MyReservationsList({ reservations, loading }: MyReservationsListProps) {
  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mis reservas</Text>
        <NSkeleton height={72} radius={Radius.lg} />
        <NSkeleton height={72} radius={Radius.lg} />
      </View>
    );
  }

  if (reservations.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mis reservas</Text>
        <View style={styles.emptyCard}>
          <CalendarDays size={20} color={NocturneColors.outline} />
          <Text style={styles.emptyText}>No tenés reservas registradas todavía.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis reservas</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{reservations.length}</Text>
        </View>
      </View>

      <View style={styles.list}>
        {reservations.map((res) => {
          const status = res.status ?? 'pending';
          const badgeColor = STATUS_COLOR[status] ?? Colors.primary;
          const statusText = STATUS_LABEL[status] ?? status;

          return (
            <View key={res.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.dateRow}>
                  <CalendarDays size={15} color={Colors.primary} />
                  <Text style={styles.dateText}>{formatReservationDate(res.startTime)}</Text>
                </View>
                <View style={[styles.statusChip, { borderColor: badgeColor }]}>
                  <Text style={[styles.statusText, { color: badgeColor }]}>
                    {statusText}
                  </Text>
                </View>
              </View>

              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Users size={14} color={NocturneColors.onSurfaceVariant} />
                  <Text style={styles.detailText}>
                    {res.guests} persona{res.guests !== 1 ? 's' : ''}
                  </Text>
                </View>
                {res.tableNumber && (
                  <Text style={styles.detailText}>Mesa #{res.tableNumber}</Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           8,
  },
  title: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  badge: {
    backgroundColor:   NocturneColors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical:   2,
    borderRadius:      Radius.full,
  },
  badgeText: {
    ...Typography.labelSm,
    color: NocturneColors.onSurfaceVariant,
  },
  emptyCard: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             10,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
  },
  emptyText: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
  },
  list: {
    gap: Spacing.sm,
  },
  card: {
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             8,
  },
  cardHeader: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
  },
  dateText: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '600',
    fontSize:   14,
  },
  statusChip: {
    borderWidth:       1,
    paddingHorizontal: 8,
    paddingVertical:   2,
    borderRadius:      Radius.sm,
    backgroundColor:   'rgba(255, 255, 255, 0.04)',
  },
  statusText: {
    ...Typography.labelSm,
    fontWeight: '700',
    fontSize:   10,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           5,
  },
  detailText: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
  },
});

export default React.memo(MyReservationsList);
