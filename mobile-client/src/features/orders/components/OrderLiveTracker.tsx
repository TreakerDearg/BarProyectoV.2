// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — OrderLiveTracker (v4: Nocturne Obsidian & Liquid Amber)
// Vista de seguimiento en tiempo real de la comanda con Socket.IO y pasos animados.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import {
  CheckCircle2, Flame, Sparkles,
  Clock, Receipt, ChefHat, PhoneCall, RefreshCw,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NButton } from '../../../components/shared/NButton';
import { NToast } from '../../../components/shared/NToast';
import { StatusBadge } from '../../../components/shared/StatusBadge';
import { getTableDetails } from '../../../api/tableApi';
import { getOrderById } from '../../../api/orderApi';
import { socketService } from '../../../socket/socketService';
import {
  ORDER_STATUS_STEPS,
  getOrderStepIndex,
  getOrderEtaMinutes,
  getOrderStatusMessage,
  getOrderStatusMeta,
} from '../../../utils/status';

import type { OrderPublicDTO, TablePublicDTO } from '../../../types/api';
import type { RootTabParamList } from '../../../navigation/types';

interface OrderLiveTrackerProps {
  order:     OrderPublicDTO;
  onReorder: (order: OrderPublicDTO) => void;
}

function fmtPrice(n: number) {
  return `$${n.toLocaleString('es-AR')}`;
}

