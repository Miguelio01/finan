import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

interface HeaderProps {
  title?: string;
  viewMode: 'joint' | 'individual';
  onToggleViewMode: (mode: 'joint' | 'individual') => void;
  activeMember?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'Hogar Beltrán & Sofía',
  viewMode,
  onToggleViewMode,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.householdInfo}>
          <View style={styles.avatarGroup}>
            <View style={[styles.avatar, { backgroundColor: COLORS.primary }]}>
              <Text style={styles.avatarText}>B</Text>
            </View>
            <View style={[styles.avatar, styles.avatarOverlap, { backgroundColor: COLORS.partnerPurple }]}>
              <Text style={styles.avatarText}>S</Text>
            </View>
          </View>
          <View>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.statusPill}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>En sincronía en vivo</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.bellButton}>
          <Ionicons name="notifications-outline" size={20} color={COLORS.textPrimary} />
          <View style={styles.unreadBadge} />
        </TouchableOpacity>
      </View>

      {/* Segmented View Mode Toggle */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === 'joint' && styles.toggleButtonActive,
          ]}
          onPress={() => onToggleViewMode('joint')}
        >
          <Ionicons
            name="people"
            size={16}
            color={viewMode === 'joint' ? COLORS.primaryLight : COLORS.textMuted}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.toggleText,
              viewMode === 'joint' && styles.toggleTextActive,
            ]}
          >
            Vista Conjunta (Hogar)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === 'individual' && styles.toggleButtonActive,
          ]}
          onPress={() => onToggleViewMode('individual')}
        >
          <Ionicons
            name="person"
            size={16}
            color={viewMode === 'individual' ? COLORS.primaryLight : COLORS.textMuted}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.toggleText,
              viewMode === 'individual' && styles.toggleTextActive,
            ]}
          >
            Individual (Mi parte)
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  householdInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarGroup: {
    flexDirection: 'row',
    marginRight: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  avatarOverlap: {
    marginLeft: -12,
  },
  avatarText: {
    color: '#064E3B',
    fontWeight: '700',
    fontSize: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    color: COLORS.primaryLight,
    fontWeight: '500',
  },
  bellButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceContainerHigh,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.rose,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainerHighest,
    borderRadius: 12,
    padding: 3,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  toggleButtonActive: {
    backgroundColor: COLORS.surfaceContainerLow,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  toggleTextActive: {
    color: COLORS.primaryLight,
  },
});
