/**
 * A small, hand-drawn icon set.
 *
 * The app already leans on plain shapes for meaning — a coloured dot for severity, a pill for
 * legal status — rather than pulling in an icon font. These follow the same instinct: a handful
 * of quiet line-icons built on `react-native-svg` (already a dependency, via the map), sized and
 * coloured to match whatever text they sit next to, instead of another package and another font
 * to load before the first paint.
 */

import Svg, { Circle, Path } from 'react-native-svg';

type IconProps = {
  size?: number;
  color?: string;
  strokeWidth?: number;
};

/** Two people, side by side — who else is in this besides you. */
export function PeopleIcon({ size = 16, color = '#2C5A33', strokeWidth = 1.8 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Circle cx={7} cy={6.2} r={2.4} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M2.4 16c0-2.6 2.1-4.3 4.6-4.3s4.6 1.7 4.6 4.3"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Circle cx={13.4} cy={5.6} r={1.9} stroke={color} strokeWidth={strokeWidth * 0.9} />
      <Path
        d="M11.9 11.2c2.1.2 3.7 1.7 3.7 4"
        stroke={color}
        strokeWidth={strokeWidth * 0.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** A downward chevron. Pass a rotation via the wrapping View — this stays a plain glyph. */
export function ChevronIcon({ size = 14, color = '#2C5A33', strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M5 7.5L10 12.5L15 7.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A map pin — where the office is. */
export function PinIcon({ size = 14, color = '#5D685C', strokeWidth = 1.7 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M10 18s6-6.1 6-10.5A6 6 0 0 0 4 7.5C4 11.9 10 18 10 18z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Circle cx={10} cy={7.4} r={1.9} stroke={color} strokeWidth={strokeWidth} />
    </Svg>
  );
}

/** A phone handset — tap to call. */
export function PhoneIcon({ size = 14, color = '#2C5A33', strokeWidth = 1.7 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M4.8 3h2.6l1 3.1-1.7 1.6c.9 2 2.4 3.5 4.4 4.4l1.6-1.7 3.1 1v2.6c0 .7-.6 1.2-1.3 1.1C8.6 14.5 4.9 10.8 3.3 5.8 3.1 5.1 3.6 4.5 4.3 4.5z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** An arrow breaking out of a box — this link leaves the app. */
export function ExternalLinkIcon({ size = 14, color = '#2C5A33', strokeWidth = 1.7 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M8.2 4H4.8A1.3 1.3 0 0 0 3.5 5.3v10A1.3 1.3 0 0 0 4.8 16.5h10a1.3 1.3 0 0 0 1.3-1.3V11.8"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.4 10.6L16.4 3.6M11.4 3.4h5v5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A small ruler/route mark — how far away this is. */
export function DistanceIcon({ size = 13, color = '#5D685C', strokeWidth = 1.6 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Circle cx={4.5} cy={10} r={1.6} stroke={color} strokeWidth={strokeWidth} />
      <Circle cx={15.5} cy={10} r={1.6} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M6.3 10h7.4"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray="1.8,2.2"
      />
    </Svg>
  );
}
