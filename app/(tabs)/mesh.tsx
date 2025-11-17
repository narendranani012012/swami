import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { Wifi, Radio, Users, RefreshCw, AlertCircle } from 'lucide-react-native';
import { PeerDevice } from '@/types/report';
import { meshService } from '@/services/mesh';
import { StorageService } from '@/services/storage';

export default function MeshNetworkScreen() {
  const [isActive, setIsActive] = useState(false);
  const [peers, setPeers] = useState<PeerDevice[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [reportCount, setReportCount] = useState(0);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    initializeScreen();

    return () => {
      if (isActive) {
        meshService.shutdown();
      }
    };
  }, []);

  const initializeScreen = async () => {
    const id = await StorageService.getDeviceId();
    setDeviceId(id);

    const reports = await StorageService.getReports();
    setReportCount(reports.length);

    meshService.setOnPeersUpdate((updatedPeers) => {
      setPeers(updatedPeers);
    });

    meshService.setOnReportsUpdate(async (reports) => {
      setReportCount(reports.length);
    });
  };

  const handleToggleMesh = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Not Supported', 'Mesh networking is not available on web platform');
      return;
    }

    if (!isActive) {
      try {
        await meshService.initialize(deviceId);
        await meshService.startDiscovery();
        setIsActive(true);
        setIsScanning(true);
        Alert.alert('Mesh Network Active', 'Now discovering nearby devices...');
      } catch (error) {
        console.error('Error starting mesh:', error);
        Alert.alert('Error', 'Failed to start mesh network. Please check Bluetooth permissions.');
      }
    } else {
      try {
        await meshService.shutdown();
        setIsActive(false);
        setIsScanning(false);
        setPeers([]);
        Alert.alert('Mesh Network Stopped', 'No longer discovering devices');
      } catch (error) {
        console.error('Error stopping mesh:', error);
      }
    }
  };

  const handleRefreshPeers = async () => {
    if (!isActive) {
      Alert.alert('Mesh Inactive', 'Please enable mesh networking first');
      return;
    }

    try {
      await meshService.stopDiscovery();
      await meshService.startDiscovery();
      Alert.alert('Refreshing', 'Scanning for nearby devices...');
    } catch (error) {
      console.error('Error refreshing:', error);
      Alert.alert('Error', 'Failed to refresh peer list');
    }
  };

  const formatLastSeen = (timestamp: number) => {
    const diffMs = Date.now() - timestamp;
    const diffSecs = Math.floor(diffMs / 1000);
    if (diffSecs < 60) return `${diffSecs}s ago`;
    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${Math.floor(diffMins / 60)}h ago`;
  };

  const renderPeerCard = ({ item }: { item: PeerDevice }) => (
    <View style={styles.peerCard}>
      <View style={styles.peerIcon}>
        <Users size={24} color="#007AFF" />
      </View>
      <View style={styles.peerInfo}>
        <Text style={styles.peerName}>{item.name}</Text>
        <Text style={styles.peerId}>{item.id.substring(0, 20)}...</Text>
        <Text style={styles.peerMeta}>Last seen: {formatLastSeen(item.lastSeen)}</Text>
      </View>
    </View>
  );

  const renderEmptyPeers = () => (
    <View style={styles.emptyState}>
      <Radio size={48} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Peers Discovered</Text>
      <Text style={styles.emptyStateText}>
        {isActive
          ? 'Waiting for nearby devices...\nMake sure other devices have mesh networking enabled.'
          : 'Enable mesh networking to discover nearby devices'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mesh Network</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={styles.statusIcon}>
              <Wifi size={32} color={isActive ? '#34c759' : '#999'} />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.statusTitle}>
                {isActive ? 'Network Active' : 'Network Inactive'}
              </Text>
              <Text style={styles.statusSubtitle}>
                {isActive
                  ? 'Broadcasting and discovering peers'
                  : 'Enable to start mesh networking'}
              </Text>
            </View>
            <Switch
              value={isActive}
              onValueChange={handleToggleMesh}
              trackColor={{ false: '#d1d1d6', true: '#34c759' }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {Platform.OS === 'web' && (
          <View style={styles.warningCard}>
            <AlertCircle size={24} color="#ff9500" />
            <View style={styles.warningContent}>
              <Text style={styles.warningTitle}>Web Platform Limitation</Text>
              <Text style={styles.warningText}>
                Mesh networking requires native Bluetooth and is only available on iOS/Android devices.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{deviceId.substring(0, 12)}...</Text>
            <Text style={styles.statLabel}>Device ID</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{reportCount}</Text>
            <Text style={styles.statLabel}>Reports</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{peers.length}</Text>
            <Text style={styles.statLabel}>Peers</Text>
          </View>
        </View>

        <View style={styles.peersSection}>
          <View style={styles.peersSectionHeader}>
            <Text style={styles.peersSectionTitle}>Nearby Devices</Text>
            {isActive && (
              <TouchableOpacity onPress={handleRefreshPeers} style={styles.refreshButton}>
                <RefreshCw size={20} color="#007AFF" />
              </TouchableOpacity>
            )}
          </View>

          {peers.length > 0 ? (
            <FlatList
              data={peers}
              renderItem={renderPeerCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          ) : (
            renderEmptyPeers()
          )}
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>How It Works</Text>
          <Text style={styles.infoText}>
            • Reports are created locally and stored on your device{'\n'}
            • When mesh networking is enabled, your device broadcasts reports to nearby devices{'\n'}
            • Reports propagate through the network in epidemic/gossip style{'\n'}
            • Each device forwards reports it hasn't seen before{'\n'}
            • Works completely offline without internet or cellular connection
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#000',
  },
  content: {
    padding: 16,
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  statusIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  statusSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  warningCard: {
    flexDirection: 'row',
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#856404',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  peersSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  peersSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  peersSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  refreshButton: {
    padding: 8,
  },
  peerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  peerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  peerInfo: {
    flex: 1,
  },
  peerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  peerId: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  peerMeta: {
    fontSize: 12,
    color: '#666',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
});
