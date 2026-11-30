// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — ReservasScreen (v4: Nocturne Obsidian & Liquid Amber)
// Flujo guiado de 3 pasos: Fecha+Personas → Horario → Datos → Confirmar
// Totalmente modularizado con componentes especializados en features/reservations.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarDays,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

import { Colors, NocturneColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing, Radius } from '../theme/spacing';
import { Gradients } from '../theme/gradients';
import { useAuthStore } from '../stores/useAuthStore';
import { checkAvailability, createReservation, getMyReservationsFromApi } from '../api/reservationApi';

import { QuickDatePicker } from '../features/reservations/components/QuickDatePicker';
import { GuestsAndZoneSelector, type ZoneType } from '../features/reservations/components/GuestsAndZoneSelector';
import { TimeSlotSelector } from '../features/reservations/components/TimeSlotSelector';
import { ReservationContactForm } from '../features/reservations/components/ReservationContactForm';
import { ReservationStepIndicator } from '../features/reservations/components/ReservationStepIndicator';
import { MyReservationsList } from '../features/reservations/components/MyReservationsList';

import type { TimeSlotDTO, ReservationDTO } from '../types/api';

function formatDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

function formatReservationDate(iso: string): string {
  const d = new Date(iso);
  return (
    d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  );
}

export default function ReservasScreen() {
  const tabBarHeight = useBottomTabBarHeight();
  const { user, token } = useAuthStore();

  // ── Estados de formulario ─────────────────────────────────────
  const [selectedDate,          setSelectedDate]          = useState<Date | null>(null);
  const [showDatePicker,        setShowDatePicker]        = useState(false);
  const [guests,                setGuests]                = useState(2);
  const [preferredZone,         setPreferredZone]         = useState<ZoneType | null>(null);
  const [slots,                 setSlots]                 = useState<TimeSlotDTO[]>([]);
  const [selectedSlot,          setSelectedSlot]          = useState<TimeSlotDTO | null>(null);
  const [loadingSlots,          setLoadingSlots]          = useState(false);

  const [customerName,          setCustomerName]          = useState(user?.name ?? '');
  const [customerPhone,         setCustomerPhone]         = useState(user?.phone ?? '');
  const [customerEmail,         setCustomerEmail]         = useState(user?.email ?? '');
  const [notes,                 setNotes]                 = useState('');
  const [dietaryRestrictions,   setDietaryRestrictions]   = useState<string[]>([]);

  const [submitting,            setSubmitting]            = useState(false);
  const [successReservation,    setSuccessReservation]    = useState<ReservationDTO | null>(null);
  const [formError,             setFormError]             = useState<string | null>(null);

  // ── Mis reservas ──────────────────────────────────────────────
  const [myReservations,        setMyReservations]        = useState<ReservationDTO[]>([]);
  const [loadingReservations,   setLoadingReservations]   = useState(false);

  // @ts-ignore
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name ?? '');
      setCustomerPhone(user.phone ?? '');
      setCustomerEmail(user.email ?? '');
    }
  }, [user]);

  // Cargar historial de reservas
  useEffect(() => {
    if (!token) return;
    setLoadingReservations(true);
    getMyReservationsFromApi({ upcoming: false, limit: 5 })
      .then((r) => setMyReservations(Array.isArray(r) ? r : []))
      .catch(() => setMyReservations([]))
      .finally(() => setLoadingReservations(false));
  }, [token, successReservation]);

  // Consultar disponibilidad al cambiar fecha o personas
  useEffect(() => {
    if (!selectedDate) return;
    setSelectedSlot(null);
    setSlots([]);
    setLoadingSlots(true);

    checkAvailability(formatDate(selectedDate), guests)
      .then((res) => setSlots(Array.isArray(res?.slots) ? res.slots : []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [selectedDate, guests]);

  const currentStep = !selectedDate ? 0 : !selectedSlot ? 1 : 2;

  const handleToggleDietary = (opt: string) => {
    setDietaryRestrictions((prev) =>
      prev.includes(opt) ? prev.filter((d) => d !== opt) : [...prev, opt]
    );
  };

  const validate = (): string | null => {
    if (!selectedDate) return 'Por favor elegí una fecha para tu reserva.';
    if (!selectedSlot) return 'Elegí un horario disponible.';
    if (guests < 1) return 'Al menos 1 persona.';
    if (customerName.trim().length < 2) return 'Ingresá tu nombre completo.';
    if (customerPhone.trim().length < 7) return 'Ingresá un teléfono de contacto válido.';
    return null;
  };

  const handleSubmit = async () => {
    setFormError(null);
    const err = validate();
    if (err) {
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch {}
      setFormError(err);
      return;
    }

    setSubmitting(true);
    try {
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
      const res = await createReservation({
        date:          formatDate(selectedDate!),
        startTime:     selectedSlot!.startTime,
        endTime:       selectedSlot!.endTime,
        guests,
        customerName:  customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        notes:         notes.trim() || undefined,
        guestDietaryRestrictions: dietaryRestrictions.length > 0 ? dietaryRestrictions : undefined,
      });

      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
      setSuccessReservation(res);

      // Limpiar formulario
      setSelectedDate(null);
      setSelectedSlot(null);
      setSlots([]);
      setNotes('');
      setPreferredZone(null);
      setDietaryRestrictions([]);

      setTimeout(() => {
        // @ts-ignore
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);
    } catch (apiErr: any) {
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch {}
      const msg = apiErr?.response?.data?.message ?? apiErr?.message ?? 'No se pudo confirmar la reserva.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSuccessReservation(null);
    setFormError(null);
    setSelectedDate(null);
    setSelectedSlot(null);
    setSlots([]);
    setNotes('');
    setPreferredZone(null);
    setDietaryRestrictions([]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: tabBarHeight + Spacing.xxl },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero Header */}
          <View style={styles.hero}>
            <LinearGradient
              {...Gradients.cardSheen}
              style={styles.heroFill}
              pointerEvents="none"
            />
            <View style={styles.heroWatermark} pointerEvents="none">
              <CalendarDays size={110} color={NocturneColors.emberGlow} strokeWidth={1} />
            </View>
            <View style={styles.heroContent}>
              <Text style={styles.screenLabel}>NEBULA LOUNGE</Text>
              <Text style={styles.screenTitle}>Reservá tu mesa</Text>
              <Text style={styles.heroSub}>
                Asegurá tu lugar y disfrutá de una noche de coctelería única.
              </Text>
            </View>
          </View>

          {/* Indicador de pasos */}
          <ReservationStepIndicator currentStep={currentStep} />

          {/* Banner de confirmación exitosa */}
          {successReservation && (
            <View style={styles.successBanner}>
              <CheckCircle2 size={28} color={Colors.success} />
              <View style={styles.successTextWrap}>
                <Text style={styles.successTitle}>¡Mesa confirmada!</Text>
                <Text style={styles.successSub}>
                  {successReservation.guests} personas · {formatReservationDate(successReservation.startTime)}
                </Text>
              </View>
              <TouchableOpacity onPress={handleReset} style={styles.successResetBtn}>
                <Text style={styles.successResetText}>Nueva</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Formulario Principal */}
          <View style={styles.formCard}>
            {/* Paso 1: Selector de fecha rápido */}
            <QuickDatePicker
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              showDatePicker={showDatePicker}
              onOpenPicker={() => setShowDatePicker(true)}
              onClosePicker={() => setShowDatePicker(false)}
            />

            {/* Selector de comensales y zona */}
            <GuestsAndZoneSelector
              guests={guests}
              onGuestsChange={setGuests}
              preferredZone={preferredZone}
              onZoneChange={setPreferredZone}
            />

            {/* Paso 2: Horarios disponibles */}
            <TimeSlotSelector
              slots={slots}
              selectedSlot={selectedSlot}
              onSelectSlot={setSelectedSlot}
              loading={loadingSlots}
              hasDate={Boolean(selectedDate)}
            />

            {/* Error si hubo */}
            {formError && (
              <View style={styles.errorBanner}>
                <AlertCircle size={16} color={Colors.error} />
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            )}

            {/* Paso 3: Datos personales si seleccionó horario */}
            {selectedSlot && (
              <ReservationContactForm
                name={customerName}
                onNameChange={setCustomerName}
                phone={customerPhone}
                onPhoneChange={setCustomerPhone}
                email={customerEmail}
                onEmailChange={setCustomerEmail}
                notes={notes}
                onNotesChange={setNotes}
                dietaryRestrictions={dietaryRestrictions}
                onToggleDietary={handleToggleDietary}
                onSubmit={handleSubmit}
                submitting={submitting}
                canSubmit={Boolean(selectedDate && selectedSlot)}
              />
            )}
          </View>

          {/* Historial de reservas */}
          {token && (
            <MyReservationsList
              reservations={myReservations}
              loading={loadingReservations}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex:            1,
    backgroundColor: NocturneColors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.gutter,
    gap:     Spacing.md,
  },
  hero: {
    borderRadius:    Radius.xxl,
    overflow:        'hidden',
    backgroundColor: NocturneColors.surfaceContainer,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    position:        'relative',
  },
  heroFill: {
    ...StyleSheet.absoluteFill,
  },
  heroWatermark: {
    position: 'absolute',
    right:    -10,
    top:      -10,
    opacity:  0.25,
  },
  heroContent: {
    padding: Spacing.lg,
    gap:     4,
  },
  screenLabel: {
    ...Typography.labelSm,
    color:         Colors.primary,
    letterSpacing: 1.5,
  },
  screenTitle: {
    ...Typography.headlineLg,
    color: NocturneColors.onSurface,
  },
  heroSub: {
    ...Typography.bodyMd,
    color: NocturneColors.onSurfaceVariant,
  },
  formCard: {
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xxl,
    padding:         Spacing.lg,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             Spacing.lg,
  },
  successBanner: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             12,
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.successBorder,
  },
  successTextWrap: {
    flex: 1,
    gap:  2,
  },
  successTitle: {
    ...Typography.titleMd,
    color:      Colors.success,
    fontWeight: '700',
  },
  successSub: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
  },
  successResetBtn: {
    paddingHorizontal: 12,
    paddingVertical:   6,
    borderRadius:      Radius.md,
    backgroundColor:   NocturneColors.surfaceContainerLow,
    borderWidth:       1,
    borderColor:       NocturneColors.borderSubtle,
  },
  successResetText: {
    ...Typography.labelSm,
    color: Colors.primary,
  },
  errorBanner: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               8,
    backgroundColor:   NocturneColors.errorMuted,
    borderRadius:      Radius.md,
    padding:           Spacing.md,
    borderWidth:       1,
    borderColor:       NocturneColors.errorBorder,
  },
  errorText: {
    ...Typography.bodySm,
    color: Colors.error,
    flex:  1,
  },
});
