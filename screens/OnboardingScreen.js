import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/UI';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: screenWidth } = Dimensions.get('window');

const onboardingData = [
  {
    title: 'Any Shop. Any Market.',
    body: 'Scan any UPI QR code across 55 million merchants in India',
  },
  {
    title: 'Your Currency. Their Currency.',
    body: 'Real-time conversion. Transparent fees. No surprises.',
  },
  {
    title: 'Safe. Instant. Simple.',
    body: 'RBI regulated. Bank-grade security. Works everywhere.',
  },
];

// Static illustration components (no hooks)
const PhoneQRIllustration = () => (
  <View style={styles.illustration}>
    <View style={styles.phone}>
      <View style={styles.phoneScreen}>
        <View style={styles.qrGrid}>
          <View style={[styles.qrCell, styles.qrCellFilled]} />
          <View style={[styles.qrCell, styles.qrCellEmpty]} />
          <View style={[styles.qrCell, styles.qrCellFilled]} />
          <View style={[styles.qrCell, styles.qrCellEmpty]} />
          <View style={[styles.qrCell, styles.qrCellFilled]} />
          <View style={[styles.qrCell, styles.qrCellEmpty]} />
          <View style={[styles.qrCell, styles.qrCellFilled]} />
          <View style={[styles.qrCell, styles.qrCellEmpty]} />
          <View style={[styles.qrCell, styles.qrCellFilled]} />
        </View>
      </View>
    </View>
    <View style={styles.shop1} />
    <View style={styles.shop2} />
    <View style={styles.shop3} />
  </View>
);

const CurrencyConversionIllustration = () => (
  <View style={styles.illustration}>
    <View style={styles.coin}>
      <Text style={styles.coinText}>$</Text>
    </View>
    <View style={styles.arrowContainer}>
      <Text style={styles.arrow}>→</Text>
    </View>
    <View style={[styles.coin, styles.coinBlue]}>
      <Text style={styles.coinText}>�₹</Text>
    </View>
  </View>
);

const ShieldIllustration = () => (
  <View style={styles.illustration}>
    <View style={styles.shield}>
      <View style={styles.shieldInner}>
        <View style={styles.checkmarkContainer}>
          <Text style={styles.checkmark}>��✓</Text>
        </View>
      </View>
    </View>
    <View style={[styles.sparkle, styles.sparkle1]} />
    <View style={[styles.sparkle, styles.sparkle2]} />
    <View style={[styles.sparkle, styles.sparkle3]} />
  </View>
);

