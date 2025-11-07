# Driver App

A React Native mobile application for delivery drivers, built with Expo.

## Features

- **Real-time order management**: Accept, reject, and update order status in real-time
- **Live location tracking**: Track driver location and share with customers
- **Map integration**: Navigate to pickup and delivery locations
- **WebSocket communication**: Real-time updates from the server
- **Emergency handling**: Report emergencies and get assistance
- **Offline support**: Basic functionality when offline
- **Push notifications**: Stay updated on new orders and important events

## Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

## Installation

1. Clone the repository
2. Navigate to the project directory
```bash
cd mobile/driver-app
```
3. Install dependencies
```bash
npm install
```
4. Start the development server
```bash
npm start
```

## Configuration

Update the API and WebSocket URLs in `src/config/constants.ts` to point to your server:

```typescript
export const API_BASE_URL = 'http://your-server-url:8000';
export const WS_BASE_URL = 'ws://your-server-url:8000';
```

## Project Structure

```
driver-app/
├── App.tsx                  # Main application component
├── src/
│   ├── assets/              # Images, fonts, and other static assets
│   ├── components/          # Reusable components
│   ├── config/              # Configuration files
│   ├── contexts/            # React context providers
│   ├── hooks/               # Custom React hooks
│   ├── navigation/          # Navigation configuration
│   ├── screens/             # Screen components
│   ├── services/            # API and other services
│   ├── types/               # TypeScript type definitions
│   └── utils/               # Utility functions
```

## Building for Production

### Android

```bash
npm run build:android
```

### iOS

```bash
npm run build:ios
```

## API Integration

This app integrates with the FastAPI backend located in the main project directory. The API endpoints used include:

- WebSocket connection: `/ws/driver_connection/{driver_id}`
- Authentication: `/auth/login`
- Order management: `/order/accept`, `/order/reject`, `/order/update`
- Driver status: `/driver/{driver_id}/status`
- Location updates: `/driver/{driver_id}/location`
- Emergency reporting: `/driver/emergency`

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
