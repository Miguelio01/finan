import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { Subscription, SettlementSummary } from '../types';

interface SubscriptionsScreenProps {
  subscriptions: Subscription[];
  settlement: SettlementSummary;
}

export const SubscriptionsScreen: React.FC<SubscriptionsScreenProps> = ({
  subscriptions,
  settlement,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [settled, setSettled] = useState<boolean>(false);

  const categories = [
    { id: 'all', label: 'Todos' },
    { id: 'streaming', label: 'Streaming' },
    { id: 'home_utilities', label: 'Servicios Hogar' },
    { id: 'wellness', label: 'Bienestar' },
  ];

  const filtered = activeCategory === 'all'
    ? subscriptions
    : subscriptions.filter((s) => s.category === activeCategory);

  const totalMonthly = subscriptions.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Monthly Total Header */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Suscripciones y Recurrentes</Text>
        <Text style={styles.summaryValue}>${totalMonthly.toFixed(2)} /mes</Text>
        <View style={styles.splitRow}>
          <Text style={styles.splitText}>
            Beltrán paga: <Text style={{ color: COLORS.primaryLight, fontWeight: '700' }}>$196.99</Text>
          </Text>
          <Text style={styles.splitDivider}>|</Text>
          <Text style={styles.splitText}>
            Sofía paga: <Text style={{ color: COLORS.partnerPurple, fontWeight: '700' }}>$82.89</Text>
          </Text>
        </View>
      </View>

      {/* Settle Up Widget */}
      <View style={styles.settleWidget}>
        <View style={styles.settleIcon}>
          <Ionicons name="swap-horizontal" size={20} color={COLORS.amber} />
        </View>
        <View style={styles.settleTextCol}>
          <Text style={styles.settleTitle}>Balance de Liquidación Mensual</Text>
          <Text style={styles.settleDescription}>
            {settled
              ? '¡Cuentas saldadas y al día para este mes!'
              : settlement.settlementText || 'Sofía le debe a Beltrán $57.05 para quedar 50/50 este mes.'}
          </Text>
        </View>
        {!settled && (
          <TouchableOpacity
            style={styles.settleButton}
            onPress={() => setSettled(true)}
          >
            <Text style={styles.settleButtonText}>Liquidar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Category Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.categoryPill, activeCategory === cat.id && styles.categoryPillActive]}
            onPress={() => setActiveCategory(cat.id)}
          >
            <Text style={[styles.categoryText, activeCategory === cat.id && styles.categoryTextActive]}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Subscriptions List */}
      <View style={styles.list}>
        {filtered.map((sub) => {
          const isApple = sub.paymentMethod === 'apple_pay';
          return (
            <View key={sub.id} style={styles.subCard}>
              <View style={styles.subLeft}>
                <View style={[styles.iconBox, { backgroundColor: isApple ? COLORS.primaryGhost : COLORS.partnerPurpleGhost }]}>
                  <Ionicons
                    name={isApple ? 'logo-apple' : 'logo-google'}
                    size={20}
                    color={isApple ? COLORS.primaryLight : COLORS.partnerPurple}
                  />
                </View>
                <View>
                  <Text style={styles.subName}>{sub.name}</Text>
                  <View style={styles.subDetailsRow}>
                    <Text style={styles.subPayer}>
                      Pagado por {sub.payerUserId === 'usr-beltran' ? 'Beltrán' : 'Sofía'}
                    </Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.subBillingDay}>Día {sub.billingDay} de cada mes</Text>
                  </View>
                </View>
              </View>

              <View style={styles.subRight}>
                <Text style={styles.subAmount}>${sub.amount.toFixed(2)}</Text>
                <View style={styles.splitBadge}>
                  <Text style={styles.splitBadgeText}>
                    {sub.splitType === 'proportional' ? '60/40 Prop.' : '50/50'}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => alert('Función de agregar nueva suscripción disponible')}
      >
        <Ionicons name="add" size={18} color={COLORS.primaryLight} style={{ marginRight: 6 }} />
        <Text style={styles.addButtonText}>Agregar Nueva Suscripción</Text>
      </TouchableOpacity>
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
  summaryCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  splitText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  splitDivider: {
    color: COLORS.border,
  },
  settleWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.amber,
  },
  settleIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.amberGhost,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  settleTextCol: {
    flex: 1,
  },
  settleTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  settleDescription: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  settleButton: {
    backgroundColor: COLORS.amber,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 6,
  },
  settleButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#064E3B',
  },
  categoryScroll: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  categoryPill: {
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginRight: 8,
  },
  categoryPillActive: {
    backgroundColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  categoryTextActive: {
    color: '#064E3B',
    fontWeight: '700',
  },
  list: {
    gap: 10,
    marginBottom: 16,
  },
  subCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  subDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subPayer: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  dot: {
    color: COLORS.textMuted,
    fontSize: 8,
  },
  subBillingDay: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  subRight: {
    alignItems: 'flex-end',
  },
  subAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  splitBadge: {
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  splitBadgeText: {
    fontSize: 10,
    color: COLORS.primaryLight,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryGhost,
    backgroundColor: COLORS.surfaceContainer,
  },
  addButtonText: {
    fontSize: 13,
    color: COLORS.primaryLight,
    fontWeight: '600',
  },
});
