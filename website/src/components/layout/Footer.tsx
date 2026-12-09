import React from 'react';
import { Container } from '../ui/Container';
import { Separator } from '../ui/Separator';
import { Icon } from '../ui/Icons';
import { Text } from '../ui/Typography';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-bg-elevated border-t border-border pb-20 xl:pb-0">
      <Container size="lg" className="py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-fg font-ui font-bold text-xl mb-4">
              <Icon name="cpu" size={28} className="text-accent" aria-hidden="true" />
              <span>DUSTIN-16</span>
            </div>
            <Text color="muted" size="base" className="max-w-md leading-relaxed mb-6">
              A complete 16-bit RISC processor built from scratch — SystemVerilog RTL,
              its own ISA, a Rust assembler, and an independent Python reference model.
              Verified instruction by instruction.
            </Text>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com/dustin04x/dustin-16"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-fg-muted hover:text-accent transition-colors duration-200"
                aria-label="GitHub repository"
              >
                <Icon name="github" size={20} />
              </a>
              <a
                href="https://github.com/dustin04x/dustin-16/blob/main/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-fg-muted hover:text-fg transition-colors duration-200"
              >
                MIT License
              </a>
              <span className="text-fg-subtle">v1.0.0</span>
            </div>
          </div>

          <div>
            <h4 className="font-ui font-semibold text-fg mb-4">Documentation</h4>
            <ul className="space-y-2">
              <li><a href="https://github.com/dustin04x/dustin-16/blob/main/docs/ISA.md" target="_blank" rel="noopener noreferrer" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">ISA Specification</a></li>
              <li><a href="https://github.com/dustin04x/dustin-16/blob/main/docs/cpu-architecture.md" target="_blank" rel="noopener noreferrer" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">CPU Architecture</a></li>
              <li><a href="https://github.com/dustin04x/dustin-16/blob/main/docs/memory-architecture.md" target="_blank" rel="noopener noreferrer" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Memory Architecture</a></li>
              <li><a href="https://github.com/dustin04x/dustin-16/blob/main/docs/assembler.md" target="_blank" rel="noopener noreferrer" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Assembler</a></li>
              <li><a href="https://github.com/dustin04x/dustin-16/blob/main/docs/verification.md" target="_blank" rel="noopener noreferrer" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Verification</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-ui font-semibold text-fg mb-4">Explore</h4>
            <ul className="space-y-2">
              <li><a href="#architecture" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Architecture explorer</a></li>
              <li><a href="#isa" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Instruction Set</a></li>
              <li><a href="#execution" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Execution Lab</a></li>
              <li><a href="#alu" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">ALU Playground</a></li>
              <li><a href="#verification" className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm">Verification</a></li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <Text color="subtle" size="sm">
            Built from scratch, one verified block at a time.
          </Text>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/dustin04x/dustin-16/blob/main/CHANGELOG.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm"
            >
              Changelog
            </a>
            <a
              href="https://github.com/dustin04x/dustin-16/blob/main/CONTRIBUTING.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm"
            >
              Contributing
            </a>
            <a
              href="https://github.com/dustin04x/dustin-16/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-muted hover:text-fg transition-colors duration-200 text-sm"
            >
              Issues
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
};