import { Platform } from 'react-native';
import { BleManager, Device, Characteristic } from 'react-native-ble-plx';
import { Report, MeshMessage, PeerDevice } from '@/types/report';
import { StorageService } from './storage';

const SERVICE_UUID = '0000181C-0000-1000-8000-00805F9B34FB';
const CHARACTERISTIC_UUID = '00002A3D-0000-1000-8000-00805F9B34FB';
const MAX_MESSAGE_SIZE = 512;
const SYNC_INTERVAL = 10000;
const PEER_TIMEOUT = 30000;

export class MeshNetworkService {
  private bleManager: BleManager;
  private deviceId: string = '';
  private isScanning: boolean = false;
  private isAdvertising: boolean = false;
  private peers: Map<string, PeerDevice> = new Map();
  private onReportsUpdate?: (reports: Report[]) => void;
  private onPeersUpdate?: (peers: PeerDevice[]) => void;
  private syncInterval?: NodeJS.Timeout;

  constructor() {
    this.bleManager = new BleManager();
  }

  async initialize(deviceId: string): Promise<void> {
    this.deviceId = deviceId;

    if (Platform.OS === 'web') {
      console.log('BLE not supported on web');
      return;
    }

    this.syncInterval = setInterval(() => {
      this.cleanupOldPeers();
    }, 5000);
  }

  setOnReportsUpdate(callback: (reports: Report[]) => void): void {
    this.onReportsUpdate = callback;
  }

  setOnPeersUpdate(callback: (peers: PeerDevice[]) => void): void {
    this.onPeersUpdate = callback;
  }

  async startDiscovery(): Promise<void> {
    if (Platform.OS === 'web' || this.isScanning) return;

    try {
      this.isScanning = true;

      this.bleManager.startDeviceScan(
        null,
        { allowDuplicates: false },
        async (error, device) => {
          if (error) {
            console.error('Scan error:', error);
            return;
          }

          if (device && device.name?.startsWith('MESH_')) {
            await this.handleDeviceDiscovered(device);
          }
        }
      );
    } catch (error) {
      console.error('Error starting discovery:', error);
      this.isScanning = false;
    }
  }

  async stopDiscovery(): Promise<void> {
    if (Platform.OS === 'web') return;

    try {
      this.bleManager.stopDeviceScan();
      this.isScanning = false;
    } catch (error) {
      console.error('Error stopping discovery:', error);
    }
  }

  private async handleDeviceDiscovered(device: Device): Promise<void> {
    try {
      const connectedDevice = await device.connect();
      await connectedDevice.discoverAllServicesAndCharacteristics();

      const peerId = device.id;
      this.updatePeer(peerId, device.name || 'Unknown', 0);

      await this.exchangeReports(connectedDevice);

      await connectedDevice.cancelConnection();
    } catch (error) {
      console.error('Error handling device:', error);
    }
  }

  private async exchangeReports(device: Device): Promise<void> {
    try {
      const localReports = await StorageService.getReports();
      const seenIds = await StorageService.getSeenReportIds();

      const message: MeshMessage = {
        type: 'SYNC',
        knownReportIds: Array.from(seenIds),
        deviceId: this.deviceId,
        timestamp: Date.now(),
      };

      const messageStr = JSON.stringify(message);
      const chunks = this.chunkMessage(messageStr);

      for (const chunk of chunks) {
        await device.writeCharacteristicWithResponseForService(
          SERVICE_UUID,
          CHARACTERISTIC_UUID,
          this.stringToBase64(chunk)
        );
      }

      const characteristics = await device.characteristicsForService(SERVICE_UUID);
      if (characteristics.length > 0) {
        const response = await characteristics[0].read();
        if (response.value) {
          const responseStr = this.base64ToString(response.value);
          const receivedMessage: MeshMessage = JSON.parse(responseStr);

          if (receivedMessage.reports && receivedMessage.reports.length > 0) {
            const newReports = receivedMessage.reports.filter(
              r => !seenIds.has(r.id)
            );

            if (newReports.length > 0) {
              const updatedReports = newReports.map(r => ({
                ...r,
                hopCount: r.hopCount + 1,
                seenBy: [...r.seenBy, this.deviceId],
              }));

              await StorageService.saveReports(updatedReports);

              for (const report of updatedReports) {
                await StorageService.markReportAsSeen(report.id);
              }

              const allReports = await StorageService.getReports();
              this.onReportsUpdate?.(allReports);
            }
          }
        }
      }

      const reportsToSend = localReports.filter(
        r => !receivedMessage.knownReportIds?.includes(r.id)
      );

      if (reportsToSend.length > 0) {
        const sendMessage: MeshMessage = {
          type: 'REPORT',
          reports: reportsToSend,
          deviceId: this.deviceId,
          timestamp: Date.now(),
        };

        const sendStr = JSON.stringify(sendMessage);
        const sendChunks = this.chunkMessage(sendStr);

        for (const chunk of sendChunks) {
          await device.writeCharacteristicWithResponseForService(
            SERVICE_UUID,
            CHARACTERISTIC_UUID,
            this.stringToBase64(chunk)
          );
        }
      }
    } catch (error) {
      console.error('Error exchanging reports:', error);
    }
  }

  private updatePeer(id: string, name: string, reportCount: number): void {
    this.peers.set(id, {
      id,
      name,
      lastSeen: Date.now(),
      reportCount,
    });

    this.onPeersUpdate?.(Array.from(this.peers.values()));
  }

  private cleanupOldPeers(): void {
    const now = Date.now();
    let changed = false;

    for (const [id, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > PEER_TIMEOUT) {
        this.peers.delete(id);
        changed = true;
      }
    }

    if (changed) {
      this.onPeersUpdate?.(Array.from(this.peers.values()));
    }
  }

  private chunkMessage(message: string): string[] {
    const chunks: string[] = [];
    for (let i = 0; i < message.length; i += MAX_MESSAGE_SIZE) {
      chunks.push(message.substring(i, i + MAX_MESSAGE_SIZE));
    }
    return chunks;
  }

  private stringToBase64(str: string): string {
    return btoa(unescape(encodeURIComponent(str)));
  }

  private base64ToString(base64: string): string {
    return decodeURIComponent(escape(atob(base64)));
  }

  getPeers(): PeerDevice[] {
    return Array.from(this.peers.values());
  }

  async shutdown(): Promise<void> {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    await this.stopDiscovery();
  }
}

export const meshService = new MeshNetworkService();
