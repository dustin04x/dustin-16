import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Container } from '../ui/Container';
import { Heading } from '../ui/Typography';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { ProcessorSignalMap, type ProcessorModule } from './ProcessorSignalMap';
import type { ProcessorModuleId } from '../ui/ProcessorModuleIcon';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { motionTokens, springs } from '../../lib/motion-tokens';

const componentInfo: Record<ProcessorModuleId, { title: string; description: string; details: string[]; rtl: string }> = {
  control: {
    title: 'Control & decode',
    description: 'Instruction fields become the signals that steer the datapath.',
    details: ['Decodes the 16-bit instruction', 'Sets register, ALU, memory and PC controls', 'Illegal encodings stop fetch'],
    rtl: 'rtl/control/',
  },
  imem: {
    title: 'Instruction memory',
    description: 'The current program counter selects an instruction word.',
    details: ['65,536 × 16-bit words', 'Separate from data memory', 'Initialized from hex images'],
    rtl: 'rtl/memory/',
  },
  registers: {
    title: 'Register file',
    description: 'Sixteen ordinary 16-bit registers supply operands and receive results.',
    details: ['Two asynchronous read ports', 'One synchronous write port', 'R14 and R15 follow software conventions'],
    rtl: 'rtl/registers/',
  },
  alu: {
    title: 'Shared-adder ALU',
    description: 'Arithmetic and logic produce results and the architectural flags.',
    details: ['One 16-bit adder shared by ADD and SUB', 'AND, OR, XOR and NOT bypass the adder', 'Z, N, C and V flags'],
    rtl: 'rtl/alu/',
  },
  dmem: {
    title: 'Data memory',
    description: 'A separate word-addressed memory handles LOAD and STORE.',
    details: ['65,536 × 16-bit words', 'Combinational read, synchronous write', 'Address = base + sign-extended offset'],
    rtl: 'rtl/memory/',
  },
  nextpc: {
    title: 'PC + next-PC',
    description: 'The program counter tracks the current word and selects the next instruction address.',
    details: ['PC + 1 for sequential flow', 'Branch offset and jump targets', 'R15 supplies register-return addresses'],
    rtl: 'rtl/fetch/',
  },
};

const modelParts: ProcessorModule[] = [
  { id: 'nextpc', label: 'Program counter', index: '01', summary: 'Chooses the next word address' },
  { id: 'imem', label: 'Instruction memory', index: '02', summary: 'Fetches one 16-bit instruction' },
  { id: 'control', label: 'Control & decode', index: '03', summary: 'Turns instruction bits into controls' },
  { id: 'registers', label: 'Register file', index: '04', summary: 'Reads two operands, writes one result' },
  { id: 'alu', label: 'Shared-adder ALU', index: '05', summary: 'Computes results and status flags' },
  { id: 'dmem', label: 'Data memory', index: '06', summary: 'Reads and writes data words' },
];

const lessons = [
  { id: 'architecture', icon: 'layers', title: 'Map the core', detail: '11 RTL blocks' },
  { id: 'datapath', icon: 'map', title: 'Trace a signal', detail: 'One instruction' },
  { id: 'execution', icon: 'play', title: 'Run the machine', detail: 'Interactive lab' },
  { id: 'isa', icon: 'code', title: 'Learn the ISA', detail: '24 instructions' },
] as const;

