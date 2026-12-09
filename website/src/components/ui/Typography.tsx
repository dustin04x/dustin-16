import React from 'react';

interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  as?: React.ElementType;
}

export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ children, level = 1, as, className = '', ...props }, ref) => {
    const Component = as || `h${level}`;

    const styles = {
      1: 'text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight',
      2: 'text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight',
      3: 'text-2xl sm:text-3xl font-semibold tracking-tight',
      4: 'text-xl sm:text-2xl font-semibold tracking-tight',
      5: 'text-lg sm:text-xl font-medium tracking-tight',
      6: 'text-base sm:text-lg font-medium tracking-tight',
    };

    return (
      <Component
        ref={ref}
        className={`${styles[level]} font-ui text-fg ${level === 2 ? 'section-heading' : ''} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

Heading.displayName = 'Heading';

interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  color?: 'default' | 'muted' | 'subtle' | 'accent';
  as?: React.ElementType;
}

export const Text = React.forwardRef<HTMLParagraphElement, TextProps>(
  ({ children, size = 'base', weight = 'normal', color = 'default', as = 'p', className = '', ...props }, ref) => {
    const Component = as;

    const sizes = {
      xs: 'text-xs',
      sm: 'text-sm',
      base: 'text-base',
      lg: 'text-lg',
      xl: 'text-xl',
    };

    const weights = {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
    };

    const colors = {
      default: 'text-fg',
      muted: 'text-fg-muted',
      subtle: 'text-fg-subtle',
      accent: 'text-accent',
    };

    return (
      <Component
        ref={ref}
        className={`${sizes[size]} ${weights[weight]} ${colors[color]} leading-relaxed ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

Text.displayName = 'Text';

export const Code = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ children, className = '', ...props }, ref) => (
    <code
      ref={ref}
      className={`font-mono text-sm bg-bg-elevated px-1.5 py-0.5 rounded-sm border border-border ${className}`}
      {...props}
    >
      {children}
    </code>
  )
);

Code.displayName = 'Code';

export const Pre = React.forwardRef<HTMLPreElement, React.HTMLAttributes<HTMLPreElement>>(
  ({ children, className = '', ...props }, ref) => (
    <pre
      ref={ref}
      className={`font-mono text-sm bg-bg-elevated p-4 rounded-sm border border-border overflow-x-auto ${className}`}
      {...props}
    >
      {children}
    </pre>
  )
);

Pre.displayName = 'Pre';

export const Mono = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ children, className = '', ...props }, ref) => (
    <span
      ref={ref}
      className={`font-mono ${className}`}
      {...props}
    >
      {children}
    </span>
  )
);

Mono.displayName = 'Mono';

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ children, className = '', ...props }, ref) => (
    <label
      ref={ref}
      className={`font-ui text-sm font-medium text-fg-muted ${className}`}
      {...props}
    >
      {children}
    </label>
  )
);

Label.displayName = 'Label';