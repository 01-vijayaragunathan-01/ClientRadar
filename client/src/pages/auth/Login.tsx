// ─── Login ────────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    setAuthError('');
    try {
      await login(data);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (error) {
      // The API already phrases these for a human — including the deliberately
      // vague "email or password is incorrect".
      setAuthError((error as Error).message);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to pick up where you left off.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="••••••••"
          error={errors.password?.message}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="cursor-pointer transition-colors hover:text-chalk"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          }
          {...register('password')}
        />

        {authError && (
          <p
            role="alert"
            className="rounded-xl border border-chalk/25 bg-chalk/5 px-4 py-3 text-[12.5px] text-chalk"
          >
            {authError}
          </p>
        )}

        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          Sign in
        </Button>

        <p className="text-center text-[13px] text-slate">
          New to ClientRadar?{' '}
          <Link to={ROUTES.REGISTER} className="font-medium text-chalk underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </form>

      <p className="mt-8 rounded-xl border border-line bg-panel px-4 py-3 text-center font-mono text-[11px] leading-relaxed text-faint">
        Sessions are held in an HTTP-only cookie. Nothing is stored in the browser.
      </p>
    </AuthLayout>
  );
}