export const Hero: React.FC = () => {
  const [traceActive, setTraceActive] = useState(false);
  const [highlightedComponent, setHighlightedComponent] = useState<ProcessorModuleId | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<ProcessorModuleId | null>(null);
  const [exploredComponents, setExploredComponents] = useState<Set<ProcessorModuleId>>(() => new Set());
  const reducedMotion = useReducedMotion();
  const info = selectedComponent ? componentInfo[selectedComponent] : null;

  const selectComponent = useCallback((moduleId: ProcessorModuleId) => {
    setSelectedComponent(moduleId);
    setExploredComponents((current) => new Set(current).add(moduleId));
  }, []);

  const resetView = useCallback(() => {
    setSelectedComponent(null);
    setHighlightedComponent(null);
  }, []);

  const exploredCount = exploredComponents.size;

  return (
    <section id="hero" className="lab-home">
      <Container size="xl">
        <div className="lab-heading">
          <div>
            <div className="section-kicker">DUSTIN-16 / Processor lab</div>
            <Heading level={1} className="lab-title">Explore the core</Heading>
            <p className="lab-intro">
              A 16-bit processor, made tangible. Select a block to see how the machine works.
            </p>
          </div>
          <div className="lab-status" aria-label="Processor status: verified">
            <span className="lab-status-dot" />
            <span>RTL VERIFIED</span>
            <span className="lab-status-divider" />
            <span>16-BIT · SINGLE-CYCLE</span>
          </div>
        </div>

        <div className="lab-workspace">
          <section className="lab-stage" aria-label="Interactive processor signal map">
            <div className="lab-stage-head">
              <div>
                <span className="lab-stage-overline">PROCESSOR SIGNAL MAP</span>
                <span className="lab-stage-caption">Six real hardware blocks · one instruction per cycle</span>
              </div>
              <div className="lab-stage-actions">
                <Button
                  variant={traceActive ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setTraceActive((value) => !value)}
                  aria-pressed={traceActive}
                >
                  <Icon name={traceActive ? 'pause' : 'play'} size={15} aria-hidden="true" />
                  <span>{traceActive ? 'Pause trace' : 'Trace ADD'}</span>
                </Button>
                {selectedComponent && (
                  <Button variant="ghost" size="sm" onClick={resetView}>
                    <Icon name="reset" size={15} aria-hidden="true" />
                    <span className="lab-reset-label">Reset</span>
                  </Button>
                )}
              </div>
            </div>

            <ProcessorSignalMap
              modules={modelParts}
              selectedId={selectedComponent}
              highlightedId={highlightedComponent}
              traceActive={traceActive}
              reducedMotion={reducedMotion}
              onSelect={selectComponent}
              onHighlight={setHighlightedComponent}
            />
          </section>

          <aside className="lab-inspector" aria-label="Processor block inspector">
            <div className="lab-inspector-top">
              <div>
                <span className="lab-stage-overline">BLOCK INSPECTOR</span>
                <h2 className="lab-inspector-title">{info?.title ?? 'Explore a module'}</h2>
              </div>
              {info && (
                <button type="button" className="lab-reset" onClick={resetView} aria-label="Clear selected module">
                  <Icon name="x" size={17} aria-hidden="true" />
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {info ? (
                <motion.div
                  key={selectedComponent}
                  initial={{ opacity: 0, y: motionTokens.distance.sm }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -motionTokens.distance.sm }}
                  transition={{ ...springs.gentle, duration: motionTokens.duration.fast }}
                  className="lab-module-info"
                  aria-live="polite"
                >
                  <p>{info.description}</p>
                  <ul>
                    {info.details.map((detail) => (
                      <li key={detail}>
                        <Icon name="check" size={14} aria-hidden="true" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                  <span className="lab-rtl-path"><code>{info.rtl}</code></span>
                </motion.div>
              ) : (
                <div className="lab-inspector-prompt">
                  <span className="lab-inspector-prompt-icon"><Icon name="cpu" size={20} aria-hidden="true" /></span>
                  <span>Choose a block on the map to inspect its real role in the datapath.</span>
                  <span className="lab-inspector-prompt-note">SELECT ANY NODE TO BEGIN</span>
                </div>
              )}
            </AnimatePresence>

            <div className="lab-tour-progress">
              <div className="lab-tour-progress-head">
                <span>CORE TOUR</span>
                <span>{String(exploredCount).padStart(2, '0')} <span className="lab-progress-slash">/</span> 06</span>
              </div>
              <div
                className="lab-progress-track"
                role="progressbar"
                aria-label="Processor modules explored"
                aria-valuemin={0}
                aria-valuemax={modelParts.length}
                aria-valuenow={exploredCount}
                aria-valuetext={`${exploredCount} of ${modelParts.length} processor modules explored`}
              >
                <span style={{ width: `${(exploredCount / modelParts.length) * 100}%` }} />
              </div>
            </div>
          </aside>
        </div>

        <div className="lab-lesson-bar">
          <div className="lab-lesson-heading">
            <span className="lab-stage-overline">CONTINUE EXPLORING</span>
            <span className="lab-lesson-count">01 — 04</span>
          </div>
          <div className="lab-lesson-list">
            {lessons.map((lesson, index) => (
              <a className="lab-lesson" href={`#${lesson.id}`} key={lesson.id}>
                <span className="lab-lesson-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="lab-lesson-icon"><Icon name={lesson.icon} size={17} aria-hidden="true" /></span>
                <span className="lab-lesson-copy">
                  <span className="lab-lesson-title">{lesson.title}</span>
                  <span className="lab-lesson-detail">{lesson.detail}</span>
                </span>
                <Icon name="arrowRight" size={16} className="lab-lesson-arrow" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div className="lab-specs" aria-label="Processor specifications">
          <div><strong>16-bit</strong><span>word-addressed core</span></div>
          <div><strong>24</strong><span>instruction mnemonics</span></div>
          <div><strong>16 × 16</strong><span>general-purpose registers</span></div>
          <div><strong>65,536</strong><span>words in each memory</span></div>
        </div>
      </Container>
    </section>
  );
};
