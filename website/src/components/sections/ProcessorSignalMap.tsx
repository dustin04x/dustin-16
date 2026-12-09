import React, { useEffect, useState } from 'react';
import { ProcessorModuleIcon, type ProcessorModuleId } from '../ui/ProcessorModuleIcon';
import { Icon } from '../ui/Icons';

export interface ProcessorModule {
  id: ProcessorModuleId;
  label: string;
  index: string;
  summary: string;
}

interface ProcessorSignalMapProps {
  modules: ProcessorModule[];
  selectedId: ProcessorModuleId | null;
  highlightedId: ProcessorModuleId | null;
  traceActive: boolean;
  reducedMotion: boolean;
  onSelect: (module: ProcessorModuleId) => void;
  onHighlight: (module: ProcessorModuleId | null) => void;
}

const routes: Array<{ from: ProcessorModuleId; to: ProcessorModuleId; path: string; kind: 'data' | 'control' }> = [
  { from: 'nextpc', to: 'imem', path: 'M 315 125 H 385', kind: 'data' },
  { from: 'imem', to: 'control', path: 'M 615 125 H 685', kind: 'control' },
  { from: 'control', to: 'registers', path: 'M 800 171 V 238 H 200 V 284', kind: 'control' },
  { from: 'registers', to: 'alu', path: 'M 315 330 H 385', kind: 'data' },
  { from: 'alu', to: 'dmem', path: 'M 615 330 H 685', kind: 'data' },
  { from: 'alu', to: 'registers', path: 'M 500 376 V 398 H 200 V 376', kind: 'data' },
  { from: 'dmem', to: 'registers', path: 'M 800 376 V 430 H 200 V 376', kind: 'data' },
];

const phases = ['FETCH', 'DECODE', 'EXECUTE', 'WRITEBACK'] as const;

export const ProcessorSignalMap: React.FC<ProcessorSignalMapProps> = ({
  modules,
  selectedId,
  highlightedId,
  traceActive,
  reducedMotion,
  onSelect,
  onHighlight,
}) => {
  const [activePhase, setActivePhase] = useState(0);

  useEffect(() => {
    if (!traceActive || reducedMotion) {
      setActivePhase(0);
      return;
    }

    const timer = window.setInterval(() => {
      setActivePhase((current) => (current + 1) % phases.length);
    }, 850);
    return () => window.clearInterval(timer);
  }, [traceActive, reducedMotion]);

  return (
    <div className="signal-map" role="group" aria-label="Interactive single-cycle processor signal-flow map">
    <svg className="signal-map-routes" viewBox="0 0 1000 460" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <marker id="signal-arrow-idle" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L7,3 z" fill="#c7cbc7" />
        </marker>
        <marker id="signal-arrow-data" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L7,3 z" fill="#137e79" />
        </marker>
        <marker id="signal-arrow-control" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L7,3 z" fill="#aa713d" />
        </marker>
      </defs>
      {routes.map((route, index) => {
        const isSelected = selectedId === route.from || selectedId === route.to;
        const isHighlighted = highlightedId === route.from || highlightedId === route.to;
        const isActive = traceActive || isSelected || isHighlighted;
        const color = isActive ? (route.kind === 'control' ? '#aa713d' : '#137e79') : '#c7cbc7';
        return (
          <path
            key={`${route.from}-${route.to}`}
            d={route.path}
            className={traceActive && !reducedMotion ? 'signal-route is-flowing' : 'signal-route'}
            fill="none"
            stroke={color}
            strokeWidth={isActive ? 2.5 : 1.5}
            strokeDasharray={traceActive && !reducedMotion ? '7 8' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={`url(#signal-arrow-${isActive ? route.kind : 'idle'})`}
            style={{ animationDelay: `${index * 90}ms` }}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>

    <div className="signal-map-grid">
      {modules.map((module) => {
        const selected = selectedId === module.id;
        return (
          <button
            key={module.id}
            type="button"
            className={`signal-module${selected ? ' is-selected' : ''}${highlightedId === module.id ? ' is-highlighted' : ''}`}
            onClick={() => onSelect(module.id)}
            onFocus={() => onHighlight(module.id)}
            onBlur={() => onHighlight(null)}
            onMouseEnter={() => onHighlight(module.id)}
            onMouseLeave={() => onHighlight(null)}
            aria-pressed={selected}
          >
            <span className="signal-module-index">{module.index}</span>
            <ProcessorModuleIcon module={module.id} className="signal-module-icon" />
            <span className="signal-module-copy">
              <span className="signal-module-name">{module.label}</span>
              <span className="signal-module-summary">{module.summary}</span>
            </span>
            <span className="signal-module-arrow" aria-hidden="true"><Icon name="arrowRight" size={15} /></span>
          </button>
        );
      })}
    </div>

    <div className="signal-map-cycle">
      {phases.map((phase, index) => (
        <React.Fragment key={phase}>
          {index > 0 && <span className="cycle-divider" />}
          <span className={traceActive && activePhase === index ? 'cycle-step is-current' : 'cycle-step'}>{phase}</span>
        </React.Fragment>
      ))}
      <span className="cycle-note">ALL WITHIN ONE CYCLE</span>
    </div>
  </div>
  );
};
