import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { sound } from '../soundManager';

interface UnifiedModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  isRTL: boolean;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  closeLabel?: string;
  bodyClassName?: string;
}

const SIZE_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
};

/**
 * Shared accessible modal shell for all setup & dialog modals:
 * - Consistent rounded-[24px] surface, border, shadow, max-h-[92dvh]
 * - Consistent 40px+ rounded-full Close (X) button at End (Left in RTL, Right in LTR)
 * - Backdrop click + Escape key support + role="dialog" aria-modal="true"
 */
export const UnifiedModalShell: React.FC<UnifiedModalShellProps> = ({
  isOpen,
  onClose,
  isRTL,
  title,
  subtitle,
  icon,
  size = 'md',
  headerExtra,
  footer,
  children,
  closeLabel,
  bodyClassName = 'p-3.5 sm:p-4 space-y-3',
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-[#0E1530]/65 backdrop-blur-sm animate-fade-in font-ui"
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={() => {
        sound.playClick();
        onClose();
      }}
    >
      <div
        className={`w-full ${SIZE_MAP[size]} bg-[var(--panel)] border border-[var(--line)] rounded-[24px] shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] text-[var(--ink)]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Modal Header */}
        <div className="bg-[var(--panel)] px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-9 h-9 rounded-xl bg-[var(--lapis-soft)] text-[var(--lapis)] flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[var(--ink)] leading-tight truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-[11px] font-medium text-[var(--mute)] leading-tight mt-0.5 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {headerExtra}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label={closeLabel || (isRTL ? 'بستن' : 'Close')}
              className="w-10 h-10 rounded-full bg-[var(--bg)] hover:bg-[var(--line)] border border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className={`flex-1 overflow-y-auto ${bodyClassName}`}>
          {children}
        </div>

        {/* Sticky Footer */}
        {footer && (
          <div className="p-3.5 bg-[var(--panel)] border-t border-[var(--line)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
