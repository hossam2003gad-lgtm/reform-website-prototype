import { useEffect, useId, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Modal } from './Modal';

export type ConfirmDialogVariant = 'danger' | 'primary' | 'neutral';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  loading?: boolean;
}

const VARIANT_STYLES: Record<
  ConfirmDialogVariant,
  { iconBg: string; iconColor: string; button: string; Icon: typeof AlertTriangle }
> = {
  danger: {
    iconBg: 'bg-red-50 border-red-200',
    iconColor: 'text-red-700',
    button: 'bg-red-700 text-white hover:bg-red-800',
    Icon: AlertTriangle,
  },
  primary: {
    iconBg: 'bg-brand-soft border-brand-border',
    iconColor: 'text-brand-deep',
    button: 'bg-brand text-white hover:bg-brand-deep',
    Icon: CheckCircle2,
  },
  neutral: {
    iconBg: 'bg-surface-subtle border-border-subtle',
    iconColor: 'text-ink',
    button: 'bg-charcoal-brand text-white hover:bg-charcoal-brand-mid',
    Icon: Info,
  },
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Please provide a brief reason...',
  loading = false,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const textareaId = useId();

  useEffect(() => {
    if (!open) setReason('');
  }, [open]);

  const styles = VARIANT_STYLES[variant];
  const Icon = styles.Icon;
  const trimmedReason = reason.trim();
  const isDisabled = loading || (requireReason && trimmedReason.length === 0);

  const handleConfirm = async () => {
    if (isDisabled) return;
    await onConfirm(requireReason ? trimmedReason : undefined);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      closeLabel={cancelLabel}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDisabled}
            className={`inline-flex min-h-[40px] items-center justify-center rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles.button}`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${styles.iconBg} ${styles.iconColor}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-ink">{title}</h3>
          {description && (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              {description}
            </p>
          )}
        </div>
      </div>

      {requireReason && (
        <div className="mt-5">
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {reasonLabel} <span className="text-red-700">*</span>
          </label>
          <textarea
            id={textareaId}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
            className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand"
          />
        </div>
      )}
    </Modal>
  );
}
