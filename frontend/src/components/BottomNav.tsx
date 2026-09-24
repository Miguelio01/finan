import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export type NavTab = 'dashboard' | 'debts' | 'subscriptions' | 'wallets';

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    {
      id: 'dashboard' as NavTab,
      label: 'Inicio',
      iconName: 'home' as const,
      outlineIcon: 'home-outline' as const,
    },
    {
      id: 'debts' as NavTab,
      label: 'Deudas',
      iconName: 'trending-down' as const,
      outlineIcon: 'trending-down-outline' as const,
    },
    {
      id: 'subscriptions' as NavTab,
      label: 'Suscripciones',
      iconName: 'calendar' as const,
      outlineIcon: 'calendar-outline' as const,
    },
    {
      id: 'wallets' as NavTab,
      label: 'Sync Pagos',
      iconName: 'card' as const,
      outlineIcon: 'card-outline' as const,
    },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            style={styles.tabButton}
            onPress={() => onTabChange(tab.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, isActive && styles.iconContainerActive]}>
              <Ionicons
                name={isActive ? tab.iconName : tab.outlineIcon}
                size={22}
                color={isActive ? COLORS.primary : COLORS.textMuted}
              />
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainerLow,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 10,
    paddingBottom: 16,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    width: 40,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  iconContainerActive: {
    backgroundColor: COLORS.primaryGhost,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  labelActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
});
