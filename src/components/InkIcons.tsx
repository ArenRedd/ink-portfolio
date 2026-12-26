// Single-stroke line icons (70 × 60 coordinate space) drawn live by the fountain pen
export const STEP_ICON_PATHS: Record<'talk' | 'sketch' | 'build' | 'launch', string[]> = {
  talk: [
    'M20 18 L50 18',
    'M20 27 L40 27',
    'M8 10 Q8 4 14 4 L56 4 Q62 4 62 10 L62 34 Q62 40 56 40 L28 40 L16 52 L18 40 L14 40 Q8 40 8 34 Z',
  ],
  sketch: [
    'M10 50 L14 36 L46 4 L58 16 L26 48 Z',
    'M40 10 L52 22',
    'M34 57 C44 50 54 60 66 52',
  ],
  build: [
    'M10 8 L60 8 L60 42 L10 42 Z',
    'M3 50 L67 50',
    'M26 18 L18 25 L26 32',
    'M44 18 L52 25 L44 32',
    'M38 16 L32 34',
  ],
  launch: [
    'M35 4 C48 14 50 30 44 42 L26 42 C20 30 22 14 35 4 Z',
    'M40 22 A5 5 0 1 1 30 22 A5 5 0 1 1 40 22',
    'M26 34 L16 44 L26 44',
    'M44 34 L54 44 L44 44',
    'M30 48 L28 56',
    'M35 48 L35 58',
    'M40 48 L42 56',
  ],
};
