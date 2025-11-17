# Offline Mesh Network Reporting App

A React Native Expo application that enables users to create reports (text + image + geotag) and propagate them through an offline mesh network using Bluetooth Low Energy (BLE) with epidemic/gossip-style propagation.

## Features

- **Offline-First Design**: Fully functional without internet or cellular connection
- **Report Creation**: Create reports with text, images, and geolocation
- **Camera Integration**: Take photos or pick from gallery
- **Geolocation**: Automatic location tagging for reports
- **BLE Mesh Network**: Device-to-device communication using Bluetooth LE
- **Gossip Protocol**: Epidemic-style report propagation through the mesh
- **Local Storage**: All data persisted locally using AsyncStorage
- **Peer Discovery**: Automatic discovery of nearby devices
- **Report Tracking**: Track report propagation with hop counts and device lists

## Architecture

### Components

1. **Reports Tab** (`app/(tabs)/index.tsx`)
   - View all local and received reports
   - Sort by creation time
   - Visual indicators for local vs. received reports
   - Delete reports
   - Refresh to see newly received reports

2. **Create Tab** (`app/(tabs)/create.tsx`)
   - Text input for report description
   - Camera capture or image picker
   - Geolocation capture
   - Submit to create new reports

3. **Mesh Tab** (`app/(tabs)/mesh.tsx`)
   - Enable/disable mesh networking
   - View connected peers
   - Network statistics
   - Device information

### Services

1. **Storage Service** (`services/storage.ts`)
   - Local data persistence using AsyncStorage
   - Report management (save, retrieve, update)
   - Device ID generation and management
   - Seen report tracking

2. **Mesh Network Service** (`services/mesh.ts`)
   - BLE device discovery and connection
   - Gossip protocol implementation
   - Report exchange between devices
   - Peer management
   - Message chunking for large payloads

### Data Structures

- **Report**: Contains text, image URI, geolocation, metadata, and propagation info
- **MeshMessage**: Protocol messages for report exchange and synchronization
- **PeerDevice**: Information about discovered nearby devices

## Mesh Network Protocol

The app uses a gossip/epidemic protocol for report propagation:

1. **Discovery**: Devices continuously scan for nearby peers
2. **Connection**: When a peer is discovered, establish BLE connection
3. **Sync**: Exchange list of known report IDs
4. **Transfer**: Send reports the peer hasn't seen
5. **Propagate**: Received reports are marked with hop count and forwarded to other peers

### Protocol Features

- Duplicate prevention using report IDs
- Hop count tracking
- Device path tracking (seenBy list)
- Efficient sync using known report ID comparison
- Message chunking for large reports

## Testing on Real Devices

### Prerequisites

1. Install Expo CLI: `npm install -g expo-cli`
2. Install EAS CLI: `npm install -g eas-cli`
3. Create an Expo account at expo.dev

### Building for iOS (Physical Device)

1. Create a development build:
```bash
eas build --profile development --platform ios
```

2. Install on your device using the QR code or TestFlight

3. Start the dev server:
```bash
npm run dev
```

4. Open the app on your device and connect to the dev server

### Building for Android (Physical Device)

1. Create a development build:
```bash
eas build --profile development --platform android
```

2. Install the APK on your Android device

3. Start the dev server:
```bash
npm run dev
```

4. Open the app and connect to the dev server

### Testing Mesh Network

To test the mesh network functionality:

1. Build and install the app on **at least 2 physical devices**
2. On both devices:
   - Grant Bluetooth, Camera, and Location permissions
   - Navigate to the Mesh tab
   - Enable mesh networking
3. Create reports on one device (Create tab)
4. Watch as reports propagate to the other device
5. View propagated reports on the Reports tab

**Important Notes:**
- Mesh networking ONLY works on physical devices (iOS/Android)
- Web platform does not support BLE
- Devices must be within Bluetooth range (typically 10-30 meters)
- Both devices must have mesh networking enabled
- Keep the app in foreground for best results

## Permissions

### iOS
- Camera access
- Location access (when in use)
- Bluetooth access (always)

### Android
- Camera
- Fine/Coarse location
- Bluetooth (connect, scan, advertise)
- Background location (for continuous mesh operation)

## Development

### Run in development mode
```bash
npm run dev
```

### Type checking
```bash
npm run typecheck
```

### Build for web
```bash
npm run build:web
```

## Technology Stack

- **React Native**: Cross-platform mobile framework
- **Expo SDK 54**: Development tooling and native modules
- **React Native BLE PLX**: Bluetooth Low Energy communication
- **AsyncStorage**: Local data persistence
- **Expo Camera**: Camera access
- **Expo Location**: Geolocation services
- **Expo Image Picker**: Gallery access
- **TypeScript**: Type-safe development

## Limitations

- Web platform does not support BLE (native features only)
- Bluetooth range is typically 10-30 meters
- Report propagation depends on device density
- Background operation may be limited by OS power management
- Image size affects transmission time
- Maximum message size is 512 bytes per chunk

## Future Enhancements

- WiFi Direct support for longer range
- Report encryption for privacy
- Report signatures for authenticity
- Background service for continuous mesh operation
- Report expiration/TTL
- Priority-based propagation
- Network topology visualization
- Report filtering and search
- Offline maps integration
