import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getDashboardStats, getMonthlyTransactionStats, getTanksBelowAverage, getLatestTransactionUser } from '../database';
import { Activity, Droplet, TrendingDown, Database, AlertTriangle, User, LogOut } from 'lucide-react-native';
import { useAuth } from '../AuthContext';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [monthlyStats, setMonthlyStats] = useState([]);
  const [lowTanks, setLowTanks] = useState([]);
  const [latestUser, setLatestUser] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [s, m, l, u] = await Promise.all([
        getDashboardStats(),
        getMonthlyTransactionStats(),
        getTanksBelowAverage(),
        getLatestTransactionUser()
      ]);
      setStats(s);
      setMonthlyStats(m);
      setLowTanks(l);
      setLatestUser(u);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  if (loading && !stats) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor="#fff" />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Overview</Text>
          <Text style={styles.welcomeText}>Welcome, {user?.username}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <LogOut color="#ef4444" size={20} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Aggregations */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Total Volume</Text>
            <Droplet color="#3b82f6" size={20} />
          </View>
          <Text style={styles.statValue}>{stats?.totalVolume.toLocaleString()}</Text>
          <Text style={styles.statSub}>of {stats?.totalCapacity.toLocaleString()} cap</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Avg Txn</Text>
            <Activity color="#10b981" size={20} />
          </View>
          <Text style={styles.statValue}>{stats?.avgTransactionAmount?.toFixed(1) || 0}</Text>
          <Text style={styles.statSub}>{stats?.totalTransactions} txns</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Top Resource</Text>
            <TrendingDown color="#f59e0b" size={20} />
          </View>
          <Text style={styles.statValue}>{stats?.topResource}</Text>
          <Text style={styles.statSub}>Most active</Text>
        </View>
      </ScrollView>

      {/* Latest Transaction User */}
      {latestUser && (
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <User color="#a855f7" size={20} />
            <Text style={styles.infoTitle}>Most Recent Activity By</Text>
          </View>
          <Text style={styles.infoText}>{latestUser.username} ({latestUser.role})</Text>
        </View>
      )}

      {/* Tanks Below Average */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Attention Required</Text>
        {lowTanks.map((tank, i) => (
          <TouchableOpacity 
            key={i} 
            style={styles.listItem}
            onPress={() => navigation.navigate('AddTransaction', {
              tankId: tank.id,
              resourceName: tank.resource_name,
              currentVolume: tank.current_volume,
              capacity: tank.capacity
            })}
          >
            <View style={styles.listIconBg}>
              <AlertTriangle color="#ef4444" size={20} />
            </View>
            <View style={styles.listContent}>
              <Text style={styles.listTitle}>{tank.resource_name}</Text>
              <Text style={styles.listSub}>Volume: {tank.current_volume}</Text>
            </View>
            <View style={styles.listAction}>
              <Text style={styles.listWarning}>Critical</Text>
              <Text style={styles.tapToFix}>Tap to Fix</Text>
            </View>
          </TouchableOpacity>
        ))}
        {lowTanks.length === 0 && (
          <Text style={styles.emptyText}>All tanks are operating above average volume.</Text>
        )}
      </View>

      {/* Monthly Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Monthly Changes</Text>
        {monthlyStats.map((stat, i) => (
          <View key={i} style={styles.listItem}>
            <View style={[styles.listIconBg, { backgroundColor: '#1e3a8a' }]}>
              <Database color="#60a5fa" size={20} />
            </View>
            <View style={styles.listContent}>
              <Text style={styles.listTitle}>{stat.month}</Text>
              <Text style={styles.listSub}>+ {stat.total_added} | - {stat.total_removed}</Text>
            </View>
            <Text style={[styles.listBadge, { color: stat.net_change >= 0 ? '#10b981' : '#ef4444' }]}>
              {stat.net_change > 0 ? '+' : ''}{stat.net_change}
            </Text>
          </View>
        ))}
      </View>
      
      <View style={{height: 40}} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 16,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  welcomeText: {
    color: '#a0a0a0',
    fontSize: 14,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutText: {
    color: '#ef4444',
    fontWeight: '600',
    fontSize: 14,
  },
  statsGrid: {
    marginBottom: 24,
  },
  statCard: {
    width: 150,
    backgroundColor: '#1e1e1e',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginRight: 12,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    color: '#a0a0a0',
    fontSize: 14,
    fontWeight: '500',
  },
  statValue: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statSub: {
    color: '#52525b',
    fontSize: 12,
  },
  infoCard: {
    backgroundColor: '#1e1e1e',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#a855f7',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoTitle: {
    color: '#a0a0a0',
    fontSize: 14,
    fontWeight: '500',
  },
  infoText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  listIconBg: {
    backgroundColor: '#451a03',
    padding: 10,
    borderRadius: 8,
    marginRight: 16,
  },
  listContent: {
    flex: 1,
  },
  listTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  listSub: {
    color: '#a0a0a0',
    fontSize: 14,
  },
  listAction: {
    alignItems: 'flex-end',
  },
  listWarning: {
    color: '#ef4444',
    fontWeight: '600',
  },
  tapToFix: {
    color: '#3b82f6',
    fontSize: 10,
    marginTop: 2,
  },
  listBadge: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#a0a0a0',
    fontStyle: 'italic',
  }
});
