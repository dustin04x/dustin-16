import React, { createContext, useContext } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'primary', size = 'md', isLoading, className = '', disabled, ...props }, ref) => {
    const baseStyles = `
      inline-flex items-center justify-center gap-2
      font-ui font-medium rounded-md
      transition-all duration-200 ease-out
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg
      disabled:opacity-50 disabled:cursor-not-allowed
      select-none
    `;

    const variants = {
      primary: `
        bg-accent text-bg border border-accent
        hover:bg-accent-dim hover:border-accent-dim
        active:scale-[0.98]
        shadow-md hover:shadow-lg
      `,
      secondary: `
        bg-bg-elevated text-fg border border-border
        hover:bg-bg-card hover:border-fg-subtle/50
        active:scale-[0.98]
      `,
      ghost: `
        bg-transparent text-fg-muted
        hover:bg-accent-bg hover:text-accent
        active:scale-[0.98]
      `,
      danger: `
        bg-red-600 text-white border border-red-600
        hover:bg-red-700 hover:border-red-700
        active:scale-[0.98]
      `,
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-4 py-2 text-base gap-2',
      lg: 'px-6 py-3 text-lg gap-2.5',
    };

    return (
      <button
        ref={ref}
        type={props.type ?? 'button'}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'ghost';
  size?: 'xs' | 'sm' | 'md';
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'default', size = 'sm', className = '', ...props }, ref) => {
    const variants = {
      default: 'bg-bg-elevated text-fg-muted border border-border',
      primary: 'bg-accent-bg text-accent border border-accent/30',
      secondary: 'bg-bg-card text-fg border border-border',
      success: 'bg-green-900/30 text-green-400 border border-green-500/30',
      warning: 'bg-yellow-900/30 text-yellow-400 border border-yellow-500/30',
      danger: 'bg-red-900/30 text-red-400 border border-red-500/30',
      info: 'bg-blue-900/30 text-blue-400 border border-blue-500/30',
      accent: 'bg-accent-bg text-accent border border-accent/30',
      ghost: 'bg-transparent text-fg-muted border border-border/50',
    };

    const sizes = {
      xs: 'px-2 py-0.5 text-xs',
      sm: 'px-2.5 py-1 text-xs',
      md: 'px-3 py-1.5 text-sm',
    };

    return (
      <span
        ref={ref}
        className={`${variants[variant]} ${sizes[size]} inline-flex items-center gap-1 font-medium rounded-full ${className}`}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

// Stateful Tabs context
interface TabsContextValue {
  activeValue: string;
  onValueChange: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue>({
  activeValue: '',
  onValueChange: () => {},
});

interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}

export const Tabs = ({ value, onValueChange, className = '', children }: TabsProps) => (
  <TabsContext.Provider value={{ activeValue: value, onValueChange }}>
    <div className={className}>{children}</div>
  </TabsContext.Provider>
);

interface TabListProps {
  className?: string;
  children: React.ReactNode;
}

export const TabList = ({ className = '', children }: TabListProps) => (
  <div role="tablist" className={className}>{children}</div>
);

interface TabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
}

export const Tab = React.forwardRef<HTMLButtonElement, TabProps>(
  ({ value, className = '', children, disabled, onClick, ...props }, ref) => {
    const { activeValue, onValueChange } = useContext(TabsContext);
    const isActive = activeValue === value;

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        aria-selected={isActive}
        data-state={isActive ? 'active' : 'inactive'}
        className={`rounded-md cursor-pointer ${
          isActive
            ? 'bg-accent-bg text-accent border border-accent/30 shadow-sm'
            : 'text-fg-muted hover:text-fg hover:bg-bg-elevated/70 border border-transparent'
        } ${className}`}
        disabled={disabled}
        onClick={(e) => {
          onValueChange(value);
          onClick?.(e);
        }}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Tab.displayName = 'Tab';

interface TabPanelProps {
  value: string;
  className?: string;
  children: React.ReactNode;
}

export const TabPanel = ({ value, className = '', children }: TabPanelProps) => {
  const { activeValue } = useContext(TabsContext);
  if (activeValue !== value) return null;
  return (
    <div role="tabpanel" className={className}>
      {children}
    </div>
  );
};

TabPanel.displayName = 'TabPanel';
