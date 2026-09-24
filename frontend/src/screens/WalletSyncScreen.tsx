import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { WalletSyncEvent } from '../types';
import { api } from '../services/api';

interface WalletSyncScreenProps {
  events: WalletSyncEvent[];
  onRefresh: () => void;
}

export const WalletSyncScreen: React.FC<WalletSyncScreenProps> = ({ events, onRefresh }) => {
  const [simulating, setSimulating] = useState<boolean>(false);

  const simulateApplePay = async () => {
    setSimulating(true);
    try {
      await api.sendApplePayWebhook(
        'Supermercado Carrefour',
        94.20,
        'Compra semanal del hogar detectada vía Atajos iOS'
      );
      onRefresh();
    } catch (err) {
      alert('Error al simular pago Apple Pay');
    } finally {
      setSimulating(false);
    }
  };

  const simulateGooglePay = async () => {
    setSimulating(true);
    try {
      await api.sendGooglePayWebhook(
        'Farmacia San Pablo',
        38.50,
        'Compra detectada vía Android Google Wallet Listener'
      );
      onRefresh();
    } catch (err) {
      alert('Error al simular pago Google Pay');
    } finally {
      setSimulating(false);
    }
  };

  const simulateDebtPayment = async () => {
    setSimulating(true);
    try {
      await api.sendApplePayWebhook(
        'Abono Tarjeta Visa Oro',
        200.0,
        'Abono extraordinario detectado y aplicado al plan Bola de Nieve'
      );
      onRefresh();
    } catch (err) {
      alert('Error al simular abono a deuda');
    } finally {
      setSimulating(false);
    }
  };

  const handleConfirmSplit = async (eventId: string) => {
    await api.confirmEvent(eventId, 'confirmed_shared');
    onRefresh();
  };

  const handleConfirmPersonal = async (eventId: string) => {
    await api.confirmEvent(eventId, 'confirmed_personal');
    onRefresh();
  };

  const handleApplyToDebt = async (eventId: string) => {
    await api.confirmEvent(eventId, 'applied_to_debt', 'debt-visa');
    onRefresh();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Live Status Header */}
      <View style={styles.statusHeader}>
        <View style={styles.statusLeft}>
          <View style={styles.livePulse} />
          <Text style={styles.statusTitle}>Sincronización en Vivo Activa</Text>
        </View>
        <Text style={styles.devicesText}>2 dispositivos vinculados</Text>
      </View>

      {/* Connected Devices */}
      <View style={styles.walletsGrid}>
        {/* Apple Wallet Card */}
        <View style={styles.walletCard}>
          <View style={styles.walletHeader}>
            <Ionicons name="logo-apple" size={24} color={COLORS.textPrimary} />
            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>En línea</Text>
            </View>
          </View>
          <Text style={styles.walletDevice}>iPhone 15 Pro de Beltrán</Text>
          <Text style={styles.walletBank}>Santander Débito *4920</Text>
          <View style={styles.syncMechanismPill}>
            <Ionicons name="git-network" size={12} color={COLORS.primaryLight} style={{ marginRight: 4 }} />
            <Text style={styles.syncMechanismText}>Atajos de iOS (Automático)</Text>
          </View>
        </View>

        {/* Google Wallet Card */}
        <View style={styles.walletCard}>
          <View style={styles.walletHeader}>
            <Ionicons name="logo-google" size={24} color={COLORS.secondaryLight} />
            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>En línea</Text>
            </View>
          </View>
          <Text style={styles.walletDevice}>Pixel 8 de Sofía</Text>
          <Text style={styles.walletBank}>BBVA Crédito *8114</Text>
          <View style={styles.syncMechanismPill}>
            <Ionicons name="radio" size={12} color={COLORS.partnerPurple} style={{ marginRight: 4 }} />
            <Text style={[styles.syncMechanismText, { color: COLORS.partnerPurple }]}>
              Android Listener
            </Text>
          </View>
        </View>
      </View>

      {/* Interactive Simulation Panel */}
      <View style={styles.simPanel}>
        <Text style={styles.simPanelTitle}>Probar Sincronización en Vivo</Text>
        <Text style={styles.simPanelSub}>
          Dispara un evento de pago instantáneo hacia el backend en Go:
        </Text>

        <View style={styles.simButtonsRow}>
          <TouchableOpacity
            style={styles.simBtn}
            onPress={simulateApplePay}
            disabled={simulating}
          >
            <Ionicons name="logo-apple" size={14} color="#FFF" style={{ marginRight: 4 }} />
            <Text style={styles.simBtnText}>Apple Pay ($94.20)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.simBtn, { backgroundColor: COLORS.surfaceContainerHighest }]}
            onPress={simulateGooglePay}
            disabled={simulating}
          >
            <Ionicons name="logo-google" size={14} color={COLORS.secondaryLight} style={{ marginRight: 4 }} />
            <Text style={styles.simBtnText}>Google Pay ($38.50)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.simBtn, { backgroundColor: COLORS.primaryGhost, borderWidth: 1, borderColor: COLORS.primary }]}
            onPress={simulateDebtPayment}
            disabled={simulating}
          >
            <Ionicons name="cash" size={14} color={COLORS.primaryLight} style={{ marginRight: 4 }} />
            <Text style={[styles.simBtnText, { color: COLORS.primaryLight }]}>Abono Deuda ($200)</Text>
          </TouchableOpacity>
        </View>
        {simulating && <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 8 }} />}
      </View>

      {/* Real-time Transactions Feed */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Feed de Pagos Detectados</Text>
      </View>

      <View style={styles.feedList}>
        {events.map((evt) => {
          const isPending = evt.status === 'pending_review';
          const isDebt = evt.status === 'applied_to_debt' || evt.aiSuggestionAction === 'debt_payoff';

          return (
            <View
              key={evt.id}
              style={[
                styles.feedCard,
                isPending && styles.feedCardPending,
                isDebt && styles.feedCardDebt,
              ]}
            >
              <View style={styles.feedTopRow}>
                <View style={styles.feedMerchantCol}>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.sourceBadge,
                        {
                          backgroundColor:
                            evt.walletSource === 'apple_pay' ? COLORS.primaryGhost : COLORS.partnerPurpleGhost,
                        },
                      ]}
                    >
                      <Ionicons
                        name={evt.walletSource === 'apple_pay' ? 'logo-apple' : 'logo-google'}
                        size={12}
                        color={evt.walletSource === 'apple_pay' ? COLORS.primaryLight : COLORS.partnerPurple}
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={[
                          styles.sourceBadgeText,
                          {
                            color:
                              evt.walletSource === 'apple_pay' ? COLORS.primaryLight : COLORS.partnerPurple,
                          },
                        ]}
                      >
                        {evt.userName} · {evt.cardSummary}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.feedMerchant}>{evt.merchant}</Text>
                </View>

                <View style={styles.feedAmountCol}>
                  <Text style={styles.feedAmount}>${evt.amount.toFixed(2)}</Text>
                  <Text style={styles.feedTime}>
                    {new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </View>

              {/* AI Suggestion Box */}
              <View style={styles.aiSuggestionBox}>
                <Ionicons name="sparkles" size={14} color={COLORS.amber} style={{ marginRight: 6 }} />
                <Text style={styles.aiSuggestionText}>
                  Sugerencia IA: <Text style={{ color: COLORS.textPrimary, fontWeight: '600' }}>{evt.aiSuggestionCategory}</Text>
                </Text>
              </View>

              {/* Status / Quick Actions */}
              {isPending ? (
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={styles.actionBtnConfirm}
                    onPress={() => handleConfirmSplit(evt.id)}
                  >
                    <Ionicons name="checkmark" size={14} color="#064E3B" style={{ marginRight: 4 }} />
                    <Text style={styles.actionBtnConfirmText}>Confirmar 50/50</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnOutline}
                    onPress={() => handleConfirmPersonal(evt.id)}
                  >
                    <Text style={styles.actionBtnOutlineText}>Gasto Personal</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnDebt}
                    onPress={() => handleApplyToDebt(evt.id)}
                  >
                    <Ionicons name="arrow-down" size={14} color={COLORS.secondaryLight} style={{ marginRight: 4 }} />
                    <Text style={styles.actionBtnDebtText}>Abonar a Deuda</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.confirmedRow}>
                  <Ionicons name="checkmark-circle" size={16} color={COLORS.primaryLight} style={{ marginRight: 4 }} />
                  <Text style={styles.confirmedText}>
                    {evt.status === 'applied_to_debt'
                      ? 'Aplicado al plan de amortización de deuda'
                      : evt.status === 'confirmed_shared'
                      ? 'Clasificado como gasto compartido del hogar'
                      : 'Clasificado como gasto personal'}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Security Card */}
      <View style={styles.securityCard}>
        <Ionicons name="shield-checkmark" size={24} color={COLORS.primaryLight} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.securityTitle}>Seguridad Bancaria de Grado Militar</Text>
          <Text style={styles.securityText}>
            Cifrado AES-256 de punto a punto. Tus credenciales y números de tarjeta nunca salen de tu dispositivo.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  livePulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 8,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  devicesText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  walletsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  walletCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryGhost,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.primaryLight,
    marginRight: 4,
  },
  onlineText: {
    fontSize: 10,
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  walletDevice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  walletBank: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 10,
  },
  syncMechanismPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  syncMechanismText: {
    fontSize: 10,
    color: COLORS.primaryLight,
    fontWeight: '600',
  },
  simPanel: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.secondaryGhost,
  },
  simPanelTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  simPanelSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 12,
  },
  simButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  simBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  simBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  feedList: {
    gap: 12,
    marginBottom: 20,
  },
  feedCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  feedCardPending: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  feedCardDebt: {
    borderColor: COLORS.secondary,
  },
  feedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  feedMerchantCol: {
    flex: 1,
  },
  badgeRow: {
    marginBottom: 4,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  feedMerchant: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  feedAmountCol: {
    alignItems: 'flex-end',
  },
  feedAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  feedTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  aiSuggestionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  aiSuggestionText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  actionBtnConfirm: {
    flex: 1.2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionBtnConfirmText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#064E3B',
  },
  actionBtnOutline: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionBtnOutlineText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  actionBtnDebt: {
    flex: 1.1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryGhost,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionBtnDebtText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.secondaryLight,
  },
  confirmedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  confirmedText: {
    fontSize: 11,
    color: COLORS.primaryLight,
  },
  securityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  securityTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  securityText: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
});
