import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

const NARROW_MAX_WIDTH = 520;
const CONTENT_MAX_WIDTH = 720;

export function useListingsLayout() {
  const { width } = useWindowDimensions();

  return useMemo(() => {
    const narrow = width < NARROW_MAX_WIDTH;
    const horizontalPadding = narrow
      ? 16
      : Math.min(32, Math.round(width * 0.05));
    const contentWidth = Math.min(
      CONTENT_MAX_WIDTH,
      Math.max(0, width - horizontalPadding * 2),
    );
    return { narrow, horizontalPadding, contentWidth, width };
  }, [width]);
}
