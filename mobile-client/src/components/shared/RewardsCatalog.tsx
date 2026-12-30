// ─────────────────────────────────────────────────────────────────────────────
// NEBULA - RewardsCatalog
// Modal full-screen de catálogo de recompensas y cupones activos (Mis Cupones).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Gift, Star, Ticket, CheckCircle2, RotateCcw } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing, Radius } from '../../theme/spacing';

import { usePointsStore } from '../../stores/usePointsStore';
import {
  getPublicRewards,
  getMyVouchers,
  redeemReward,
  cancelMyVoucher,
} from '../../api/rewardApi';
import type { Reward, MyVoucher } from '../../api/rewardApi';

interface RewardsCatalogProps {
  visible: boolean;
  onClose: () => void;
}

type ModalTab = 'catalog' | 'vouchers';

const CATEGORY_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'drink', label: 'Bebidas' },
  { id: 'food', label: 'Cocina' },
  { id: 'discount', label: 'Descuentos' },
  { id: 'experience', label: 'Experiencias' },
];

const STATUS_LABEL: Record<MyVoucher['status'], string> = {
  pending: 'Pendiente en barra',
  claimed: 'Canjeado',
  cancelled: 'Cancelado',
};

export default function RewardsCatalog({ visible, onClose }: RewardsCatalogProps) {
  const balance = usePointsStore((s) => s.balance);
  const loadPoints = usePointsStore((s) => s.loadPoints);

  const [tab, setTab] = useState<ModalTab>('catalog');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [rewards, setRewards] = useState<Reward[]>([]);
  const [vouchers, setVouchers] = useState<MyVoucher[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);
  const [issuedVoucher, setIssuedVoucher] = useState<{ code: string; name: string } | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rewardsData, vouchersData] = await Promise.all([
        getPublicRewards(),
        getMyVouchers().catch(() => [] as MyVoucher[]),
      ]);
      setRewards(rewardsData);
      setVouchers(vouchersData);
    } catch {
      setError('No se pudieron cargar las recompensas. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      void fetchAll();
    }
  }, [visible, fetchAll]);

  const pendingCount = useMemo(
    () => vouchers.filter((v) => v.status === 'pending').length,
    [vouchers],
  );

  const filteredRewards = useMemo(
    () =>
      categoryFilter === 'all'
        ? rewards
        : rewards.filter((r) => r.category === categoryFilter),
    [rewards, categoryFilter],
  );

  const handleRedeem = (reward: Reward) => {
    if (reward.stock === 0 || balance < reward.pointsCost) return;

    Alert.alert(
      'Canjear recompensa',
      `¿Quieres canjear "${reward.name}" por ${reward.pointsCost} pts? Recibirás un código para mostrar en barra.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Canjear',
          onPress: async () => {
            setRedeeming(reward._id);
            try {
              const res = await redeemReward(reward._id);
              usePointsStore.getState().addLocal(
                -reward.pointsCost,
                `Canje: ${reward.name}`,
              );
              const issuedCode = res?.voucherCode || '';
              if (issuedCode) {
                setIssuedVoucher({ code: issuedCode, name: reward.name });
              } else {
                Alert.alert('Canje listo', `Canjeaste "${reward.name}". Revisa Mis Cupones.`);
              }
              void fetchAll();
              void loadPoints();
            } catch (e: unknown) {
              const err = e as { response?: { data?: { message?: string } }; message?: string };
              Alert.alert(
                'Error al canjear',
                err?.response?.data?.message ?? err?.message ?? 'Intenta de nuevo.',
              );
            } finally {
              setRedeeming(null);
            }
          },
        },
      ],
    );
  };

  const handleCancelVoucher = (voucher: MyVoucher) => {
    Alert.alert(
      'Cancelar cupón',
      `¿Cancelar #${voucher.code} y recuperar ${voucher.reward.pointsCost} pts?`,
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Cancelar y reembolsar',
          style: 'destructive',
          onPress: async () => {
            setCancellingCode(voucher.code);
            try {
              const res = await cancelMyVoucher(voucher.code);
              Alert.alert(
                'Puntos reembolsados',
                `Se devolvieron ${res.refundedPoints} pts a tu saldo.`,
              );
              await Promise.all([fetchAll(), loadPoints()]);
            } catch (e: unknown) {
              const err = e as { response?: { data?: { message?: string } }; message?: string };
              Alert.alert(
                'No se pudo cancelar',
                err?.response?.data?.message ?? err?.message ?? 'Intenta de nuevo.',
              );
            } finally {
              setCancellingCode(null);
            }
          },
        },
      ],
    );
  };

  const renderReward = ({ item }: { item: Reward }) => {
    const outOfStock = item.stock === 0;
    const canRedeem = !outOfStock && balance >= item.pointsCost;
    const isLoading = redeeming === item._id;
    const missing = Math.max(0, item.pointsCost - balance);

    return (
      <View style={styles.card}>
        <View style={styles.imageWrap}>
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={styles.image}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          ) : (
            <View style={styles.imageFallback}>
              <Gift size={28} color={NocturneColors.vipGold} />
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.titleRow}>
            <Text style={styles.rewardName} numberOfLines={1}>
              {item.name}
            </Text>
            {Boolean(item.discountPercent && item.discountPercent > 0) && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountBadgeText}>-{item.discountPercent}%</Text>
              </View>
            )}
          </View>
          {item.description ? (
            <Text style={styles.rewardDesc} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}

          <View style={styles.cardFooter}>
            <View style={styles.pointsBadge}>
              <Star size={11} color={NocturneColors.vipGold} />
              <Text style={styles.pointsBadgeText}>{item.pointsCost} pts</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.redeemBtn,
                !canRedeem && styles.redeemBtnDisabled,
              ]}
              onPress={() => handleRedeem(item)}
              disabled={!canRedeem || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={NocturneColors.onTertiary} />
              ) : (
                <Text
                  style={[
                    styles.redeemBtnText,
                    !canRedeem && styles.redeemBtnTextDisabled,
                  ]}
                >
                  {outOfStock
                    ? 'Agotado'
                    : canRedeem
                      ? 'Canjear'
                      : `Faltan ${missing} pts`}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderVoucher = ({ item }: { item: MyVoucher }) => {
    const isPending = item.status === 'pending';
    const isCancelling = cancellingCode === item.code;

    return (
      <View style={styles.voucherCard}>
        <View style={styles.voucherTop}>
          <View style={styles.codePill}>
            <Ticket size={14} color={GOLD} />
            <Text style={styles.codePillText}>{item.code}</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              item.status === 'pending'
                ? styles.statusPending
                : item.status === 'claimed'
                  ? styles.statusClaimed
                  : styles.statusCancelled,
            ]}
          >
            <Text style={styles.statusPillText}>{STATUS_LABEL[item.status]}</Text>
          </View>
        </View>

        <Text style={styles.voucherTitle}>{item.reward.name}</Text>
        <Text style={styles.voucherMeta}>
          {item.reward.pointsCost} pts · {new Date(item.redeemedAt).toLocaleDateString('es-AR')}
          {item.reward.category === 'discount' && item.reward.discountPercent
            ? ` · ${item.reward.discountPercent}% OFF`
            : ''}
        </Text>

        {isPending && (
          <View style={styles.voucherFooter}>
            <Text style={styles.voucherHint}>Muestra este código al bartender o caja.</Text>
            <TouchableOpacity
              style={styles.cancelBtn}
              disabled={isCancelling}
              onPress={() => handleCancelVoucher(item)}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color={Colors.error} />
              ) : (
                <>
                  <RotateCcw size={12} color={Colors.error} />
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Recompensas</Text>
            <View style={styles.balanceRow}>
              <Star size={14} color={GOLD} />
              <Text style={styles.balanceText}>{balance} pts disponibles</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <X size={20} color={Colors.onSurface} />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'catalog' && styles.tabBtnActive]}
            onPress={() => setTab('catalog')}
          >
            <Gift size={14} color={tab === 'catalog' ? GOLD : Colors.onSurfaceVariant} />
            <Text style={[styles.tabText, tab === 'catalog' && styles.tabTextActive]}>
              Catálogo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, tab === 'vouchers' && styles.tabBtnActive]}
            onPress={() => setTab('vouchers')}
          >
            <Ticket size={14} color={tab === 'vouchers' ? GOLD : Colors.onSurfaceVariant} />
            <Text style={[styles.tabText, tab === 'vouchers' && styles.tabTextActive]}>
              Mis cupones{pendingCount > 0 ? ` (${pendingCount})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'catalog' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {CATEGORY_FILTERS.map((f) => {
              const active = categoryFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                  onPress={() => setCategoryFilter(f.id)}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Sincronizando...</Text>
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchAll}>
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : tab === 'catalog' ? (
          filteredRewards.length === 0 ? (
            <View style={styles.centered}>
              <Gift size={40} color={Colors.outline} />
              <Text style={styles.emptyText}>No hay recompensas en esta categoría.</Text>
            </View>
          ) : (
            <FlatList
              data={filteredRewards}
              keyExtractor={(item) => item._id}
              renderItem={renderReward}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )
        ) : vouchers.length === 0 ? (
          <View style={styles.centered}>
            <Ticket size={40} color={Colors.outline} />
            <Text style={styles.emptyText}>Todavía no tienes cupones generados.</Text>
          </View>
        ) : (
          <FlatList
            data={vouchers}
            keyExtractor={(item) => item.redemptionId || item.code}
            renderItem={renderVoucher}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Modal de comprobante emitido */}
        <Modal
          visible={Boolean(issuedVoucher)}
          transparent
          animationType="fade"
          onRequestClose={() => setIssuedVoucher(null)}
        >
          <View style={styles.voucherOverlay}>
            <View style={styles.voucherDialog}>
              <CheckCircle2 size={36} color={NocturneColors.vipGold} />
              <Text style={styles.dialogTitle}>Cupón generado</Text>
              <Text style={styles.dialogSub}>{issuedVoucher?.name}</Text>

              <View style={styles.dialogCodeBox}>
                <Text style={styles.dialogCodeLabel}>CÓDIGO PARA BARRA</Text>
                <Text style={styles.dialogCode}>{issuedVoucher?.code}</Text>
              </View>

              <Text style={styles.dialogHint}>
                Muestra este código al bartender o caja. También queda guardado en Mis cupones.
              </Text>

              <View style={styles.dialogActions}>
                <TouchableOpacity
                  style={styles.dialogSecondaryBtn}
                  onPress={() => setIssuedVoucher(null)}
                >
                  <Text style={styles.dialogSecondaryText}>Cerrar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dialogPrimaryBtn}
                  onPress={() => {
                    setIssuedVoucher(null);
                    setTab('vouchers');
                  }}
                >
                  <Text style={styles.dialogPrimaryText}>Ver mis cupones</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

const GOLD = NocturneColors.vipGold;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.gutter,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: NocturneColors.borderSubtle,
  },
  headerTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    marginBottom: 2,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  balanceText: {
    ...Typography.labelMd,
    color: GOLD,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerHigh,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.sm,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
  },
  tabBtnActive: {
    backgroundColor: NocturneColors.vipGoldMuted,
    borderColor: NocturneColors.vipGoldBorder,
  },
  tabText: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
  },
  tabTextActive: {
    color: GOLD,
  },
  filterRow: {
    paddingHorizontal: Spacing.gutter,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
  },
  filterPillActive: {
    backgroundColor: NocturneColors.vipGoldMuted,
    borderColor: NocturneColors.vipGoldBorder,
  },
  filterText: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  filterTextActive: {
    color: GOLD,
  },
  list: {
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
    overflow: 'hidden',
  },
  imageWrap: {
    width: 80,
    height: 80,
    alignSelf: 'center',
    margin: Spacing.sm,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: NocturneColors.vipGoldMuted,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: {
    flex: 1,
    padding: Spacing.sm,
    gap: 4,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  rewardName: {
    ...Typography.labelLg,
    color: Colors.onSurface,
    flex: 1,
  },
  discountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: NocturneColors.vipGoldMuted,
    borderWidth: 1,
    borderColor: NocturneColors.vipGoldBorder,
  },
  discountBadgeText: {
    ...Typography.labelSm,
    color: GOLD,
  },
  rewardDesc: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 6,
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: NocturneColors.vipGoldMuted,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: NocturneColors.vipGoldBorder,
  },
  pointsBadgeText: {
    ...Typography.labelSm,
    color: GOLD,
  },
  redeemBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GOLD,
    borderRadius: Radius.full,
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
  },
  redeemBtnDisabled: {
    backgroundColor: Colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
  },
  redeemBtnText: {
    ...Typography.labelSm,
    color: NocturneColors.onTertiary,
    fontWeight: '700' as const,
  },
  redeemBtnTextDisabled: {
    color: Colors.onSurfaceVariant,
  },
  voucherCard: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
    padding: Spacing.md,
    gap: 6,
  },
  voucherTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.md,
    backgroundColor: NocturneColors.vipGoldMuted,
    borderWidth: 1,
    borderColor: NocturneColors.vipGoldBorder,
  },
  codePillText: {
    ...Typography.labelMd,
    color: GOLD,
    letterSpacing: 1.2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusPending: {
    backgroundColor: 'rgba(240, 180, 41, 0.16)',
  },
  statusClaimed: {
    backgroundColor: 'rgba(52, 211, 153, 0.16)',
  },
  statusCancelled: {
    backgroundColor: 'rgba(248, 113, 113, 0.16)',
  },
  statusPillText: {
    ...Typography.labelSm,
    color: Colors.onSurface,
  },
  voucherTitle: {
    ...Typography.labelLg,
    color: Colors.onSurface,
  },
  voucherMeta: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
  },
  voucherFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: NocturneColors.borderSubtle,
    gap: Spacing.sm,
  },
  voucherHint: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
  },
  cancelBtnText: {
    ...Typography.labelSm,
    color: Colors.error,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.gutter,
  },
  loadingText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
    textAlign: 'center',
  },
  emptyText: {
    ...Typography.bodyMd,
    color: Colors.outline,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: NocturneColors.vipGoldMuted,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: NocturneColors.vipGoldBorder,
  },
  retryBtnText: {
    ...Typography.labelMd,
    color: GOLD,
  },
  voucherOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.gutter,
  },
  voucherDialog: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: NocturneColors.vipGoldBorder,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dialogTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
  },
  dialogSub: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  dialogCodeBox: {
    width: '100%',
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: NocturneColors.vipGoldMuted,
    borderWidth: 1,
    borderColor: NocturneColors.vipGoldBorder,
    alignItems: 'center',
    marginVertical: Spacing.xs,
  },
  dialogCodeLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
    letterSpacing: 1,
  },
  dialogCode: {
    fontSize: 28,
    fontWeight: '800' as const,
    color: GOLD,
    letterSpacing: 3,
    marginTop: 4,
  },
  dialogHint: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  dialogActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    width: '100%',
  },
  dialogSecondaryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
    alignItems: 'center',
  },
  dialogSecondaryText: {
    ...Typography.labelMd,
    color: Colors.onSurface,
  },
  dialogPrimaryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: GOLD,
    alignItems: 'center',
  },
  dialogPrimaryText: {
    ...Typography.labelMd,
    color: NocturneColors.onTertiary,
    fontWeight: '700' as const,
  },
});
