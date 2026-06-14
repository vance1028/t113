import { useCallback, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';

interface DialogOptions {
  title?: string;
  message?: string;
  tone?: 'default' | 'danger' | 'success';
  confirmText?: string;
  cancelText?: string;
}

interface PendingDialog extends Required<Pick<DialogOptions, 'tone'>> {
  open: boolean;
  type: 'confirm' | 'alert';
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  resolver: ((value: boolean) => void) | null;
}

function initialState(): PendingDialog {
  return {
    open: false,
    type: 'confirm',
    tone: 'default',
    resolver: null,
  };
}

export function useConfirm() {
  const [state, setState] = useState<PendingDialog>(initialState);

  const close = useCallback(() => {
    setState((s) => {
      s.resolver?.(false);
      return { ...initialState() };
    });
  }, []);

  const confirm = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        setState((s) => ({
          ...s,
          open: true,
          resolver: resolve,
        }));
      }),
    []
  );

  const showConfirm = useCallback(
    (opts: DialogOptions = {}): Promise<boolean> => {
      setState({
        open: false,
        type: 'confirm',
        title: opts.title,
        message: opts.message,
        tone: opts.tone ?? 'default',
        confirmText: opts.confirmText,
        cancelText: opts.cancelText,
        resolver: null,
      });
      return confirm();
    },
    [confirm]
  );

  const showAlert = useCallback(
    (opts: DialogOptions = {}): Promise<void> => {
      setState({
        open: false,
        type: 'alert',
        title: opts.title,
        message: opts.message,
        tone: opts.tone ?? 'default',
        confirmText: opts.confirmText ?? '好的',
        cancelText: undefined,
        resolver: null,
      });
      return confirm().then(() => undefined);
    },
    [confirm]
  );

  const handleConfirm = useCallback(() => {
    setState((s) => {
      s.resolver?.(true);
      return { ...initialState() };
    });
  }, []);

  const node = (
    <ConfirmDialog
      open={state.open}
      onClose={close}
      onConfirm={handleConfirm}
      title={state.title}
      message={state.message}
      type={state.type}
      tone={state.tone}
      confirmText={state.confirmText}
      cancelText={state.cancelText}
    />
  );

  return { showConfirm, showAlert, node };
}
