
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, type PropsWithChildren } from 'react';
import {
  Animated,
  Easing,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { motion } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

const native = {
  useNativeDriver: Platform.OS !== 'web',
  isInteraction: false,
};

export function useEntrance(
  distance: number,
  duration = motion.base
) {
  const { reduceMotion } = useTheme();

  const progress = useRef(
    new Animated.Value(reduceMotion ? 1 : 0)
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }

    const animation = Animated.timing(progress, {
      ...native,
      toValue: 1,
      duration,
      easing: motion.easing,
    });

    animation.start();

    return () => animation.stop();
  }, [progress, duration, reduceMotion]);

  if (reduceMotion) return undefined;

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [distance, 0],
  });

  return {
    opacity: progress,
    transform: [{ translateY }],
  };
}

export function FadeUp({
  children,
  style,
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
}>) {
  const entrance = useEntrance(12);

  return (
    <Animated.View style={[style, entrance]}>
      {children}
    </Animated.View>
  );
}

export function Heart({
  liked,
  size,
}: {
  liked: boolean;
  size: number;
}) {
  const { colors, reduceMotion } = useTheme();

  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(liked);

  useEffect(() => {
    const newlyLiked = liked && !previous.current;
    previous.current = liked;

    if (!newlyLiked || reduceMotion) {
      scale.setValue(1);
      return;
    }

    const pop = Animated.sequence(
      [1.38, 0.92, 1].map((toValue, index) =>
        Animated.timing(scale, {
          ...native,
          toValue,
          duration: index === 1 ? 96 : 112,
          easing: motion.easing,
        })
      )
    );

    pop.start();

    return () => pop.stop();
  }, [liked, reduceMotion, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Ionicons
        name={liked ? 'heart' : 'heart-outline'}
        size={size}
        color={liked ? colors.heart : colors.textMuted}
      />
    </Animated.View>
  );
}

export function useValidationShake() {
  const { reduceMotion } = useTheme();

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(0);
    }

    return () => progress.stopAnimation();
  }, [progress, reduceMotion]);

  function shake() {
    if (reduceMotion) return;

    progress.setValue(0);

    Animated.timing(progress, {
      ...native,
      toValue: 1,
      duration: motion.base,
      easing: Easing.linear,
    }).start();
  }

  const translateX = progress.interpolate({
    inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
    outputRange: [0, -6, 6, -4, 4, 0],
  });

  return {
    shake,
    style: reduceMotion
      ? undefined
      : { transform: [{ translateX }] },
  };
}
