import React, { useState, useEffect } from 'react';
import { Link } from 'react-scroll';
import { Container } from '../ui/Container';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const navItems = [
  { id: 'architecture', label: 'Architecture' },
  { id: 'datapath', label: 'Datapath' },
  { id: 'execution', label: 'Explore' },
  { id: 'registers', label: 'Registers' },
  { id: 'alu', label: 'ALU' },
  { id: 'isa', label: 'Instruction Set' },
  { id: 'verification', label: 'Verification' },
] as const;

export const Navigation: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-[1000] transition-all duration-300 ${
        scrolled ? 'bg-bg/85 backdrop-blur-md border-b border-border' : 'bg-transparent'
      }`}
      role="navigation"
      aria-label="Main navigation"
    >
      <Container size="xl">
        <div className="flex items-center justify-between h-nav">
          <Link
            to="hero"
            smooth={!reducedMotion}
            duration={500}
            className="flex items-center gap-2 text-fg font-ui font-bold text-lg select-none cursor-pointer"
            aria-label="DUSTIN-16 Home"
          >
            <Icon name="cpu" size={24} className="text-accent" aria-hidden="true" />
            <span className="tracking-tight">DUSTIN-16</span>
          </Link>

          <div
            id="mobile-menu"
            className={`${
              mobileOpen ? 'flex' : 'hidden md:flex'
            } items-center gap-1 fixed md:static inset-0 md:inset-auto bg-bg/95 md:bg-transparent backdrop-blur-md md:backdrop-blur-none flex-col md:flex-row justify-center p-8 md:p-0 z-[999]`}
          >
            <ul className="flex flex-col md:flex-row items-center gap-2 md:gap-1">
              {navItems.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.id}
                    smooth={!reducedMotion}
                    duration={500}
                    offset={-72}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 text-sm font-medium text-fg-muted hover:text-fg transition-colors duration-200 rounded-md hover:bg-accent-bg cursor-pointer block"
                    spy={true}
                    activeClass="text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="md:hidden pt-6 mt-4 border-t border-border w-full flex flex-col items-center gap-3">
              <a
                href="https://github.com/dustin04x/dustin-16"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-fg-muted hover:text-fg transition-colors duration-200"
              >
                <Icon name="github" size={18} />
                <span>GitHub</span>
              </a>
              <Button variant="ghost" size="sm" onClick={() => setMobileOpen(false)}>
                Close
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/dustin04x/dustin-16"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-fg-muted hover:text-fg border border-border rounded-md hover:border-accent/40 transition-colors duration-200"
            >
              <Icon name="github" size={16} />
              <span>GitHub</span>
            </a>
            <div className="md:hidden">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-menu"
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              >
                <Icon name={mobileOpen ? 'x' : 'chevronDown'} size={20} />
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </nav>
  );
};
