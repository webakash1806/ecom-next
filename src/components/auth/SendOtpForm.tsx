import { zodResolver } from '@hookform/resolvers/zod';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import { LogIn, Mail, Smartphone } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getAuthErrorMessage } from '@/helpers/error.helpers';
import { useSendLoginOtpMutation } from '@/hooks/useAuth.hooks';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';
import { type SendOtpSchema, sendOtpSchema } from '@/schemas/auth.schema';

export const SendOtpForm = () => {
  const navigate = useNavigate();
  const [otpMode, setOtpMode] = useState<SendOtpSchema['otpMode']>('email');
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const {
    isConfigured: isGoogleConfigured,
    isReady: isGoogleReady,
    requestAuthCode,
  } = useGoogleAuth();

  const sendLoginOtpMutation = useSendLoginOtpMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<SendOtpSchema>({
    resolver: zodResolver(sendOtpSchema),
    defaultValues: {
      otpMode: 'email',
      email: '',
    },
  });
  const emailError = 'email' in errors ? errors.email?.message : undefined;
  const phoneFieldError = 'fullPhoneNumber' in errors ? errors.fullPhoneNumber?.message : undefined;

  const onModeChange = (mode: string) => {
    const selectedMode = mode as SendOtpSchema['otpMode'];
    setOtpMode(selectedMode);
    reset({ otpMode: selectedMode } as SendOtpSchema);
    setValue('otpMode', selectedMode);
    setSubmitMessage(null);
    setSubmitError(null);
    setPhoneError(null);
  };

  const onSubmit = (data: SendOtpSchema) => {
    setSubmitMessage(null);
    setSubmitError(null);
    setPhoneError(null);

    sendLoginOtpMutation
      .mutateAsync(data)
      .then((response) => {
        setSubmitMessage(response.message || 'OTP sent successfully.');
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('sendLoginOtp', error));
      });
  };

  const onInvalid = (formErrors: typeof errors) => {
    setPhoneError(
      'fullPhoneNumber' in formErrors ? (formErrors.fullPhoneNumber?.message ?? null) : null
    );
  };

  const handleGoogleLogin = () => {
    requestAuthCode({
      onSuccess: () => {},
      onError: (message) => setSubmitError(message),
    });
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 mx-auto w-full max-w-5xl duration-500 md:min-h-[60vh]">
      <h1 className="text-foreground mb-4 text-center text-3xl font-bold md:mb-10 md:text-4xl">
        Send OTP
      </h1>

      <div className="flex flex-col items-stretch justify-center gap-0 md:flex-row">
        {/* Left Side: Form */}
        <div className="w-full flex-1 md:pr-12">
          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            noValidate
            className="space-y-4 md:space-y-6"
          >
            <div className="space-y-3">
              <Label className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase md:text-[0.65rem]">
                Contact Method
              </Label>
              <Tabs value={otpMode} onValueChange={(v) => onModeChange(v)} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="email" className="gap-2">
                    <Mail size={16} />
                    Email
                  </TabsTrigger>
                  <TabsTrigger value="phone" className="gap-2">
                    <Smartphone size={16} />
                    Phone Number
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {otpMode === 'email' ? (
              <Input
                label="Email"
                type="email"
                {...register('email' as const)}
                placeholder="john@example.com"
                error={emailError}
                showIcon
              />
            ) : (
              <Controller
                name="fullPhoneNumber"
                control={control}
                render={({ field }) => (
                  <PhoneInput
                    label="Phone Number"
                    value={field.value || ''}
                    onChange={(phone, meta) => {
                      setPhoneError(null);
                      field.onChange(phone, meta);
                    }}
                    error={phoneError || phoneFieldError || undefined}
                    required
                  />
                )}
              />
            )}

            {submitMessage && (
              <p className="text-sm font-medium text-emerald-600" role="status">
                {submitMessage}
              </p>
            )}
            {submitError && (
              <p className="text-destructive text-sm font-medium" role="alert">
                {submitError}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={sendLoginOtpMutation.isPending}>
              {sendLoginOtpMutation.isPending ? 'Sending...' : 'Send OTP'}
            </Button>
          </form>
        </div>

        {/* Middle: Vertical Divider */}
        <div className="hidden flex-col items-center px-8 md:flex">
          <div className="bg-border w-px flex-1" />
          <span className="text-muted-foreground rotate-180 py-8 text-[10px] font-bold tracking-widest uppercase [writing-mode:vertical-lr]">
            Or continue with
          </span>
          <div className="bg-border w-px flex-1" />
        </div>

        {/* Right Side: Action Buttons */}
        <div className="flex w-full flex-1 flex-col justify-center space-y-4 md:pl-12">
          <Button
            variant="outline"
            className="flex w-full items-center gap-4"
            onClick={() => navigate('/auth?method=login')}
            type="button"
          >
            <LogIn className="text-primary size-6" />
            Back to Sign in
          </Button>

          {isGoogleConfigured ? (
            <Button
              type="button"
              variant="outline"
              className="flex w-full items-center gap-4"
              onClick={handleGoogleLogin}
              disabled={!isGoogleReady}
            >
              <svg className="size-6" viewBox="0 0 24 24">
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
              Continue with Google
            </Button>
          ) : null}

          <div className="pt-8 text-center">
            <p className="text-muted-foreground text-sm">
              Need an account?{' '}
              <Link to="/auth?method=register" className="text-primary font-bold hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
