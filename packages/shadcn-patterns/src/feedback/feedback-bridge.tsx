import { useEffect } from 'react';
import { setFeedbackInstances } from '@zhenbei/unilibs-react-runtime';
import { toast } from 'sonner';
import { useConfirm } from './confirm-provider';

/**
 * Zero-AntD feedback bridge connecting `@zhenbei/unilibs-react-runtime` module-level
 * error reporting to Sonner toasts and Base UI ConfirmProvider alerts.
 */
export function FeedbackBridge() {
  const confirm = useConfirm();

  const instances = {
    message: {
      error: (content: string, duration?: number) => toast.error(content, duration ? { duration: duration * 1000 } : undefined),
    },
    modal: {
      error: (options: { title: string; content: string }) =>
        void confirm({
          title: options.title,
          description: options.content,
          confirmText: '知道了',
          hideCancel: true,
          destructive: true,
        }),
    },
    notification: {
      error: (options: { title: string; description?: string }) =>
        toast.error(options.title, options.description ? { description: options.description } : undefined),
    },
  };

  setFeedbackInstances(instances);

  useEffect(() => () => setFeedbackInstances(null), []);

  return null;
}