export default function OnboardingScreen({ navigation, route }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const insets = useSafeAreaInsets();
  const flatListRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Store animated values for each slide
  const slideAnims = useRef(
    onboardingData.map(() => ({
      illustration: new Animated.Value(20),
      title: new Animated.Value(0),
      body: new Animated.Value(0),
    }))
  ).current;

  // Store animated values for each dot
  const dotAnims = useRef(
    onboardingData.map(() => new Animated.Value(8))
  ).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    // Animate the active slide
    slideAnims.forEach((anim, index) => {
      const isActive = index === currentIndex;
      if (isActive) {
        Animated.parallel([
          Animated.timing(anim.illustration, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(anim.title, {
            toValue: 1,
            duration: 300,
            delay: 150,
            useNativeDriver: true,
          }),
          Animated.timing(anim.body, {
            toValue: 1,
            duration: 300,
            delay: 300,
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        // Reset inactive slides
        Animated.parallel([
          Animated.timing(anim.illustration, {
            toValue: 20,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(anim.title, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(anim.body, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]).start();
      }
    });

    // Animate dots
    dotAnims.forEach((anim, index) => {
      const isActive = index === currentIndex;
      Animated.spring(anim, {
        toValue: isActive ? 20 : 8,
        friction: 8,
        tension: 40,
        useNativeDriver: false,
      }).start();
    });
  }, [currentIndex]);

  const handleMomentumScrollEnd = (event) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / screenWidth);
    setCurrentIndex(index);
  };

  const handleNext = async () => {
    if (currentIndex < onboardingData.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    } else {
      // Call onComplete prop if provided (from RootNavigator)
      if (route.params?.onComplete) {
        route.params.onComplete();
      } else {
        // Fallback to original behavior
        await AsyncStorage.setItem('hasSeenOnboarding', 'true');
        navigation.replace('MainTabs');
      }
    }
  };

  const handleSkip = async () => {
    // Call onComplete prop if provided (from RootNavigator)
    if (route.params?.onComplete) {
      route.params.onComplete();
    } else {
      // Fallback to original behavior
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
      navigation.replace('MainTabs');
    }
  };

  const getIllustration = (index) => {
    switch (index) {
      case 0:
        return <PhoneQRIllustration />;
      case 1:
        return <CurrencyConversionIllustration />;
      case 2:
        return <ShieldIllustration />;
      default:
        return null;
    }
  };

  const renderItem = ({ item, index }) => {
    const anim = slideAnims[index];
    return (
      <View style={styles.slide}>
        <Animated.View
          style={[
            styles.illustrationWrapper,
            {
              transform: [{ translateY: anim.illustration }],
            },
          ]}
        >
          {getIllustration(index)}
        </Animated.View>
        <Animated.View style={{ opacity: anim.title }}>
          <Text style={styles.title}>{item.title}</Text>
        </Animated.View>
        <Animated.View style={{ opacity: anim.body }}>
          <Text style={styles.body}>{item.body}</Text>
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        <FlatList
          ref={flatListRef}
          data={onboardingData}
          renderItem={renderItem}
          keyExtractor={(item, index) => index.toString()}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={screenWidth}
          decelerationRate="fast"
          onMomentumScrollEnd={handleMomentumScrollEnd}
          style={styles.flatList}
          getItemLayout={(data, index) => ({
            length: screenWidth,
            offset: screenWidth * index,
            index,
          })}
        />

        <View style={styles.dotsContainer}>
          {onboardingData.map((_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                {
                  width: dotAnims[index],
                  backgroundColor: index === currentIndex ? '#FFB800' : '#2A3550',
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={handleNext}
          >
            <Text style={styles.buttonText}>
              {currentIndex === onboardingData.length - 1 ? 'Get Started →' : 'Continue →'}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
  },
  skipButton: {
    alignSelf: 'flex-end',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  skipText: {
    color: '#8892A4',
    fontSize: 16,
    fontWeight: '600',
  },
  flatList: {
    flex: 1,
  },
  slide: {
    width: screenWidth,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    overflow: 'hidden',
  },
  illustrationWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    width: '100%',
  },
  illustration: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 200,
  },
  textContainer: {
    width: screenWidth - 64,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: screenWidth - 64,
    flexShrink: 1,
  },
  body: {
    fontSize: 16,
    color: '#8892A4',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: screenWidth - 64,
    flexShrink: 1,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
    width: '100%',
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  buttonContainer: {
    width: '100%',
    paddingHorizontal: 32,
    paddingBottom: 48,
    alignItems: 'center',
  },
  button: {
    width: '100%',
    backgroundColor: '#FFB800',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: '700',
  },
  phone: {
    width: 80,
    height: 140,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFB800',
    backgroundColor: '#1A2235',
    marginBottom: 20,
  },
  phoneScreen: {
    flex: 1,
    margin: 8,
    backgroundColor: '#0A0F2C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrGrid: {
    width: 50,
    height: 50,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  qrCell: {
    width: 15,
    height: 15,
    margin: 1,
    borderRadius: 2,
  },
  qrCellFilled: {
    backgroundColor: '#FFB800',
  },
  qrCellEmpty: {
    backgroundColor: '#252B4C',
  },
  shop1: {
    position: 'absolute',
    left: 20,
    bottom: 20,
    width: 30,
    height: 40,
    backgroundColor: '#1A2235',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#4A9EFF',
  },
  shop2: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 30,
    height: 40,
    backgroundColor: '#1A2235',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#4A9EFF',
  },
  shop3: {
    position: 'absolute',
    left: 50,
    top: 20,
    width: 30,
    height: 40,
    backgroundColor: '#1A2235',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#4A9EFF',
  },
  coin: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFB800',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coinBlue: {
    backgroundColor: '#4A9EFF',
  },
  coinText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  arrowContainer: {
    marginHorizontal: 20,
  },
  arrow: {
    fontSize: 32,
    color: '#FFB800',
  },
  shield: {
    width: 100,
    height: 120,
    backgroundColor: '#FFB800',
    opacity: 0.2,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shieldInner: {
    width: 80,
    height: 100,
    borderWidth: 3,
    borderColor: '#FFB800',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFB800',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0A0F2C',
  },
  sparkle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFB800',
  },
  sparkle1: {
    top: 10,
    left: 20,
  },
  sparkle2: {
    top: 30,
    right: 15,
  },
  sparkle3: {
    bottom: 20,
    left: 30,
  },
});