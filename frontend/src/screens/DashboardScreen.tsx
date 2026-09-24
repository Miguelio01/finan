import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { DashboardSummary } from '../types';

interface DashboardScreenProps {
  data: DashboardSummary;
  viewMode: 'joint' | 'individual';
  onNavigateToDebts: () => void;
  onNavigateToWallets: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  data,
  viewMode,
  onNavigateToDebts,
  onNavigateToWallets,
}) => {
  // If individual mode, show Beltrán's proportional share (~57%)
  const multiplier = viewMode === 'individual' ? 0.57 : 1.0;
  const incomeDisplay = viewMode === 'individual' ? 2500 : data.totalMonthlyIncome;
  const debtDisplay = Math.round(data.totalDebtBalance * multiplier);
  const debtPaidDisplay = Math.round(data.debtPaidSoFar * multiplier);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Hero Metric Cards */}
      <View style={styles.metricsGrid}>
        {/* Income Card */}
        <View style={styles.metricCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>
              {viewMode === 'joint' ? 'Ingreso del Hogar' : 'Mi Ingreso Neto'}
            </Text>
            <View style={styles.growthBadge}>
              <Ionicons name="trending-up" size={12} color={COLORS.primaryLight} />
              <Text style={styles.growthText}>+8.4%</Text>
            </View>
          </View>
          <Text style={styles.cardValue}>${incomeDisplay.toLocaleString()}</Text>
          <Text style={styles.cardSub}>
            {viewMode === 'joint' ? 'Beltrán ($2,500) + Sofía ($2,000)' : 'Santander Nómina'}
          </Text>
        </View>

        {/* Subscriptions Card */}
        <View style={styles.metricCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>Suscripciones Activas</Text>
            <Ionicons name="repeat" size={16} color={COLORS.secondaryLight} />
          </View>
          <Text style={styles.cardValue}>
            ${Math.round(data.totalSubscriptions * (viewMode === 'individual' ? 0.5 : 1)).toLocaleString()}
            <Text style={styles.cardValueSub}>/mes</Text>
          </Text>
          <View style={styles.brandIconsRow}>
            <View style={[styles.brandPill, { backgroundColor: '#E50914' }]}>
              <Text style={styles.brandPillText}>Netflix</Text>
            </View>
            <View style={[styles.brandPill, { backgroundColor: '#1DB954' }]}>
              <Text style={styles.brandPillText}>Spotify</Text>
            </View>
            <View style={[styles.brandPill, { backgroundColor: '#334155' }]}>
              <Text style={styles.brandPillText}>+3 más</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Debt Payoff Progress Card */}
      <TouchableOpacity
        style={styles.debtProgressCard}
        onPress={onNavigateToDebts}
        activeOpacity={0.85}
      >
        <View style={styles.debtCardHeader}>
          <View>
            <Text style={styles.cardLabel}>
              {viewMode === 'joint' ? 'Saldo Total de Deudas' : 'Mi Parte de Deuda'}
            </Text>
            <Text style={styles.debtHeroValue}>${debtDisplay.toLocaleString()}</Text>
          </View>
          <View style={styles.strategyPill}>
            <Text style={styles.strategyPillText}>Plan Bola de Nieve</Text>
          </View>
        </View>

        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${data.debtPaidPercentage}%` }]} />
        </View>

        <View style={styles.progressFooter}>
          <Text style={styles.progressFooterText}>
            ${debtPaidDisplay.toLocaleString()} amortizados ({data.debtPaidPercentage}%)
          </Text>
          <View style={styles.etaBadge}>
            <Ionicons name="sparkles" size={12} color={COLORS.amber} style={{ marginRight: 4 }} />
            <Text style={styles.etaText}>Meta: Octubre 2027</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Live Payment Wallets Connection Banner */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View style={styles.liveIndicator} />
          <Text style={styles.sectionTitle}>Sincronización en Tiempo Real</Text>
        </View>
        <TouchableOpacity onPress={onNavigateToWallets}>
          <Text style={styles.sectionActionText}>Ver billeteras →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.walletsRow}>
        {/* Apple Pay Device */}
        <View style={styles.walletCard}>
          <View style={styles.walletTop}>
            <Ionicons name="logo-apple" size={20} color={COLORS.textPrimary} />
            <View style={styles.activePill}>
              <Text style={styles.activePillText}>Sincronizado</Text>
            </View>
          </View>
          <Text style={styles.walletName}>Apple Pay (Beltrán)</Text>
          <Text style={styles.walletCardDetail}>Santander Débito *4920</Text>
          <Text style={styles.walletTime}>Escuchando vía Atajos iOS</Text>
        </View>

        {/* Google Pay Device */}
        <View style={styles.walletCard}>
          <View style={styles.walletTop}>
            <Ionicons name="logo-google" size={20} color={COLORS.secondaryLight} />
            <View style={styles.activePill}>
              <Text style={styles.activePillText}>Sincronizado</Text>
            </View>
          </View>
          <Text style={styles.walletName}>Google Pay (Sofía)</Text>
          <Text style={styles.walletCardDetail}>BBVA Crédito *8114</Text>
          <Text style={styles.walletTime}>Auto-sync de notificaciones</Text>
        </View>
      </View>

      {/* Recent Shared Transactions */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Movimientos Compartidos Recientes</Text>
      </View>

      <View style={styles.transactionsList}>
        {data.recentTransactions.map((tx) => (
          <View key={tx.id} style={styles.transactionCard}>
            <View style={styles.txLeft}>
              <View
                style={[
                  styles.txAvatar,
                  {
                    backgroundColor:
                      tx.walletSource === 'apple_pay' ? COLORS.primaryGhost : COLORS.partnerPurpleGhost,
                  },
                ]}
              >
                <Ionicons
                  name={tx.walletSource === 'apple_pay' ? 'logo-apple' : 'logo-google'}
                  size={18}
                  color={tx.walletSource === 'apple_pay' ? COLORS.primaryLight : COLORS.partnerPurple}
                />
              </View>
              <View>
                <Text style={styles.txMerchant}>{tx.merchant}</Text>
                <View style={styles.txMetaRow}>
                  <Text style={styles.txPayerBadge}>
                    {tx.userName} · {tx.walletSource === 'apple_pay' ? 'Apple Pay' : 'Google Pay'}
                  </Text>
                  <Text style={styles.txSplitBadge}>
                    {tx.status === 'applied_to_debt' ? 'Abono a Deuda' : '50/50 Compartido'}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.txRight}>
              <Text style={styles.txAmount}>${tx.amount.toFixed(2)}</Text>
              <Text style={styles.txTime}>
                {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>
        ))}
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
  metricsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryGhost,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 2,
  },
  growthText: {
    fontSize: 10,
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  cardValueSub: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.textMuted,
  },
  cardSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  brandIconsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  brandPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  brandPillText: {
    fontSize: 9,
    color: '#FFF',
    fontWeight: '600',
  },
  debtProgressCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.primaryGhost,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  debtCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  debtHeroValue: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  strategyPill: {
    backgroundColor: COLORS.secondaryGhost,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  strategyPillText: {
    fontSize: 11,
    color: COLORS.secondaryLight,
    fontWeight: '600',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: COLORS.surfaceContainerHighest,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressFooterText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  etaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.amberGhost,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  etaText: {
    fontSize: 11,
    color: COLORS.amber,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionActionText: {
    fontSize: 12,
    color: COLORS.primaryLight,
    fontWeight: '600',
  },
  walletsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  walletCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  walletTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  activePill: {
    backgroundColor: COLORS.primaryGhost,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  activePillText: {
    fontSize: 9,
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  walletName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  walletCardDetail: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  walletTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  transactionsList: {
    gap: 10,
  },
  transactionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainer,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  txAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txMerchant: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  txMetaRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  txPayerBadge: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  txSplitBadge: {
    fontSize: 10,
    backgroundColor: COLORS.surfaceContainerHighest,
    color: COLORS.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  txRight: {
    alignItems: 'flex-end',
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  txTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
