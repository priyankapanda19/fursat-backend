import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

// Placeholder portrait until real profile photos are supported.
export function ProfilePortrait() {
  return (
    <Svg width={150} height={150} viewBox="0 0 200 200">
      <Rect x="0" y="0" width="200" height="200" fill={colors.tint} />
      <Path d="M40 200 C40 150 70 128 100 128 C130 128 160 150 160 200 Z" fill={colors.primary} opacity={0.35} />
      <Circle cx="100" cy="88" r="34" fill={colors.primary} opacity={0.5} />
    </Svg>
  );
}
