import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ children, variant = 'default', padding = 'md', className = '', ...props }, ref) => {
    const variants = {
      default: 'bg-bg-card border border-border/80',
      elevated: 'bg-bg-card border border-border-subtle shadow-soft',
      interactive: 'bg-bg-card border border-border/80 hover:border-accent/50 hover:shadow-soft transition-all duration-300 cursor-pointer',
    };

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    return (
      <div
        ref={ref}
        className={`${variants[variant]} ${paddings[padding]} rounded-md ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export const Separator = React.forwardRef<HTMLHRElement, React.HTMLAttributes<HTMLHRElement>>(
  ({ className = '', ...props }, ref) => (
    <hr
      ref={ref}
      className={`border-border/50 ${className}`}
      {...props}
    />
  )
);

Separator.displayName = 'Separator';