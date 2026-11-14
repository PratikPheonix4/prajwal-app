import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Rect, Text, Line, Ellipse, Polygon } from 'react-native-svg';

export const GoldArch = ({ size = 200 }) => (
  <Svg width={size} height={size * 0.6} viewBox="0 0 200 120" style={styles.illustration}>
    <Defs>
      <LinearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#FFB800" />
        <Stop offset="50%" stopColor="#FFD700" />
        <Stop offset="100%" stopColor="#FFB800" />
      </LinearGradient>
    </Defs>
    <Path
      d="M20 100 Q100 0 180 100"
      stroke="url(#goldGradient)"
      strokeWidth="4"
      fill="none"
      strokeLinecap="round"
    />
    <Circle cx="100" cy="50" r="8" fill="#FFB800" />
    <Circle cx="60" cy="70" r="5" fill="#FFB800" opacity={0.6} />
    <Circle cx="140" cy="70" r="5" fill="#FFB800" opacity={0.6} />
  </Svg>
);

export const PhoneQRIllustration = ({ size = 200 }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200" style={styles.illustration}>
    <Defs>
      <LinearGradient id="phoneGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#1A2235" />
        <Stop offset="100%" stopColor="#0A0F2C" />
      </LinearGradient>
    </Defs>
    {/* Phone */}
    <Rect x="60" y="30" width="80" height="140" rx="12" fill="url(#phoneGradient)" stroke="#FFB800" strokeWidth="2" />
    <Rect x="65" y="40" width="70" height="100" rx="4" fill="#0A0F2C" />
    {/* QR Code on phone */}
    <Rect x="75" y="55" width="50" height="50" rx="4" fill="#FFB800" opacity={0.2} />
    <Rect x="80" y="60" width="15" height="15" fill="#FFB800" />
    <Rect x="105" y="60" width="15" height="15" fill="#FFB800" />
    <Rect x="80" y="85" width="15" height="15" fill="#FFB800" />
    <Rect x="105" y="85" width="15" height="15" fill="#FFB800" />
    {/* Market stalls */}
    <Rect x="20" y="100" width="30" height="40" rx="4" fill="#1A2235" stroke="#4A9EFF" strokeWidth="1.5" />
    <Rect x="150" y="100" width="30" height="40" rx="4" fill="#1A2235" stroke="#4A9EFF" strokeWidth="1.5" />
    <Path d="M20 100 L35 85 L50 100" fill="#4A9EFF" opacity={0.3} />
    <Path d="M150 100 L165 85 L180 100" fill="#4A9EFF" opacity={0.3} />
  </Svg>
);

export const CurrencyConversionIllustration = ({ size = 200 }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200" style={styles.illustration}>
    <Defs>
      <LinearGradient id="usdGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor="#4A9EFF" />
        <Stop offset="100%" stopColor="#2D7DD2" />
      </LinearGradient>
      <LinearGradient id="inrGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor="#FFB800" />
        <Stop offset="100%" stopColor="#FF9500" />
      </LinearGradient>
    </Defs>
    {/* USD Coin */}
    <Circle cx="50" cy="100" r="35" fill="url(#usdGradient)" />
    <Text x="50" y="108" fontSize="24" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">$</Text>
    {/* Arrow */}
    <Path d="M95 100 L105 100" stroke="#FFB800" strokeWidth="4" strokeLinecap="round" />
    <Path d="M100 95 L105 100 L100 105" stroke="#FFB800" strokeWidth="4" strokeLinecap="round" fill="none" />
    {/* INR Coin */}
    <Circle cx="150" cy="100" r="35" fill="url(#inrGradient)" />
    <Text x="150" y="108" fontSize="24" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">₹</Text>
  </Svg>
);

export const ShieldIllustration = ({ size = 200 }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200" style={styles.illustration}>
    <Defs>
      <LinearGradient id="shieldGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#FFB800" />
        <Stop offset="100%" stopColor="#FF9500" />
      </LinearGradient>
    </Defs>
    {/* Shield */}
    <Path
      d="M100 20 L160 50 L160 100 C160 140 130 170 100 180 C70 170 40 140 40 100 L40 50 Z"
      fill="url(#shieldGradient)"
      opacity={0.2}
    />
    <Path
      d="M100 30 L150 55 L150 100 C150 135 125 160 100 170 C75 160 50 135 50 100 L50 55 Z"
      fill="none"
      stroke="#FFB800"
      strokeWidth="3"
    />
    {/* Checkmark */}
    <Circle cx="100" cy="100" r="30" fill="#FFB800" />
    <Path
      d="M85 100 L95 110 L115 90"
      stroke="#0A0F2C"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

export const CheckmarkAnimation = ({ size = 120, progress = 1 }) => (
  <Svg width={size} height={size} viewBox="0 0 120 120" style={styles.illustration}>
    <Circle cx="60" cy="60" r="55" fill="#10B981" opacity={0.2} />
    <Circle cx="60" cy="60" r="45" fill="#10B981" />
    <Path
      d="M40 60 L55 75 L80 45"
      stroke="#FFFFFF"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      strokeDasharray="60"
      strokeDashoffset={60 * (1 - progress)}
    />
  </Svg>
);

export const ScanFrame = ({ size = 280 }) => (
  <Svg width={size} height={size} viewBox="0 0 280 280" style={styles.illustration}>
    {/* Top left corner */}
    <Path d="M20 20 L20 60 L40 60 L40 40 L60 40 L60 20 Z" fill="#FFB800" />
    {/* Top right corner */}
    <Path d="M220 20 L220 60 L240 60 L240 40 L260 40 L260 20 Z" fill="#FFB800" />
    {/* Bottom left corner */}
    <Path d="M20 220 L20 260 L40 260 L40 240 L60 240 L60 220 Z" fill="#FFB800" />
    {/* Bottom right corner */}
    <Path d="M220 220 L220 260 L240 260 L240 240 L260 240 L260 220 Z" fill="#FFB800" />
  </Svg>
);

export const ScanningLine = ({ size = 280, progress = 0 }) => (
  <Svg width={size} height={size} viewBox="0 0 280 280" style={styles.illustration}>
    <Defs>
      <LinearGradient id="scanGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#FFB800" stopOpacity={0} />
        <Stop offset="50%" stopColor="#FFB800" stopOpacity={1} />
        <Stop offset="100%" stopColor="#FFB800" stopOpacity={0} />
      </LinearGradient>
    </Defs>
    <Rect
      x="40"
      y={20 + progress * 240}
      width="200"
      height="4"
      fill="url(#scanGradient)"
    />
  </Svg>
);

const styles = StyleSheet.create({
  illustration: {
    alignSelf: 'center',
  },
});

