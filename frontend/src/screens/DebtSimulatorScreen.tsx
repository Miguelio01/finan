import React, { useState, useEffect } from 'react';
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
import { DebtSimulationResult } from '../types';
import { api } from '../services/api';

interface DebtSimulatorScreenProps {
  onAbonoExtraSuccess?: () => void;
}

export const DebtSimulatorScreen: React.FC<DebtSimulatorScreenProps> = ({ onAbonoExtraSuccess }) => {
  const [strategy, setStrategy] = useState<'snowball' | 'avalanche'>('snowball');
  const [extraAmount, setExtraAmount] = useState<number>(250);
  const [loading, setLoading] = useState<boolean>(true);
  const [result, setResult] = useState<DebtSimulationResult | null>(null);
  const [showAbonoModal, setShowAbonoModal] = useState<boolean>(false);

  useEffect(() => {
    loadSimulation();
  }, [strategy, extraAmount]);

  const loadSimulation = async () => {
    setLoading(true);
    try {
      const res = await api.simulateDebts(strategy, extraAmount);
      setResult(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyExtraPayment = async () => {
    if (!result || result.prioritizedDebts.length === 0) return;
    const topDebt = result.prioritizedDebts[0];
    try {
      // Simulate an extra payment via Apple Pay
      await api.sendApplePayWebhook(
        `Abono Extra a ${topDebt.name}`,
        extraAmount,
        'Abono extraordinario procesado desde simulador'
      );
      setShowAbonoModal(false);
      loadSimulation();
      if (onAbonoExtraSuccess) onAbonoExtraSuccess();
      alert(`¡Abono de $${extraAmount} registrado con éxito a ${topDebt.name}!`);
    } catch (err) {
      alert('Error al procesar el abono');
    }
  };

  const extraOptions = [0, 100, 250, 400, 600, 1000];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Strategy Toggle */}
      <View style={styles.strategyRow}>
        <TouchableOpacity
          style={[styles.strategyPill, strategy === 'snowball' && styles.strategyPillActive]}
          onPress={() => setStrategy('snowball')}
        >
          <Ionicons
            name="snow"
            size={16}
            color={strategy === 'snowball' ? COLORS.primaryLight : COLORS.textMuted}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.strategyText, strategy === 'snowball' && styles.strategyTextActive]}>
            Bola de Nieve (Menor saldo)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.strategyPill, strategy === 'avalanche' && styles.strategyPillActive]}
          onPress={() => setStrategy('avalanche')}
        >
          <Ionicons
            name="flame"
            size={16}
            color={strategy === 'avalanche' ? COLORS.primaryLight : COLORS.textMuted}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.strategyText, strategy === 'avalanche' && styles.strategyTextActive]}>
            Avalancha (Mayor interés)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Extra Payment Slider / Stepper Selector */}
      <View style={styles.simulatorCard}>
        <View style={styles.simulatorHeader}>
          <Text style={styles.cardLabel}>Aporte Extra Mensual Conjunto</Text>
          <Text style={styles.extraAmountHighlight}>+${extraAmount}/mes</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
          {extraOptions.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={[styles.amountChip, extraAmount === opt && styles.amountChipActive]}
              onPress={() => setExtraAmount(opt)}
            >
              <Text style={[styles.amountChipText, extraAmount === opt && styles.amountChipTextActive]}>
                {opt === 0 ? 'Sin extra ($0)' : `+$${opt}/mes`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Dynamic Impact Banner */}
        {result && (
          <View style={styles.impactBanner}>
            <Ionicons name="flash" size={18} color={COLORS.primaryLight} style={{ marginRight: 8 }} />
            <Text style={styles.impactText}>
              Con <Text style={styles.impactBold}>+${extraAmount} extra</Text> te liberas de deudas{' '}
              <Text style={styles.impactBold}>{result.monthsSaved} meses antes</Text> y ahorras{' '}
              <Text style={styles.impactBold}>${result.interestSaved.toLocaleString()} en intereses</Text>.
            </Text>
          </View>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 30 }} />
      ) : result ? (
        <>
          {/* Milestone Hero Card */}
          <View style={styles.milestoneCard}>
            <View style={styles.milestoneTop}>
              <View>
                <Text style={styles.milestoneSub}>Fecha estimada libres de deuda:</Text>
                <Text style={styles.milestoneDate}>{result.projectedPayoffDate}</Text>
              </View>
              <View style={styles.celebrateBadge}>
                <Ionicons name="trophy" size={16} color={COLORS.amber} style={{ marginRight: 4 }} />
                <Text style={styles.celebrateText}>¡Meta Hogar!</Text>
              </View>
            </View>

            <View style={styles.statsSplit}>
              <View style={styles.statBox}>
                <Text style={styles.statBoxLabel}>Meses restantes</Text>
                <Text style={styles.statBoxVal}>{result.acceleratedMonths} meses</Text>
                <Text style={styles.statBoxSub}>(-{result.monthsSaved} meses)</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statBoxLabel}>Intereses ahorrados</Text>
                <Text style={[styles.statBoxVal, { color: COLORS.primaryLight }]}>
                  ${result.interestSaved.toLocaleString()}
                </Text>
                <Text style={styles.statBoxSub}>Total saldo: ${result.totalDebt.toLocaleString()}</Text>
              </View>
            </View>
          </View>

          {/* Couple Contribution Split Card */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>División Proporcional del Esfuerzo</Text>
          </View>

          <View style={styles.partnerSplitCard}>
            <View style={styles.partnerRow}>
              {result.partnerAllocations.map((p) => (
                <View key={p.userId} style={styles.partnerCol}>
                  <View style={[styles.partnerAvatar, { backgroundColor: p.avatarColor }]}>
                    <Text style={styles.partnerAvatarText}>{p.userName[0]}</Text>
                  </View>
                  <Text style={styles.partnerName}>{p.userName}</Text>
                  <Text style={styles.partnerAmount}>${p.monthlyShare}/mes</Text>
                  <Text style={styles.partnerPct}>({p.percentage}% del esfuerzo)</Text>
                </View>
              ))}
            </View>

            <View style={styles.splitBar}>
              <View style={[styles.splitBarFill1, { flex: result.partnerAllocations[0]?.percentage || 57 }]} />
              <View style={[styles.splitBarFill2, { flex: result.partnerAllocations[1]?.percentage || 43 }]} />
            </View>
            <Text style={styles.splitFooterText}>
              Calculado según ingreso relativo (Beltrán $2,500 / Sofía $2,000)
            </Text>
          </View>

          {/* Prioritized Debts List */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Orden de Liquidación ({strategy === 'snowball' ? 'Menor Saldo' : 'Mayor Interés'})
            </Text>
          </View>

          <View style={styles.debtsList}>
            {result.prioritizedDebts.map((d, index) => {
              const isPriority1 = index === 0;
              return (
                <View
                  key={d.id}
                  style={[styles.debtItemCard, isPriority1 && styles.debtItemPriority1]}
                >
                  <View style={styles.debtItemTop}>
                    <View>
                      <View style={styles.badgeRow}>
                        <View
                          style={[
                            styles.priorityPill,
                            isPriority1 ? styles.priorityPill1 : styles.priorityPillOther,
                          ]}
                        >
                          <Text
                            style={[
                              styles.priorityPillText,
                              isPriority1 && styles.priorityPillText1,
                            ]}
                          >
                            Prioridad #{index + 1} {isPriority1 ? '(En liquidación activa)' : ''}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.debtName}>{d.name}</Text>
                    </View>
                    <View style={styles.debtItemBalance}>
                      <Text style={styles.debtItemBalanceVal}>${d.remainingBalance.toLocaleString()}</Text>
                      <Text style={styles.debtItemApr}>{d.interestRateApr}% APR</Text>
                    </View>
                  </View>

                  <View style={styles.debtItemFooter}>
                    <Text style={styles.debtFooterText}>
                      Cuota mínima: <Text style={{ color: COLORS.textPrimary }}>${d.minimumPayment}/mes</Text>
                    </Text>
                    <Text style={styles.debtPayoffText}>
                      Liquidación: {d.estimatedPayoff || 'En progreso'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Action Button: Abono Extra */}
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => setShowAbonoModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="rocket" size={18} color="#064E3B" style={{ marginRight: 8 }} />
            <Text style={styles.ctaButtonText}>
              Registrar Abono Extra (${extraAmount}) a Prioridad 1
            </Text>
          </TouchableOpacity>
        </>
      ) : null}

      {/* Confirmation Modal */}
      {showAbonoModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="card-outline" size={24} color={COLORS.primaryLight} />
              <Text style={styles.modalTitle}>Confirmar Abono Extra</Text>
            </View>
            <Text style={styles.modalBody}>
              Se aplicará un pago extraordinario de{' '}
              <Text style={{ fontWeight: '700', color: COLORS.primaryLight }}>${extraAmount}</Text> a la deuda{' '}
              <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>
                {result?.prioritizedDebts[0]?.name}
              </Text>{' '}
              mediante Apple Pay / Google Pay.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setShowAbonoModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={handleApplyExtraPayment}
              >
                <Text style={styles.modalConfirmText}>Confirmar Pago</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
  strategyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  strategyPill: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  strategyPillActive: {
    backgroundColor: COLORS.primaryGhost,
    borderColor: COLORS.primary,
  },
  strategyText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  strategyTextActive: {
    color: COLORS.primaryLight,
  },
  simulatorCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  simulatorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  extraAmountHighlight: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryLight,
  },
  chipsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  amountChip: {
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 8,
  },
  amountChipActive: {
    backgroundColor: COLORS.primary,
  },
  amountChipText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  amountChipTextActive: {
    color: '#064E3B',
    fontWeight: '700',
  },
  impactBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryGhost,
    borderRadius: 10,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  impactText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  impactBold: {
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  milestoneCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  milestoneTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  milestoneSub: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  milestoneDate: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  celebrateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.amberGhost,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  celebrateText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.amber,
  },
  statsSplit: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  statBox: {
    flex: 1,
  },
  statBoxLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  statBoxVal: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statBoxSub: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  sectionHeader: {
    marginBottom: 10,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  partnerSplitCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  partnerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  partnerCol: {
    alignItems: 'center',
  },
  partnerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  partnerAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  partnerName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  partnerAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  partnerPct: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  splitBar: {
    height: 6,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  splitBarFill1: {
    backgroundColor: COLORS.primary,
  },
  splitBarFill2: {
    backgroundColor: COLORS.partnerPurple,
  },
  splitFooterText: {
    fontSize: 10,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  debtsList: {
    gap: 10,
    marginBottom: 20,
  },
  debtItemCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  debtItemPriority1: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  debtItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  badgeRow: {
    marginBottom: 4,
  },
  priorityPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  priorityPill1: {
    backgroundColor: COLORS.primaryGhost,
  },
  priorityPillOther: {
    backgroundColor: COLORS.surfaceContainerHighest,
  },
  priorityPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  priorityPillText1: {
    color: COLORS.primaryLight,
  },
  debtName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  debtItemBalance: {
    alignItems: 'flex-end',
  },
  debtItemBalanceVal: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  debtItemApr: {
    fontSize: 11,
    color: COLORS.rose,
    fontWeight: '600',
  },
  debtItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  debtFooterText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  debtPayoffText: {
    fontSize: 11,
    color: COLORS.primaryLight,
    fontWeight: '500',
  },
  ctaButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  ctaButtonText: {
    color: '#064E3B',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 18,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalBody: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancel: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerHighest,
    alignItems: 'center',
  },
  modalCancelText: {
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  modalConfirm: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#064E3B',
    fontWeight: '700',
  },
});
