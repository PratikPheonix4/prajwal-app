# SETU - Fintech App for Tourists in India

## Overview
SETU enables foreign tourists in India to pay any UPI merchant using their international debit/credit cards. The merchant receives INR via UPI - no installation required.

## Tech Stack
- **Frontend**: React Native with Expo
- **Backend**: Node.js + Express (pending)
- **Database**: Firebase Firestore (pending)
- **Payments**: Razorpay (pending)
- **Currency Conversion**: Open Exchange Rates API (pending)
- **Hosting**: Railway.app (pending)

## Design System
- **Background**: Deep Navy (#0A0F2C)
- **Primary Accent**: Gold (#FFB800)
- **Secondary**: Electric Blue (#4A9EFF)
- **Text**: White (#FFFFFF), Muted (#8892A4)
- **Card Background**: Light Navy (#1A2235)
- **Input Background**: Medium Navy (#252B4C)

## Project Structure
```
setu/
├── App.js                    # Main app with navigation
├── app.json                  # Expo config
├── components/
│   ├── Illustrations.js      # SVG illustrations
│   ├── Icons.js             # SVG icons
│   ├── TabBar.js            # Custom bottom tab bar
│   └── UI.js                # Reusable UI components
└── screens/
    ├── SplashScreen.js      # Splash screen
    ├── OnboardingScreen.js  # 3 onboarding slides
    ├── HomeScreen.js        # Home screen
    ├── ScannerScreen.js     # QR scanner
    ├── PaymentScreen.js     # Payment confirmation
    ├── ProcessingScreen.js  # Processing animation
    ├── SuccessScreen.js     # Success with confetti
    ├── HistoryScreen.js     # Transaction history
    └── ProfileScreen.js     # User profile
```

## Running the App
```bash
cd setu
npm start
```

## Current Status
**Session 1 (2026-05-05): Complete**
- All 9 screens built with production-quality UI
- Custom navigation with animated transitions
- Demo mode with simulated payments
- Full animation suite implemented

## Demo Features
- Simulated QR scanning with demo merchant
- Real-time currency conversion (6 currencies)
- Animated payment processing
- Confetti celebration on success
- Transaction history with filters
- Profile with stats and settings

## Currency Rates (Demo)
- USD: 83.12
- GBP: 105.40
- EUR: 90.15
- AED: 22.63
- SGD: 61.87
- AUD: 54.33
