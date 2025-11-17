export interface GeoTag {
  latitude: number;
  longitude: number;
  timestamp: number;
}

export interface Report {
  id: string;
  text: string;
  imageUri?: string;
  geoTag: GeoTag;
  createdAt: number;
  originDevice: string;
  hopCount: number;
  seenBy: string[];
}

export interface MeshMessage {
  type: 'REPORT' | 'ACK' | 'SYNC';
  reports?: Report[];
  knownReportIds?: string[];
  deviceId: string;
  timestamp: number;
}

export interface PeerDevice {
  id: string;
  name: string;
  lastSeen: number;
  reportCount: number;
}
