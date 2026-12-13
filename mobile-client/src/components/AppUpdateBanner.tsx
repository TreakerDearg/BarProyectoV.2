import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Download, Sparkles, X, ArrowRight } from 'lucide-react-native';
import { useAppUpdateCheck } from '../hooks/useAppUpdateCheck';
import { Colors } from '../theme/colors';

export function AppUpdateBanner() {
  const { updateInfo, visible, dismissUpdate, openDownload } =
    useAppUpdateCheck();

  if (!visible || !updateInfo) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismissUpdate}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.badge}>
              <Sparkles size={13} color={Colors.vipGold} />
              <Text style={styles.badgeText}>ACTUALIZACIÓN DISPONIBLE</Text>
            </View>
            <TouchableOpacity
              onPress={dismissUpdate}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Cerrar aviso de actualización"
            >
              <X size={18} color={Colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            Nueva versión v{updateInfo.latestVersion}
          </Text>
          <Text style={styles.subtitle}>
            Tenés instalada la v{updateInfo.currentVersion}. Descargá el nuevo APK (
            {updateInfo.sizeLabel}) para recibir las últimas mejoras de Nebula.
          </Text>

          {!!updateInfo.releaseNotes && (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Novedades</Text>
              <Text style={styles.notesText} numberOfLines={4}>
                {updateInfo.releaseNotes}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={openDownload}
          >
            <Download size={18} color={Colors.onPrimary} />
            <Text style={styles.primaryBtnText}>Descargar actualización</Text>
            <ArrowRight size={16} color={Colors.onPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            activeOpacity={0.75}
            onPress={dismissUpdate}
          >
            <Text style={styles.secondaryBtnText}>Recordarme más tarde</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(7, 6, 8, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.vipGoldBorder,
    padding: 22,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.vipGoldMuted,
    borderWidth: 1,
    borderColor: Colors.vipGoldBorder,
  },
  badgeText: {
    color: Colors.vipGold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  title: {
    color: Colors.onSurface,
    fontSize: 21,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: Colors.onSurfaceVariant,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  notesBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 16,
  },
  notesLabel: {
    color: Colors.vipGold,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  notesText: {
    color: Colors.onSurface,
    fontSize: 13,
    lineHeight: 18,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  primaryBtnText: {
    color: Colors.onPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: Colors.onSurfaceVariant,
    fontSize: 13,
    fontWeight: '600',
  },
});
