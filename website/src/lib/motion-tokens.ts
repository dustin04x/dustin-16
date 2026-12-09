export const motionTokens = {
  duration: {
    instant: 0.08,
    fast: 0.18,
    normal: 0.35,
    slow: 0.6,
  },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as const,
  },
  distance: {
    sm: 8,
    md: 16,
    lg: 24,
  },
  scale: {
    subtle: 0.98,
    pop: 1.03,
  },
};

export const springs = {
  snappy: { type: 'spring', stiffness: 300, damping: 30 } as const,
  gentle: { type: 'spring', stiffness: 120, damping: 18 } as const,
};
