import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Lock, Mail } from 'lucide-react';
import { loginSchema, type LoginFormValues } from '@/utils/validators';
import { signInWithEmail } from '@/features/auth/auth.service';
import { isSupabaseConfigured } from '@/lib/supabase';

export function LoginPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    if (!isSupabaseConfigured) {
      setServerError(
        'Chưa cấu hình VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trong file .env.local.',
      );
      return;
    }

    try {
      await signInWithEmail(values.email, values.password);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Đăng nhập thất bại. Vui lòng thử lại.';
      setServerError(message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img src="/logo.svg" alt="Bánh Đa 29" className="h-14 w-14 rounded-2xl" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-text">Bánh Đa 29 Manager</h1>
          <p className="mt-1 text-sm text-text-muted">
            Đăng nhập bằng tài khoản quản trị để tiếp tục
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft p-3 text-xs text-warning">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Chưa phát hiện cấu hình Supabase. Hãy tạo file <code>.env.local</code> từ{' '}
              <code>.env.example</code>.
            </span>
          </div>
        )}

        {serverError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text">
              Email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@banhda29.vn"
                {...register('email')}
                className="w-full rounded-lg border border-border bg-surface py-2.5 pr-3 pl-9 text-sm text-text outline-none transition-colors focus:border-primary"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-text">
              Mật khẩu
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle" />
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register('password')}
                className="w-full rounded-lg border border-border bg-surface py-2.5 pr-3 pl-9 text-sm text-text outline-none transition-colors focus:border-primary"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
