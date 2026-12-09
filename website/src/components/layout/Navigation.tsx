import React, { useEffect, useState } from 'react';
import { Link } from 'react-scroll';
import { Container } from '../ui/Container';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const navItems = [
  { id: 'architecture', label: 'Architecture', icon: 'layers' },
  { id: 'datapath', label: 'Instruction flow', icon: 'map' },
  { id: 'isa', label: 'Instruction set', icon: 'code' },
  { id: 'verification', label: 'Verification', icon: 'shield' },
] as const;

const quickLinks = [
  { id: 'hero', label: 'Home', icon: 'cpu' },
  { id: 'introduction', label: 'Lessons', icon: 'list' },
  { id: 'architecture', label: 'Blocks', icon: 'layers' },
  { id: 'execution', label: 'Run', icon: 'play' },
  { id: 'isa', label: 'ISA', icon: 'code' },
] as const;

export const Navigation: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const closeMenu = () => setMobileOpen(false);

  return (
    <>
    <nav
      className={`fixed inset-x-0 top-0 z-[1000] border-b transition-[background-color,box-shadow] duration-200 ${
        scrolled ? 'border-border/80 bg-bg/95 shadow-sm backdrop-blur-md' : 'border-transparent bg-bg/80 backdrop-blur-sm'
      }`}
      aria-label="Main navigation"
    >
      <Container size="xl">
        <div className="flex h-nav items-center justify-between gap-5">
          <Link
            to="hero"
            smooth={!reducedMotion}
            duration={350}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 text-fg"
            aria-label="DUSTIN-16 home"
            onClick={closeMenu}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent/20 bg-accent-bg text-accent shadow-sm">
              <Icon name="cpu" size={20} aria-hidden="true" />
            </span>
            <span className="font-ui text-sm font-bold tracking-[0.1em] sm:text-base">DUSTIN-16</span>
            <span className="hidden rounded-full border border-border px-2 py-0.5 font-mono text-[10px] font-semibold text-fg-subtle sm:inline">
              PROCESSOR LAB
            </span>
          </Link>

          <div className="hidden items-center gap-1 xl:flex">
            {navItems.map((item) => (
              <Link
                key={item.id}
                to={item.id}
                smooth={!reducedMotion}
                duration={350}
                offset={-84}
                spy
                activeClass="nav-link-active"
                className="nav-link cursor-pointer rounded-lg px-3 py-2 font-mono text-[0.68rem] font-semibold uppercase tracking-wide text-fg-muted transition-colors hover:bg-bg-elevated hover:text-fg"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href="https://github.com/dustin04x/dustin-16"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-2 rounded-lg border border-border bg-bg-card px-3 py-2 text-sm font-semibold text-fg transition-colors hover:border-accent/50 hover:bg-bg-elevated sm:inline-flex"
            >
              <Icon name="github" size={16} aria-hidden="true" />
              <span>GitHub</span>
            </a>
            <Button
              variant="secondary"
              size="sm"
              className="xl:hidden"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              <Icon name={mobileOpen ? 'x' : 'list'} size={18} />
            </Button>
          </div>
        </div>
      </Container>

      <div
        id="mobile-menu"
        className={`${mobileOpen ? 'block' : 'hidden'} absolute inset-x-0 top-full border-b border-border bg-bg/98 shadow-soft backdrop-blur-xl xl:hidden`}
      >
        <Container size="xl" className="py-4">
          <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {navItems.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.id}
                  smooth={!reducedMotion}
                  duration={350}
                  offset={-84}
                  onClick={closeMenu}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-fg-muted transition-colors hover:bg-bg-elevated hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Icon name={item.icon} size={16} aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="sm:col-span-3">
              <a
                href="https://github.com/dustin04x/dustin-16"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-fg-muted hover:bg-bg-elevated hover:text-fg"
                onClick={closeMenu}
              >
                <Icon name="github" size={16} aria-hidden="true" />
                GitHub repository
              </a>
            </li>
          </ul>
        </Container>
      </div>
    </nav>

      <div className="fixed inset-x-0 bottom-0 z-[1000] border-t border-border bg-bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(37,43,73,0.08)] backdrop-blur-md xl:hidden">
        <nav aria-label="Quick navigation">
          <ul className="mx-auto grid max-w-xl grid-cols-5">
            {quickLinks.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.id}
                  smooth={!reducedMotion}
                  duration={350}
                  offset={-84}
                  spy
                  activeClass="quick-link-active"
                  className="quick-nav-link flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[0.62rem] font-semibold text-fg-muted transition-colors hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                  aria-label={item.label}
                >
                  <Icon name={item.icon} size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
};
