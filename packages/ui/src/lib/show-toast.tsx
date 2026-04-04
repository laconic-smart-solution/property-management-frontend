import { toast } from "sonner";
import { CustomToast } from "../components/ui/custom-toast";

export type ToastOptions = {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
  duration?: number;
};

const INFINITE_MS = 2147483647;

function customToastOptions(duration: number) {
  return {
    duration,
    unstyled: true,
  } as const;
}

export const showToast = {
  success: (options: ToastOptions) =>
    toast.custom((t) => <CustomToast t={t} variant="success" {...options} />, {
      ...customToastOptions(options.duration ?? 5000),
    }),

  error: (options: ToastOptions) =>
    toast.custom((t) => <CustomToast t={t} variant="error" {...options} />, {
      ...customToastOptions(options.duration ?? 8000),
    }),

  warning: (options: ToastOptions) =>
    toast.custom((t) => <CustomToast t={t} variant="warning" {...options} />, {
      ...customToastOptions(options.duration ?? 5000),
    }),

  info: (options: ToastOptions) =>
    toast.custom((t) => <CustomToast t={t} variant="info" {...options} />, {
      ...customToastOptions(options.duration ?? 5000),
    }),

  default: (options: ToastOptions) =>
    toast.custom((t) => <CustomToast t={t} variant="default" {...options} />, {
      ...customToastOptions(options.duration ?? 5000),
    }),

  loading: (options: Omit<ToastOptions, "action" | "secondaryAction">) =>
    toast.custom(
      (t) => <CustomToast t={t} variant="loading" closable={false} {...options} />,
      {
        ...customToastOptions(INFINITE_MS),
      },
    ),

  dismiss: (toastId?: string | number) => {
    toast.dismiss(toastId);
  },

  promise: async <T,>(
    promiseFn: Promise<T>,
    options: {
      loading: { title: string; description?: string };
      success: { title: string; description?: string };
      error: { title: string; description?: string };
    },
  ): Promise<T> => {
    const toastId = showToast.loading({
      title: options.loading.title,
      description: options.loading.description,
    });

    try {
      const result = await promiseFn;
      toast.dismiss(toastId);
      showToast.success({
        title: options.success.title,
        description: options.success.description,
      });
      return result;
    } catch (err) {
      toast.dismiss(toastId);
      showToast.error({
        title: options.error.title,
        description: options.error.description,
      });
      throw err;
    }
  },
};
