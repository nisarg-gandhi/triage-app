import { useState, useEffect, useRef } from 'react';

/**
 * A button that opens a small panel. Closes on Escape or a click outside.
 * `children` is a function that gets `close`.
 */
export default function Popover({ label, button, children }) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event) => {
      if (!rootRef.current.contains(event.target)) setIsOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-11 min-w-11 items-center justify-center gap-1 text-sm font-medium text-ink"
      >
        {button}
      </button>
      {isOpen && (
        <div className="absolute right-0 z-50 mt-1 w-72 border border-ink bg-white">
          {children(() => setIsOpen(false))}
        </div>
      )}
    </div>
  );
}
