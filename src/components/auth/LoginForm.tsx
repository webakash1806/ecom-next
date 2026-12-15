import { zodResolver } from '@hookform/resolvers/zod';

import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FaApple, FaFacebook } from 'react-icons/fa6';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { KeyRound, Mail, Smartphone } from 'lucide-react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { CaptchaInput } from '@/components/ui/captcha-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildAuthSearch, needsAccountSetup, normalizeAuthReturnTo } from '@/helpers/auth.helpers';
import { EMAIL_REGEX, isValidFullPhoneNumber, normalizeEmail } from '@/helpers/contact.helpers';
import { getAuthErrorMessage } from '@/helpers/error.helpers';
import { useAppleAuth } from '@/hooks/useAppleAuth';
import { useLoginMutation, useSendLoginOtpMutation } from '@/hooks/useAuth.hooks';
import { useFacebookAuth } from '@/hooks/useFacebookAuth';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';
import { useLoginMethods } from '@/hooks/useLoginMethods';
import { cn } from '@/lib/utils';
import type { LoginSchema } from '@/schemas/auth.schema';
import type { AuthUser } from '@/types/auth.types';

const loginFormSchema = z
  .object({
    loginMode: z.enum(['password', 'otp']),
    identifier: z.string().min(1, 'Email or phone is required'),
    password: z.string().optional(),
    otp: z.string().optional(),
    captcha: z.string().min(1, 'Captcha is required'),
  })
  .superRefine((values, ctx) => {
    if (values.loginMode === 'password') {
      if (!values.password?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: 'Password is required',
        });
      }
      return;
    }

    const otpValue = values.otp?.trim();
    if (!otpValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['otp'],
        message: 'OTP is required',
      });
      return;
    }

    if (!/^\d{6}$/.test(otpValue)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['otp'],
        message: 'OTP must be 6 digits',
      });
    }
  });

type LoginFormValues = z.infer<typeof loginFormSchema>;

interface LoginFormProps {
  onToggleForm: () => void;
}

type LoginMode = 'password' | 'otp';
type PasswordReceiver = 'email' | 'phone';
type OtpReceiver = 'email' | 'phone';
const CAPTCHA_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_LENGTH = 6;

const PhoneInput = lazy(() =>
  import('@/components/ui/phone-input').then((module) => ({ default: module.PhoneInput }))
);

const createCaptchaCode = (): string =>
  Array.from(
    { length: CAPTCHA_LENGTH },
    () => CAPTCHA_CHARACTERS[Math.floor(Math.random() * CAPTCHA_CHARACTERS.length)]
  ).join('');

const formatCaptchaCode = (value: string) => value;

const PhoneInputFallback = () => (
  <div className="h-[82px] w-full animate-pulse rounded-lg border border-slate-200 bg-slate-100" />
);

