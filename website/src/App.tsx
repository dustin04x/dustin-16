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

export default function App() {
  return (
    <>
      <ScrollProgress />
      <Navigation />
      <main id="main-content">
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
    </>
  );
}
