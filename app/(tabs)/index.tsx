import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { MapPin, Image as ImageIcon, Trash2 } from 'lucide-react-native';
import { Report } from '@/types/report';
import { StorageService } from '@/services/storage';
import { useFocusEffect } from '@react-navigation/native';

export default function ReportsListScreen() {
  const [reports, setReports] = useState<Report[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    initializeScreen();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [])
  );

  const initializeScreen = async () => {
    const id = await StorageService.getDeviceId();
    setDeviceId(id);
    await loadReports();
  };

  const loadReports = async () => {
    try {
      const loadedReports = await StorageService.getReports();
      const sortedReports = loadedReports.sort((a, b) => b.createdAt - a.createdAt);
      setReports(sortedReports);
    } catch (error) {
      console.error('Error loading reports:', error);
      Alert.alert('Error', 'Failed to load reports');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const handleDeleteReport = async (reportId: string) => {
    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this report?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const updatedReports = reports.filter(r => r.id !== reportId);
              await StorageService.saveReports(updatedReports);
              setReports(updatedReports);
            } catch (error) {
              console.error('Error deleting report:', error);
              Alert.alert('Error', 'Failed to delete report');
            }
          },
        },
      ]
    );
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const renderReportCard = ({ item }: { item: Report }) => {
    const isLocal = item.originDevice === deviceId;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.badge}>
            <Text style={[styles.badgeText, isLocal ? styles.localBadge : styles.receivedBadge]}>
              {isLocal ? 'Local' : `Received (${item.hopCount} hops)`}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => handleDeleteReport(item.id)}
            style={styles.deleteButton}
          >
            <Trash2 size={20} color="#ff3b30" />
          </TouchableOpacity>
        </View>

        {item.imageUri && (
          <View style={styles.imageContainer}>
            <Image source={{ uri: item.imageUri }} style={styles.reportImage} />
            <View style={styles.imageOverlay}>
              <ImageIcon size={16} color="#fff" />
            </View>
          </View>
        )}

        <Text style={styles.reportText}>{item.text}</Text>

        <View style={styles.cardFooter}>
          <View style={styles.locationContainer}>
            <MapPin size={16} color="#666" />
            <Text style={styles.locationText}>
              {item.geoTag.latitude.toFixed(4)}, {item.geoTag.longitude.toFixed(4)}
            </Text>
          </View>
          <Text style={styles.timestamp}>{formatDate(item.createdAt)}</Text>
        </View>

        <View style={styles.metadataContainer}>
          <Text style={styles.metadataText}>ID: {item.id.substring(0, 20)}...</Text>
          <Text style={styles.metadataText}>Seen by {item.seenBy.length} device(s)</Text>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>No Reports Yet</Text>
      <Text style={styles.emptyStateText}>
        Create your first report or wait for reports to arrive via mesh network
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Reports</Text>
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>{reports.length} total</Text>
        </View>
      </View>

      <FlatList
        data={reports}
        renderItem={renderReportCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
      />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#000',
  },
  statsContainer: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  listContent: {
    padding: 16,
  },
  card: {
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  localBadge: {
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
  },
  receivedBadge: {
    backgroundColor: '#e3f2fd',
    color: '#1565c0',
  },
  deleteButton: {
    padding: 4,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  reportImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#e0e0e0',
  },
  imageOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 6,
    borderRadius: 6,
  },
  reportText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#000',
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: {
    fontSize: 14,
    color: '#666',
  },
  timestamp: {
    fontSize: 14,
    color: '#999',
  },
  metadataContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  metadataText: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
});
