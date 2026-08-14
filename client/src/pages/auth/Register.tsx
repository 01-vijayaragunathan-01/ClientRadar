// ─── Register ─────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';
import { PROFESSIONAL_TYPES } from '@/constants/services';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name'),
    email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    professionalType: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export function Register() {
  const navigate = useNavigate();
  const { register: signUp } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (data: RegisterForm) => {
    setSubmitError('');
    try {
      await signUp(data);
      navigate(ROUTES.ONBOARDING, { replace: true });
    } catch (error) {
      // A taken address is the one failure worth pinning to its field; anything
      // else is shown above the button.
      const apiError = error as { code?: string; message: string };
      if (apiError.code === 'EMAIL_IN_USE') {
        setError('email', { message: apiError.message });
        return;
      }
      setSubmitError(apiError.message);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Two minutes of setup, then a ranked list of businesses that may need you."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Input
          label="Full name"
          autoComplete="name"
          placeholder="Arjun Krishnamurthy"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Select
          label="What you do"
          placeholder="Select your profession"
          options={PROFESSIONAL_TYPES.map((t) => ({ value: t.id, label: t.label }))}
          {...register('professionalType')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="At least 8 characters"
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

        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        {submitError && (
          <p
            role="alert"
            className="rounded-xl border border-chalk/25 bg-chalk/5 px-4 py-3 text-[12.5px] text-chalk"
          >
            {submitError}
          </p>
        )}

        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          Create account
        </Button>

        <p className="text-center text-[13px] text-slate">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="font-medium text-chalk underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