export const LoginForm = ({ onToggleForm }: LoginFormProps) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loginMode, setLoginMode] = useState<LoginMode>('password');
  const [passwordReceiver, setPasswordReceiver] = useState<PasswordReceiver>('email');
  const [otpReceiver, setOtpReceiver] = useState<OtpReceiver>('email');
  const [otpSent, setOtpSent] = useState(false);
  const [otpStatusMessage, setOtpStatusMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [identifierPhoneError, setIdentifierPhoneError] = useState<string | null>(null);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const [isApplePending, setIsApplePending] = useState(false);
  const [isFacebookPending, setIsFacebookPending] = useState(false);
  const [captchaCode, setCaptchaCode] = useState(() => createCaptchaCode());
  const {
    isConfigured: isGoogleConfigured,
    isReady: isGoogleReady,
    initError: googleInitError,
    requestAuthCode,
  } = useGoogleAuth();
  const {
    isConfigured: isAppleConfigured,
    isReady: isAppleReady,
    initError: appleInitError,
    requestAuthCode: requestAppleAuthCode,
  } = useAppleAuth();
  const {
    isConfigured: isFacebookConfigured,
    isReady: isFacebookReady,
    initError: facebookInitError,
    requestAuthCode: requestFacebookAuthCode,
  } = useFacebookAuth();

  // Methods the admin switched off are hidden here and refused by the API.
  const loginMethods = useLoginMethods();
  const receiversFor = (mode: LoginMode): PasswordReceiver[] =>
    (['email', 'phone'] as const).filter((r) => loginMethods.methods[`${r}_${mode}`]);
  const otherMode: LoginMode = loginMode === 'password' ? 'otp' : 'password';
  const canToggleMode = receiversFor(otherMode).length > 0;
  const hasBasicLogin = receiversFor('password').length + receiversFor('otp').length > 0;
  const activeReceivers = receiversFor(loginMode);

  // The OTP/password toggle only when the other mode is on; the social buttons only when
  // they are on and have keys.
  const signInOptionCount =
    (canToggleMode ? 1 : 0) +
    [isGoogleConfigured, isAppleConfigured, isFacebookConfigured].filter(Boolean).length;
  const loginMutation = useLoginMutation();
  const sendOtpMutation = useSendLoginOtpMutation();
  const isPending = loginMutation.isPending;
  const isSendingOtp = sendOtpMutation.isPending;

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    clearErrors,
    getValues,
    control,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      loginMode: 'password',
      identifier: '',
      password: '',
      otp: '',
      captcha: '',
    },
  });
  const identifierRegistration = register('identifier');
  const captchaValue = useWatch({ control, name: 'captcha' });
  const returnTo = normalizeAuthReturnTo(searchParams.get('returnTo'));

  const refreshCaptcha = () => {
    setCaptchaCode(createCaptchaCode());
    setValue('captcha', '', { shouldValidate: false, shouldDirty: true });
  };

  const handleLoginSuccess = (user: AuthUser) => {
    if (needsAccountSetup(user)) {
      navigate(`/auth${buildAuthSearch('verify', { returnTo })}`, { replace: true });
      return;
    }

    navigate(returnTo, { replace: true });
  };

  const onSubmit = (data: LoginFormValues) => {
    const identifier =
      data.loginMode === 'password'
        ? passwordReceiver === 'email'
          ? normalizeEmail(data.identifier)
          : data.identifier.trim()
        : otpReceiver === 'email'
          ? normalizeEmail(data.identifier)
          : data.identifier.trim();
    setSubmitError(null);
    setOtpStatusMessage(null);
    setIdentifierPhoneError(null);

    if (data.loginMode === 'otp' && !otpSent) {
      setSubmitError('Please send OTP first.');
      return;
    }

    if (data.captcha.trim().toUpperCase() !== captchaCode) {
      setError('captcha', {
        type: 'manual',
        message: 'Invalid captcha code',
      });
      refreshCaptcha();
      return;
    }

    let payload: LoginSchema;

    if (data.loginMode === 'password') {
      if (passwordReceiver === 'email') {
        if (!EMAIL_REGEX.test(identifier)) {
          setError('identifier', {
            type: 'manual',
            message: 'Enter a valid email address',
          });
          setIdentifierPhoneError(null);
          return;
        }
        payload = {
          loginMode: 'email-password',
          email: identifier,
          password: data.password || '',
        };
      } else {
        if (!isValidFullPhoneNumber(identifier)) {
          setIdentifierPhoneError('Enter a valid phone number');
          setError('identifier', {
            type: 'manual',
            message: 'Enter a valid phone number',
          });
          return;
        }

        payload = {
          loginMode: 'phone-password',
          fullPhoneNumber: identifier,
          password: data.password || '',
        };
      }
    } else {
      if (otpReceiver === 'email') {
        if (!EMAIL_REGEX.test(identifier)) {
          setError('identifier', {
            type: 'manual',
            message: 'Enter a valid email address',
          });
          setIdentifierPhoneError(null);
          return;
        }
        payload = {
          loginMode: 'email-otp',
          email: identifier,
          otp: parseInt(data.otp || '', 10),
        };
      } else {
        if (!isValidFullPhoneNumber(identifier)) {
          setIdentifierPhoneError('Enter a valid phone number');
          setError('identifier', {
            type: 'manual',
            message: 'Enter a valid phone number',
          });
          return;
        }

        payload = {
          loginMode: 'phone-otp',
          fullPhoneNumber: identifier,
          otp: parseInt(data.otp || '', 10),
        };
      }
    }

    loginMutation
      .mutateAsync(payload)
      .then((response) => {
        handleLoginSuccess(response.user);
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('login', error));
        refreshCaptcha();
      });
  };

  const onInvalid = (formErrors: typeof errors) => {
    if (
      (loginMode === 'password' && passwordReceiver === 'phone') ||
      (loginMode === 'otp' && otpReceiver === 'phone')
    ) {
      setIdentifierPhoneError(formErrors.identifier?.message ?? 'Enter a valid phone number');
      return;
    }

    setIdentifierPhoneError(null);
  };

  const handleGoogleLogin = () => {
    setSubmitError(null);
    setOtpStatusMessage(null);
    setIsGooglePending(true);

    requestAuthCode({
      onSuccess: (code) => {
        loginMutation
          .mutateAsync({
            loginMode: 'google',
            googleCode: code,
          })
          .then((response) => {
            handleLoginSuccess(response.user);
          })
          .catch((error) => {
            setSubmitError(getAuthErrorMessage('login', error));
          })
          .finally(() => {
            setIsGooglePending(false);
          });
      },
      onError: (message) => {
        setSubmitError(message);
        setIsGooglePending(false);
      },
    });
  };

  const handleAppleLogin = () => {
    setSubmitError(null);
    setOtpStatusMessage(null);
    setIsApplePending(true);

    requestAppleAuthCode({
      onSuccess: (code) => {
        loginMutation
          .mutateAsync({
            loginMode: 'apple',
            appleCode: code,
          })
          .then((response) => {
            handleLoginSuccess(response.user);
          })
          .catch((error) => {
            setSubmitError(getAuthErrorMessage('login', error));
          })
          .finally(() => {
            setIsApplePending(false);
          });
      },
      onError: (message) => {
        setSubmitError(message);
        setIsApplePending(false);
      },
    });
  };

  const handleFacebookLogin = () => {
    setSubmitError(null);
    setOtpStatusMessage(null);
    setIsFacebookPending(true);

    requestFacebookAuthCode({
      onSuccess: (code) => {
        loginMutation
          .mutateAsync({
            loginMode: 'facebook',
            facebookCode: code,
          })
          .then((response) => {
            handleLoginSuccess(response.user);
          })
          .catch((error) => {
            setSubmitError(getAuthErrorMessage('login', error));
          })
          .finally(() => {
            setIsFacebookPending(false);
          });
      },
      onError: (message) => {
        setSubmitError(message);
        setIsFacebookPending(false);
      },
    });
  };

  const handleSendOtp = () => {
    const rawIdentifier = getValues('identifier');
    const identifier =
      otpReceiver === 'email' ? normalizeEmail(rawIdentifier) : rawIdentifier.trim();
    setSubmitError(null);
    setOtpStatusMessage(null);
    setIdentifierPhoneError(null);

    if (!identifier) {
      setError('identifier', {
        type: 'manual',
        message: otpReceiver === 'email' ? 'Email is required' : 'Phone number is required',
      });
      return;
    }

    if (otpReceiver === 'email' && !EMAIL_REGEX.test(identifier)) {
      setError('identifier', {
        type: 'manual',
        message: 'Enter a valid email address',
      });
      setIdentifierPhoneError(null);
      return;
    }

    if (otpReceiver === 'phone' && !isValidFullPhoneNumber(identifier)) {
      setIdentifierPhoneError('Enter a valid phone number');
      setError('identifier', {
        type: 'manual',
        message: 'Enter a valid phone number',
      });
      return;
    }

    sendOtpMutation
      .mutateAsync(
        otpReceiver === 'email'
          ? {
              otpMode: 'email',
              email: identifier,
            }
          : {
              otpMode: 'phone',
              fullPhoneNumber: identifier,
            }
      )
      .then((response) => {
        setOtpSent(true);
        clearErrors(['otp', 'captcha']);
        setOtpStatusMessage(
          response.message ||
            (otpReceiver === 'email'
              ? 'OTP sent to your email address.'
              : 'OTP sent to your phone number.')
        );
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('sendLoginOtp', error));
      });
  };

  const handleOtpReceiverChange = (receiver: OtpReceiver) => {
    setOtpReceiver(receiver);
    setOtpSent(false);
    setIdentifierPhoneError(null);
    setValue('identifier', '', { shouldValidate: false, shouldDirty: true });
    setValue('otp', '', { shouldValidate: false, shouldDirty: true });
    setValue('captcha', '', { shouldValidate: false, shouldDirty: true });
    clearErrors(['identifier', 'otp']);
    setSubmitError(null);
    setOtpStatusMessage(null);
  };

  const handlePasswordReceiverChange = (receiver: PasswordReceiver) => {
    setPasswordReceiver(receiver);
    setIdentifierPhoneError(null);
    setValue('identifier', '', { shouldValidate: false, shouldDirty: true });
    clearErrors(['identifier', 'password']);
    setSubmitError(null);
    setOtpStatusMessage(null);
  };

  const toggleLoginMode = () => {
    const nextMode: LoginMode = loginMode === 'password' ? 'otp' : 'password';
    setLoginMode(nextMode);
    setValue('loginMode', nextMode, { shouldValidate: false, shouldDirty: true });
    setValue('identifier', '', { shouldValidate: false, shouldDirty: true });
    setValue('password', '', { shouldValidate: false, shouldDirty: true });
    setValue('otp', '', { shouldValidate: false, shouldDirty: true });
    setValue('captcha', '', { shouldValidate: false, shouldDirty: true });
    setOtpSent(false);
    const firstReceiver = receiversFor(nextMode)[0] ?? 'email';
    if (nextMode === 'otp') {
      setOtpReceiver(firstReceiver);
    } else {
      setPasswordReceiver(firstReceiver);
    }
    clearErrors(['identifier', 'password', 'otp']);
    setSubmitError(null);
    setOtpStatusMessage(null);
    refreshCaptcha();
  };

  // Open on the admin's default method once it is known. Only once, so it never undoes a
  // switch the shopper already made.
  const appliedDefault = useRef(false);
  useEffect(() => {
    if (!loginMethods.isLoaded || appliedDefault.current) return;
    appliedDefault.current = true;
    const [receiver, mode] = loginMethods.defaultMethod.split('_') as [PasswordReceiver, LoginMode];
    setLoginMode(mode);
    setValue('loginMode', mode, { shouldValidate: false });
    if (mode === 'otp') setOtpReceiver(receiver);
    else setPasswordReceiver(receiver);
  }, [loginMethods.isLoaded, loginMethods.defaultMethod, setValue]);

  const handleReloadCaptcha = () => {
    refreshCaptcha();
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 w-full duration-500">
      <div className="mb-3 pt-1 lg:pt-0">
        <h1 className="text-foreground text-xl font-semibold tracking-tight sm:text-2xl md:text-3xl">
          {loginMode === 'password' ? 'Login' : 'OTP Login'}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm leading-relaxed font-medium sm:text-base">
          {loginMode === 'password'
            ? 'Welcome back! Log in to your account.'
            : 'Use OTP to securely access your account.'}
        </p>
      </div>

      {hasBasicLogin && (
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-3">
          <input type="hidden" {...register('loginMode')} />

          {loginMode === 'password' && (
            <div className="space-y-2">
              <Label className="text-muted-foreground/70 text-[0.65rem] font-bold tracking-[0.15em] uppercase">
                Sign in with
              </Label>
              <Tabs
                value={passwordReceiver}
                onValueChange={(v) => handlePasswordReceiverChange(v as PasswordReceiver)}
                className="w-full"
              >
                <TabsList
                  className={cn(
                    'bg-muted/40 grid h-9 w-full rounded-lg p-1 sm:h-10',
                    activeReceivers.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                  )}
                >
                  {activeReceivers.includes('email') && (
                    <TabsTrigger
                      value="email"
                      className="data-[state=active]:bg-background data-[state=active]:text-foreground gap-2 rounded text-[0.95rem] font-semibold transition-all data-[state=active]:shadow-sm"
                    >
                      <Mail size={16} />
                      Email
                    </TabsTrigger>
                  )}
                  {activeReceivers.includes('phone') && (
                    <TabsTrigger
                      value="phone"
                      className="data-[state=active]:bg-background data-[state=active]:text-foreground gap-2 rounded text-[0.95rem] font-semibold transition-all data-[state=active]:shadow-sm"
                    >
                      <Smartphone size={16} />
                      Phone Number
                    </TabsTrigger>
                  )}
                </TabsList>
              </Tabs>
            </div>
          )}

          {loginMode === 'otp' && (
            <div className="space-y-2">
              <Label className="text-muted-foreground/70 text-[0.65rem] font-bold tracking-[0.15em] uppercase">
                Receive OTP On
              </Label>
              <Tabs
                value={otpReceiver}
                onValueChange={(v) => handleOtpReceiverChange(v as OtpReceiver)}
                className="w-full"
              >
                <TabsList
                  className={cn(
                    'bg-muted/40 grid h-9 w-full rounded-lg p-1 sm:h-10',
                    activeReceivers.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                  )}
                >
                  {activeReceivers.includes('email') && (
                    <TabsTrigger
                      value="email"
                      className="data-[state=active]:bg-background data-[state=active]:text-foreground gap-2 rounded text-[0.95rem] font-semibold transition-all data-[state=active]:shadow-sm"
                    >
                      <Mail size={16} />
                      Email
                    </TabsTrigger>
                  )}
                  {activeReceivers.includes('phone') && (
                    <TabsTrigger
                      value="phone"
                      className="data-[state=active]:bg-background data-[state=active]:text-foreground gap-2 rounded text-[0.95rem] font-semibold transition-all data-[state=active]:shadow-sm"
                    >
                      <Smartphone size={16} />
                      Phone Number
                    </TabsTrigger>
                  )}
                </TabsList>
              </Tabs>
            </div>
          )}

          {(loginMode === 'otp' && otpReceiver === 'phone') ||
          (loginMode === 'password' && passwordReceiver === 'phone') ? (
            <Suspense fallback={<PhoneInputFallback />}>
              <Controller
                name="identifier"
                control={control}
                render={({ field }) => (
                  <PhoneInput
                    label="Phone Number"
                    required
                    value={field.value || ''}
                    onChange={(phone) => {
                      field.onChange(phone);
                      setIdentifierPhoneError(null);
                      if (loginMode === 'otp' && otpSent) {
                        setOtpSent(false);
                        setValue('otp', '', { shouldValidate: false, shouldDirty: true });
                        setValue('captcha', '', { shouldValidate: false, shouldDirty: true });
                        clearErrors(['otp', 'captcha']);
                        setSubmitError(null);
                        setOtpStatusMessage(null);
                      }
                    }}
                    placeholder="Enter phone number with country code"
                    error={identifierPhoneError || errors.identifier?.message}
                    labelClassName="text-muted-foreground/80 font-semibold text-xs"
                  />
                )}
              />
            </Suspense>
          ) : (
            <Input
              type="email"
              label="Email"
              required
              placeholder="Enter email"
              {...identifierRegistration}
              onChange={(event) => {
                identifierRegistration.onChange(event);
                if (loginMode === 'otp' && otpSent) {
                  setOtpSent(false);
                  setValue('otp', '', { shouldValidate: false, shouldDirty: true });
                  setValue('captcha', '', { shouldValidate: false, shouldDirty: true });
                  clearErrors(['otp', 'captcha']);
                  setSubmitError(null);
                  setOtpStatusMessage(null);
                }
              }}
              error={errors.identifier?.message}
              className=""
              labelClassName="text-muted-foreground/80 font-semibold text-xs"
            />
          )}

          {loginMode === 'otp' && (
            <Button
              type="button"
              onClick={handleSendOtp}
              disabled={isSendingOtp || isPending}
              className="w-full"
            >
              {isSendingOtp ? 'Sending OTP...' : otpSent ? 'Resend OTP' : 'Send OTP'}
            </Button>
          )}

          {loginMode === 'password' ? (
            <Input
              type="password"
              label="Password"
              required
              placeholder="Enter password"
              {...register('password')}
              error={errors.password?.message}
              className=""
              labelClassName="text-muted-foreground/80 font-semibold text-xs"
            />
          ) : otpSent ? (
            <div className="space-y-1.5">
              <Input
                label="Enter OTP"
                required
                placeholder="6-digit code"
                {...register('otp')}
                error={errors.otp?.message}
                className=""
                labelClassName="text-muted-foreground/80 font-semibold text-xs"
              />
              <p className="text-muted-foreground text-xs font-medium">
                Not recieving code? Contact : +91 7009902737
              </p>
            </div>
          ) : null}

          {loginMode === 'password' && (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1 sm:flex-nowrap">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="rememberMe"
                  className="text-primary focus:ring-primary/20 border-border/60 h-4 w-4 cursor-pointer rounded-[4px] transition-colors"
                  defaultChecked
                />
                <label
                  htmlFor="rememberMe"
                  className="text-muted-foreground/90 cursor-pointer text-sm font-medium whitespace-nowrap"
                >
                  Remember me
                </label>
              </div>
              <Link
                to="/forgot-password"
                title="Forgot password?"
                className="text-muted-foreground/80 hover:text-primary text-sm font-medium whitespace-nowrap transition-colors"
              >
                Forgot Password?
              </Link>
            </div>
          )}

          {(loginMode === 'password' || otpSent) && (
            <CaptchaInput
              code={formatCaptchaCode(captchaCode)}
              value={captchaValue}
              onChange={(value) =>
                setValue('captcha', value.toUpperCase(), {
                  shouldValidate: false,
                  shouldDirty: true,
                })
              }
              onRefresh={handleReloadCaptcha}
              error={errors.captcha?.message}
              inputId="login-captcha"
            />
          )}

          {(submitError || googleInitError || appleInitError || facebookInitError) && (
            <p
              className="text-destructive bg-destructive/10 border-destructive/20 rounded-xl border p-3 text-sm font-medium"
              role="alert"
            >
              {submitError || googleInitError || appleInitError || facebookInitError}
            </p>
          )}
          {otpStatusMessage && (
            <p
              className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-medium text-emerald-600"
              role="status"
            >
              {otpStatusMessage}
            </p>
          )}

          {(loginMode === 'password' || otpSent) && (
            <Button type="submit" disabled={isPending} className="mt-2 w-full">
              {isPending ? 'Logging In...' : 'Log In'}
            </Button>
          )}
        </form>
      )}

      {hasBasicLogin && signInOptionCount > 0 && (
        <div className="my-6 flex items-center gap-4">
          <div className="bg-border/40 h-px flex-1" />
          <span className="text-muted-foreground/60 text-[0.65rem] font-bold tracking-[0.15em] uppercase">
            Or login with
          </span>
          <div className="bg-border/40 h-px flex-1" />
        </div>
      )}

      <div
        className={cn(
          'grid grid-cols-1 gap-3',
          // Follows the buttons that are actually shown, so an unconfigured
          // provider leaves no quarter-width gap where its button used to be.
          signInOptionCount >= 2 && 'sm:grid-cols-2',
          signInOptionCount >= 4 && 'xl:grid-cols-4'
        )}
      >
        {!canToggleMode ? null : loginMode === 'password' ? (
          <Button
            variant="outline"
            className="flex w-full items-center gap-2"
            onClick={toggleLoginMode}
            type="button"
          >
            <Smartphone className="text-muted-foreground/80 size-5" />
            OTP Login
          </Button>
        ) : (
          <Button
            variant="outline"
            className="flex w-full items-center gap-2"
            onClick={toggleLoginMode}
            type="button"
          >
            <KeyRound className="text-muted-foreground/80 size-5" />
            Password Login
          </Button>
        )}

        {isGoogleConfigured ? (
          <Button
            type="button"
            variant="outline"
            className="flex w-full items-center gap-2"
            onClick={handleGoogleLogin}
            disabled={!isGoogleReady || isPending || isGooglePending}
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
            {isGooglePending ? 'Wait...' : 'Google'}
          </Button>
        ) : null}

        {isAppleConfigured ? (
          <Button
            type="button"
            variant="outline"
            className="flex w-full items-center gap-2"
            onClick={handleAppleLogin}
            disabled={!isAppleReady || isPending || isApplePending}
          >
            <FaApple className="size-5" />
            {isApplePending ? 'Wait...' : 'Apple'}
          </Button>
        ) : null}

        {isFacebookConfigured ? (
          <Button
            type="button"
            variant="outline"
            className="flex w-full items-center gap-2"
            onClick={handleFacebookLogin}
            disabled={!isFacebookReady || isPending || isFacebookPending}
          >
            <FaFacebook className="size-5 text-[#1877F2]" />
            {isFacebookPending ? 'Wait...' : 'Facebook'}
          </Button>
        ) : null}
      </div>

      <div className="pt-8 text-center">
        <p className="text-muted-foreground/80 text-[0.95rem] font-medium">
          Don't have an account?{' '}
          <button
            type="button"
            onClick={onToggleForm}
            className="text-primary hover:text-primary/80 font-bold transition-colors"
          >
            Signup
          </button>
        </p>
      </div>
    </div>
  );
};
