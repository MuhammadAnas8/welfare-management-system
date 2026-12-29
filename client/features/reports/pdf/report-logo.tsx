import { Circle, Path, Svg } from "@react-pdf/renderer";

import { COLORS } from "./report-styles";

/** The hills of Darband and the Indus, with a heart in place of the sun */
export function ReportLogo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={32} fill={COLORS.primary} />
      <Path
        d="M32 23 C25 18 23.5 14.5 25.2 11.8 C27 9 30.6 9.4 32 12.4 C33.4 9.4 37 9 38.8 11.8 C40.5 14.5 39 18 32 23 Z"
        fill={COLORS.accent}
      />
      <Path d="M27 44 L41 25 L55.5 44 Z" fill={COLORS.accent} opacity={0.75} />
      <Path d="M8.5 44 L23.5 24 L38.5 44 Z" fill="#ffffff" />
      <Path
        d="M12 49.5 C16 47 20 47 24 49.5 C28 52 32 52 36 49.5 C40 47 44 47 48 49.5 C49.5 50.4 50.8 50.9 52 51.1"
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M21 55.5 C24.5 53.4 28 53.4 31.5 55.5 C35 57.6 38.5 57.6 42 55.5"
        stroke={COLORS.accent}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}
