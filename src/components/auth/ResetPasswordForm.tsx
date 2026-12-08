import { zodResolver } from '@hookform/resolvers/zod';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { LogIn } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getAuthErrorMessage } from '@/helpers/error.helpers';
import { useResetPasswordMutation } from '@/hooks/useAuth.hooks';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';
import { type ResetPasswordSchema, resetPasswordSchema } from '@/schemas/auth.schema';

export const ResetPasswordForm = () => {
  const navigate = useNavigate();
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const {
    isConfigured: isGoogleConfigured,
    isReady: isGoogleReady,
    requestAuthCode,
  } = useGoogleAuth();

  const resetPasswordMutation = useResetPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = (data: ResetPasswordSchema) => {
    if (!token) {
      setSubmitError('Reset token is missing from URL');
      return;
    }

    setSubmitMessage(null);
    setSubmitError(null);

    // Only send the password to the backend, excluding confirmPassword
    const { password } = data;

    resetPasswordMutation
      .mutateAsync({ data: { password } as ResetPasswordSchema, token })
      .then((response) => {
        setSubmitMessage(
          response.message || 'Password reset successful. Redirecting to sign in...'
        );
        setTimeout(() => {
          navigate('/auth?method=login', { replace: true });
        }, 2000);
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('resetPassword', error));
      });
  };

  const handleGoogleLogin = () => {
    requestAuthCode({
      onSuccess: () => {},
      onError: (message) => setSubmitError(message),
    });
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 w-full duration-500">
      <div className="mb-10 pt-2 lg:pt-0">
        <h1 className="text-foreground text-left text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">
          Reset Password
        </h1>
        <p className="text-muted-foreground mt-2 max-w-md text-left text-sm leading-relaxed font-medium sm:text-base">
          Enter your new password below to secure your account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Input
          label="New Password"
          type="password"
          {...register('password')}
          placeholder="********"
          error={errors.password?.message}
          showIcon
          className="border-border/40 bg-muted/10 focus:border-primary/50 focus:bg-background focus:ring-primary/10 rounded-xl font-medium transition-all focus:ring-4"
          labelClassName="text-muted-foreground/80 font-semibold text-xs"
        />

        <Input
          label="Confirm New Password"
          type="password"
          {...register('confirmPassword')}
          placeholder="********"
          error={errors.confirmPassword?.message}
          showIcon
          className="border-border/40 bg-muted/10 focus:border-primary/50 focus:bg-background focus:ring-primary/10 rounded-xl font-medium transition-all focus:ring-4"
          labelClassName="text-muted-foreground/80 font-semibold text-xs"
        />

        {submitMessage && (
          <p
            className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-medium text-emerald-600"
            role="status"
          >
            {submitMessage}
          </p>
        )}
        {submitError && (
          <p
            className="text-destructive bg-destructive/10 border-destructive/20 rounded-xl border p-3 text-sm font-medium"
            role="alert"
          >
            {submitError}
          </p>
        )}

        <Button
          type="submit"
          className="mt-2 w-full"
          disabled={resetPasswordMutation.isPending || !token}
        >
          {!token
            ? 'Invalid Reset Link'
            : resetPasswordMutation.isPending
              ? 'Resetting...'
              : 'Reset Password'}
        </Button>
      </form>

      <div className="my-8 flex items-center gap-4">
        <div className="bg-border/40 h-px flex-1" />
        <span className="text-muted-foreground/60 px-2 text-center text-[0.65rem] font-bold tracking-[0.15em] uppercase">
          Or continue with
        </span>
        <div className="bg-border/40 h-px flex-1" />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Button
          variant="outline"
          className="flex w-full items-center gap-2"
          onClick={() => navigate('/auth?method=login')}
          type="button"
        >
          <LogIn className="text-muted-foreground/80 size-5" />
          Back to Sign in
        </Button>

        {isGoogleConfigured ? (
          <Button
            type="button"
            variant="outline"
            className="flex w-full items-center gap-2"
            onClick={handleGoogleLogin}
            disabled={!isGoogleReady}
          >
            <svg className="size-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Google
          </Button>
        ) : null}
      </div>

      <div className="pt-8 text-center">
        <p className="text-muted-foreground/80 text-[0.95rem] font-medium">
          Remembered your password?{' '}
          <Link
            to="/auth?method=login"
            className="text-primary hover:text-primary/80 font-bold transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
