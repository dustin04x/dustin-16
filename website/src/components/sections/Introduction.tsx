import React from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text } from '../ui/Typography';
import { Icon } from '../ui/Icons';

const learningPath = [
  {
    number: '01',
    icon: 'layers',
    href: '#architecture',
    title: 'Get the lay of the land',
    description: 'Meet the real RTL blocks and see how their signals connect across the single-cycle core.',
    meta: 'Architecture explorer',
  },
  {
    number: '02',
    icon: 'play',
    href: '#datapath',
    title: 'Follow one instruction',
    description: 'Trace ADD R3, R1, R2 through fetch, decode, execute, and writeback.',
    meta: 'Interactive datapath',
  },
  {
    number: '03',
    icon: 'shield',
    href: '#verification',
    title: 'See how it is verified',
    description: 'Compare the implementation with an independent reference model and test suite.',
    meta: 'Verification report',
  },
] as const;

export const Introduction: React.FC = () => (
  <section id="introduction" className="learning-path">
    <Container size="xl">
      <div className="learning-path-heading">
        <div>
          <div className="section-kicker">A guided tour</div>
          <Heading level={2}>From block diagram to working CPU</Heading>
        </div>
        <Text color="muted" size="sm" className="max-w-md">
          Take the route that makes sense to you. Each stop links to a working, in-browser explanation.
        </Text>
      </div>

      <div className="learning-path-grid">
        {learningPath.map((step, index) => (
          <motion.a
            href={step.href}
            key={step.number}
            initial={{ opacity: 0, y: motionTokens.distance.sm }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: motionTokens.duration.normal, delay: index * motionTokens.duration.instant }}
            className="learning-path-step"
          >
            <span className="learning-path-topline">
              <span className="learning-path-number">{step.number}</span>
              <span className="learning-path-icon"><Icon name={step.icon} size={19} aria-hidden="true" /></span>
              <Icon name="arrowRight" size={17} className="learning-path-arrow" aria-hidden="true" />
            </span>
            <span className="learning-path-title">{step.title}</span>
            <span className="learning-path-description">{step.description}</span>
            <span className="learning-path-meta">{step.meta}</span>
          </motion.a>
        ))}
      </div>

      <div className="implementation-strip">
        <span className="implementation-status">
          <span className="lab-status-dot" />
          IMPLEMENTED & VERIFIED
        </span>
        <span>11 RTL blocks</span>
        <span>18 directed programs</span>
        <span>50 seeded-random programs</span>
        <span>96 ISA checks</span>
      </div>
    </Container>
  </section>
);
