import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { springs } from '../../lib/motion-tokens';

export const ScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, springs.snappy);

  return (
    <motion.div
      className="fixed left-0 right-0 top-0 z-[1001] h-1 origin-left pointer-events-none bg-accent"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
};