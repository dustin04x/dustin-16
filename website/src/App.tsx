import { Navigation } from './components/layout/Navigation';
import { Hero } from './components/sections/Hero';
import { Introduction } from './components/sections/Introduction';
import { Architecture } from './components/sections/Architecture';
import { Datapath } from './components/sections/Datapath';
import { InstructionExecution } from './components/sections/InstructionExecution';
import { Registers } from './components/sections/Registers';
import { ALU } from './components/sections/ALU';
import { ISAReference } from './components/sections/ISAReference';
import { MemoryArchitecture } from './components/sections/MemoryArchitecture';
import { AssemblerGuide } from './components/sections/AssemblerGuide';
import { Verification } from './components/sections/Verification';
import { EngineeringRoadmap } from './components/sections/EngineeringRoadmap';
import { Footer } from './components/layout/Footer';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { MotionConfig } from 'motion/react';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <ScrollProgress />
      <Navigation />
      <main id="main-content" className="pb-20 xl:pb-0">
        <Hero />
        <Introduction />
        <Architecture />
        <Datapath />
        <InstructionExecution />
        <Registers />
        <ALU />
        <ISAReference />
        <MemoryArchitecture />
        <AssemblerGuide />
        <Verification />
        <EngineeringRoadmap />
      </main>
      <Footer />
    </MotionConfig>
  );
}