export function OrderLiveTracker({ order, onReorder }: OrderLiveTrackerProps) {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const [currentOrder, setCurrentOrder] = useState<OrderPublicDTO>(order);
  const [tableSummary, setTableSummary] = useState<TablePublicDTO | null>(null);
  const [refreshing,   setRefreshing]   = useState(false);
  const [toastMsg,     setToastMsg]     = useState<string | null>(null);

  const stepIndex  = getOrderStepIndex(currentOrder.status);
  const statusMeta = getOrderStatusMeta(currentOrder.status);
  const StatusIcon = statusMeta.icon;

  const progressAnim = useRef(
    new Animated.Value(stepIndex >= 0 ? (stepIndex + 1) / ORDER_STATUS_STEPS.length : 0.33)
  ).current;

  const stepScaleAnims = useRef(
    ORDER_STATUS_STEPS.map((_, i) => new Animated.Value(i <= stepIndex ? 1 : 0))
  ).current;

  const animateProgress = (newStepIdx: number) => {
    Animated.timing(progressAnim, {
      toValue:         (newStepIdx + 1) / ORDER_STATUS_STEPS.length,
      duration:        500,
      easing:          Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    ORDER_STATUS_STEPS.forEach((_, i) => {
      if (i <= newStepIdx) {
        Animated.spring(stepScaleAnims[i], {
          toValue:         1,
          friction:        6,
          useNativeDriver: true,
        }).start();
      }
    });
  };

  useEffect(() => {
    animateProgress(stepIndex);

    const unsubOrder = socketService.onOrderUpdate((updated) => {
      if (updated?.id === currentOrder.id || updated?._id === currentOrder.id) {
        try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
        setCurrentOrder((prev) => {
          const merged = { ...prev, ...updated };
          animateProgress(getOrderStepIndex(merged.status));
          return merged;
        });
      }
    });

    const unsubItem = socketService.onItemReady((data) => {
      if (data?.orderId === currentOrder.id) {
        try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
        reloadOrder();
      }
    });

    if (currentOrder.table) {
      getTableDetails(currentOrder.table)
        .then(setTableSummary)
        .catch(() => {});
    }

    return () => {
      unsubOrder();
      unsubItem();
    };
  }, [currentOrder.id]);

  const reloadOrder = useCallback(async () => {
    setRefreshing(true);
    try {
      const fresh = await getOrderById(currentOrder.id);
      setCurrentOrder(fresh);
      animateProgress(getOrderStepIndex(fresh.status));
      if (currentOrder.table) {
        const tbl = await getTableDetails(currentOrder.table);
        setTableSummary(tbl);
      }
    } catch {} finally {
      setRefreshing(false);
    }
  }, [currentOrder.id, currentOrder.table]);

  const handleCallWaiter = () => {
    try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
    setToastMsg('Se notificó al personal de barra. En breve se acercan a tu mesa.');
  };

  const isCancelled  = currentOrder.status === 'cancelled';
  const showEstimate = currentOrder.status === 'pending' || currentOrder.status === 'in-progress';

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <NToast
        visible={!!toastMsg}
        message={toastMsg ?? ''}
        variant="info"
        onHide={() => setToastMsg(null)}
      />

      {/* Card de Estado Principal con Aura Ambarina */}
      <View style={styles.timelineCard}>
        <View style={styles.headerRow}>
          <Text style={styles.orderNumLabel}>Comanda en curso</Text>
          <Text style={styles.orderNumber}>
            #{currentOrder.id.slice(-4).toUpperCase()}
          </Text>
        </View>

        {/* Hero de estado */}
        <View style={styles.statusHero}>
          <View style={[styles.statusHeroIcon, { backgroundColor: statusMeta.bg }]}>
            <StatusIcon size={26} color={statusMeta.color} />
          </View>
          <Text style={[styles.statusHeroLabel, { color: statusMeta.color }]}>
            {statusMeta.label}
          </Text>
          <Text style={styles.statusHeroMsg}>
            {getOrderStatusMessage(currentOrder.status)}
          </Text>

          {showEstimate && (
            <View style={styles.etaChip}>
              <Clock size={14} color={Colors.info} />
              <Text style={styles.etaChipText}>
                Listo en ~{getOrderEtaMinutes(currentOrder.status)} min
              </Text>
            </View>
          )}
        </View>

        {/* Barra de progreso */}
        {!isCancelled && (
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressAnim.interpolate({
                    inputRange:  [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        )}

        {/* Pasos de estado */}
        {!isCancelled && (
          <View style={styles.stepsRow}>
            {ORDER_STATUS_STEPS.map((step, idx) => {
              const done   = idx < stepIndex;
              const active = idx === stepIndex;
              const StepIcon = idx === 0 ? CheckCircle2 : idx === 1 ? Flame : Sparkles;
              return (
                <View key={step} style={styles.stepCol}>
                  <Animated.View
                    style={[
                      styles.stepIconBox,
                      (done || active) && styles.stepIconBoxActive,
                      { transform: [{ scale: stepScaleAnims[idx] }] },
                    ]}
                  >
                    <StepIcon
                      size={15}
                      color={(done || active) ? '#240B00' : NocturneColors.outline}
                    />
                  </Animated.View>
                  <Text
                    style={[
                      styles.stepLabel,
                      (done || active) && styles.stepLabelActive,
                    ]}
                  >
                    {getOrderStatusMeta(step).label}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Detalle de ítems de la comanda */}
      <View style={styles.itemsCard}>
        <Text style={styles.cardSectionTitle}>Cócteles y platos pedidos</Text>
        {currentOrder.items?.map((item, idx) => (
          <View key={idx} style={styles.trackItemRow}>
            <View style={styles.trackItemBullet}>
              <Text style={styles.trackItemQty}>{item.quantity}×</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.trackItemName}>{item.name}</Text>
              {item.notes ? (
                <Text style={styles.trackItemNotes}>{item.notes}</Text>
              ) : null}
            </View>
            <StatusBadge kind="item" status={item.status ?? 'pending'} />
          </View>
        ))}

        {(currentOrder.discountTotal ?? 0) > 0 && (
          <View style={[styles.checkRow, { paddingTop: 8, borderTopWidth: 1, borderTopColor: NocturneColors.borderSubtle }]}>
            <Text style={[styles.checkLabel, { color: Colors.success }]}>
              Descuentos aplicados
            </Text>
            <Text style={[styles.checkValue, { color: Colors.success }]}>
              -{fmtPrice(currentOrder.discountTotal ?? 0)}
            </Text>
          </View>
        )}
        <View style={styles.checkRow}>
          <Text style={styles.checkLabel}>Total de comanda</Text>
          <Text style={styles.checkValue}>{fmtPrice(currentOrder.total ?? 0)}</Text>
        </View>
      </View>

      {/* Resumen de mesa si aplica */}
      {tableSummary && (
        <View style={styles.checkCard}>
          <View style={styles.checkHeader}>
            <Receipt size={16} color={Colors.primary} />
            <Text style={styles.checkTitle}>
              Cuenta de Mesa #{tableSummary.number}
            </Text>
          </View>
          <View style={styles.checkRow}>
            <Text style={styles.checkLabel}>Total consumido</Text>
            <Text style={styles.checkValue}>
              {fmtPrice(tableSummary.totalAmount ?? 0)}
            </Text>
          </View>
          <View style={styles.checkRow}>
            <Text style={styles.checkLabel}>Saldo pendiente</Text>
            <Text style={[styles.checkValue, { color: Colors.error }]}>
              {fmtPrice(tableSummary.balanceDue ?? 0)}
            </Text>
          </View>
        </View>
      )}

      {/* Botones de acción contextuales */}
      <View style={styles.actions}>
        <NButton
          label={refreshing ? 'Actualizando...' : 'Actualizar comanda'}
          onPress={reloadOrder}
          loading={refreshing}
          variant="ghost"
          fullWidth
          icon={<RefreshCw size={16} color={Colors.primary} />}
        />
        {(currentOrder.status === 'completed' || currentOrder.status === 'cancelled') && (
          <NButton
            label="Pedir de nuevo"
            onPress={() => onReorder(currentOrder)}
            variant="primary"
            fullWidth
            icon={<RefreshCw size={16} color={Colors.onPrimary} />}
          />
        )}
        <NButton
          label="Pedir algo más de la carta"
          variant="ghost"
          icon={<ChefHat size={16} color={Colors.primary} />}
          onPress={() => navigation.navigate('Carta')}
          fullWidth
        />
        <NButton
          label="Llamar al personal de barra"
          variant="ghost"
          icon={<PhoneCall size={16} color={Colors.primary} />}
          onPress={handleCallWaiter}
          fullWidth
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding:        Spacing.gutter,
    gap:            Spacing.md,
    paddingBottom:  Spacing.scrollBottom,
  },
  timelineCard: {
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xxl,
    padding:         Spacing.lg,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             Spacing.md,
  },
  headerRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  orderNumLabel: {
    ...Typography.labelMd,
    color: NocturneColors.onSurfaceVariant,
  },
  orderNumber: {
    ...Typography.titleMd,
    color:      Colors.primary,
    fontWeight: '700',
  },
  statusHero: {
    alignItems: 'center',
    gap:        8,
    paddingVertical: Spacing.sm,
  },
  statusHeroIcon: {
    width:           56,
    height:          56,
    borderRadius:    28,
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    4,
  },
  statusHeroLabel: {
    ...Typography.headlineSm,
    fontWeight: '700',
  },
  statusHeroMsg: {
    ...Typography.bodyMd,
    color:     NocturneColors.onSurfaceVariant,
    textAlign: 'center',
  },
  etaChip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    backgroundColor:   NocturneColors.infoMuted,
    paddingHorizontal: 12,
    paddingVertical:   6,
    borderRadius:      Radius.full,
    marginTop:         4,
  },
  etaChipText: {
    ...Typography.labelSm,
    color:      Colors.info,
    fontWeight: '600',
  },
  progressTrack: {
    height:          6,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    3,
    overflow:        'hidden',
    marginVertical:  Spacing.xs,
  },
  progressBar: {
    height:          '100%',
    backgroundColor: Colors.primary,
    borderRadius:    3,
  },
  stepsRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
  },
  stepCol: {
    alignItems: 'center',
    gap:        6,
  },
  stepIconBox: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: NocturneColors.surfaceContainerLow,
    justifyContent:  'center',
    alignItems:      'center',
  },
  stepIconBoxActive: {
    backgroundColor: Colors.primary,
  },
  stepLabel: {
    ...Typography.labelSm,
    color:    NocturneColors.outline,
    fontSize: 9,
  },
  stepLabelActive: {
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  itemsCard: {
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             Spacing.sm,
  },
  cardSectionTitle: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '600',
  },
  trackItemRow: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: NocturneColors.borderSubtle,
  },
  trackItemBullet: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: NocturneColors.surfaceContainerLow,
    justifyContent:  'center',
    alignItems:      'center',
  },
  trackItemQty: {
    ...Typography.labelSm,
    color:      Colors.primary,
    fontWeight: '700',
  },
  trackItemName: {
    ...Typography.bodyMd,
    color:      NocturneColors.onSurface,
    fontWeight: '500',
  },
  trackItemNotes: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
    fontStyle: 'italic',
  },
  checkCard: {
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             Spacing.xs,
  },
  checkHeader: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           8,
    marginBottom:  4,
  },
  checkTitle: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '600',
  },
  checkRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  checkLabel: {
    ...Typography.bodyMd,
    color: NocturneColors.onSurfaceVariant,
  },
  checkValue: {
    ...Typography.bodyMd,
    color:      NocturneColors.onSurface,
    fontWeight: '600',
  },
  actions: {
    gap: Spacing.sm,
  },
});

export default React.memo(OrderLiveTracker);
