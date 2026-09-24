import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Header } from './src/components/Header';
import { BottomNav, NavTab } from './src/components/BottomNav';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { DebtSimulatorScreen } from './src/screens/DebtSimulatorScreen';
import { SubscriptionsScreen } from './src/screens/SubscriptionsScreen';
import { WalletSyncScreen } from './src/screens/WalletSyncScreen';
import { COLORS } from './src/theme/colors';
import { DashboardSummary } from './src/types';
import { api } from './src/services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [viewMode, setViewMode] = useState<'joint' | 'individual'>('joint');
  const [dashboardData, setDashboardData] = useState<DashboardSummary | null>(null);
  const [subscriptionsList, setSubscriptionsList] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = async () => {
    try {
      const [dash, subsRes] = await Promise.all([
        api.getDashboard(),
        api.getSubscriptions(),
      ]);
      setDashboardData(dash);
      setSubscriptionsList(subsRes.subscriptions || []);
    } catch (err) {
      console.error('Error fetching dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Setup live WebSocket channel to Go Fiber server
    const cleanupWs = api.connectWebSocket((msg) => {
      console.log('Real-time event received from Go Backend:', msg);
      if (
        msg.type === 'new_wallet_transaction' ||
        msg.type === 'debt_updated' ||
        msg.type === 'wallet_event_updated'
      ) {
        // Refresh dashboard automatically
        loadData();
      }
    });

    return () => {
      cleanupWs();
    };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <View style={styles.appContainer}>
        <Header
          viewMode={viewMode}
          onToggleViewMode={setViewMode}
        />

        <View style={styles.screenContainer}>
          {loading || !dashboardData ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardScreen
                  data={dashboardData}
                  viewMode={viewMode}
                  onNavigateToDebts={() => setActiveTab('debts')}
                  onNavigateToWallets={() => setActiveTab('wallets')}
                />
              )}

              {activeTab === 'debts' && (
                <DebtSimulatorScreen
                  onAbonoExtraSuccess={loadData}
                />
              )}

              {activeTab === 'subscriptions' && (
                <SubscriptionsScreen
                  subscriptions={subscriptionsList}
                  settlement={dashboardData.settlement}
                />
              )}

              {activeTab === 'wallets' && (
                <WalletSyncScreen
                  events={dashboardData.recentTransactions}
                  onRefresh={loadData}
                />
              )}
            </>
          )}
        </View>

        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  appContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    maxWidth: 768,
    width: '100%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  screenContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});
