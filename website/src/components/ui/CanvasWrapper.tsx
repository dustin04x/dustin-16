import React, { Component, useEffect, useState } from 'react';
import { Icon } from './Icons';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl') || canvas.getContext('webgl2'))
    );
  } catch {
    return false;
  }
}

interface CanvasWrapperProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackDescription?: string;
  className?: string;
}

export const CanvasWrapper: React.FC<CanvasWrapperProps> = ({
  children,
  fallbackTitle = '3D Visualization Unavailable',
  fallbackDescription = 'Your browser or device does not support WebGL hardware acceleration. All interactive controls and architectural details remain available in the panels.',
  className = 'w-full h-full',
}) => {
  const [webglSupported, setWebglSupported] = useState<boolean>(true);

  useEffect(() => {
    setWebglSupported(detectWebGL());
  }, []);

  const fallback = (
    <div className="w-full h-full flex flex-col items-center justify-center bg-bg-card border border-border rounded-xl p-8 text-center">
      <div className="w-14 h-14 rounded-xl bg-accent-bg border border-accent/30 flex items-center justify-center mb-4">
        <Icon name="cpu" size={28} className="text-accent" />
      </div>
      <h4 className="font-ui font-semibold text-lg text-fg mb-2">{fallbackTitle}</h4>
      <p className="text-sm text-fg-muted max-w-md">{fallbackDescription}</p>
    </div>
  );

  if (!webglSupported) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <div className={className}>
      <WebGLErrorBoundary fallback={fallback}>{children}</WebGLErrorBoundary>
    </div>
  );
};
