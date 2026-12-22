'use client';
import { useEffect, useRef, useState } from 'react';
import { COPY_BUTTON_RESET_MS } from '@/constants/ui';

export type CopyButtonProps = {
  /** Raw string copied to the clipboard when the button is pressed. */
  text: string;
  /** Extra classes merged onto the button element. */
  className?: string;
  /** Milliseconds before the copied state resets back to idle. */
  resetAfterMs?: number;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

type CopyStatus = 'idle' | 'copied' | 'failed';

const STATUS_LABEL: Record<CopyStatus, string> = {
  idle: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed, retry'
};

// Announced through a separate status region, because callers may pass an
// `aria-label` that would otherwise hide the visible label from screen readers.
const STATUS_ANNOUNCEMENT: Record<CopyStatus, string> = {
  idle: '',
  copied: 'Copied to clipboard',
  failed: 'Copy failed. Press the button to try again.'
};

export function CopyButton({
  text,
  className,
  resetAfterMs = COPY_BUTTON_RESET_MS,
  ...rest
}: CopyButtonProps) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    []
  );

  async function onCopy() {
    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      resetTimer.current = setTimeout(() => setStatus('idle'), resetAfterMs);
    } catch {
      // Keep the failure visible until the next click so the user can retry.
      setStatus('failed');
    }
  }

  const failed = status === 'failed';

  return (
    <>
      <button
        type='button'
        onClick={onCopy}
        className={
          'text-xs rounded-sm border px-2 py-1 transition-colors ' +
          (failed
            ? 'border-destructive text-destructive hover:bg-destructive/10 '
            : 'border-primary text-primary hover:bg-primary/10 ') +
          (className ?? '')
        }
        data-copy-status={status}
        {...rest}
      >
        {STATUS_LABEL[status]}
      </button>
      <span role='status' aria-live='polite' className='sr-only'>
        {STATUS_ANNOUNCEMENT[status]}
      </span>
    </>
  );
}
