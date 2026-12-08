import { useEffect, useState } from 'react';

import { CheckCircle2, Mail, Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import {
  type AuthUser,
  getAuthenticatedUser,
  getMissingAccountDetails,
  getUserFullPhoneNumber,
  setAuthenticatedUser,
} from '@/helpers/auth.helpers';
import {
  EMAIL_REGEX,
  getFullPhoneNumberError,
  normalizeEmail,
  normalizeEmailInput,
} from '@/helpers/contact.helpers';
import { getAuthErrorMessage, handleApiError } from '@/helpers/error.helpers';
import {
  useResendEmailVerificationOtpMutation,
  useResendPhoneVerificationOtpMutation,
  useSendChangeEmailOtpMutation,
  useSendChangePhoneOtpMutation,
  useVerifyChangeEmailMutation,
  useVerifyChangePhoneMutation,
  useVerifyEmailOtpMutation,
  useVerifyPhoneOtpMutation,
} from '@/hooks/useAuth.hooks';
import { useUpdateMyDetailsMutation } from '@/hooks/useUser.hooks';
import { useAppDispatch } from '@/store/hooks';
import { setUser } from '@/store/slices/authSlice';

interface VerificationFormProps {
  user: AuthUser;
  initialMessage?: string | null;
}

export const VerificationForm = ({ user, initialMessage = null }: VerificationFormProps) => {
  const dispatch = useAppDispatch();
  const [submitMessage, setSubmitMessage] = useState<string | null>(initialMessage);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailOtpError, setEmailOtpError] = useState<string | null>(null);
  const [phoneOtpError, setPhoneOtpError] = useState<string | null>(null);
  const missing = getMissingAccountDetails(user);
  const isAccountIncomplete = missing.name || missing.email || missing.phone;
  // A missing email/phone can only be added through the change-contact flow, so open it.
  const [isEditingContact, setIsEditingContact] = useState(missing.email || missing.phone);
  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nextEmail, setNextEmail] = useState(normalizeEmail(user.email));
  const [nextPhone, setNextPhone] = useState(getUserFullPhoneNumber(user));
  const [changeEmailOtp, setChangeEmailOtp] = useState('');
  const [changePhoneOtp, setChangePhoneOtp] = useState('');
  const [emailChangeOtpSent, setEmailChangeOtpSent] = useState(false);
  const [phoneChangeOtpSent, setPhoneChangeOtpSent] = useState(false);
  const [phoneChangeError, setPhoneChangeError] = useState<string | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(user.isEmailVerified === true);
  const [isPhoneVerified, setIsPhoneVerified] = useState(user.isPhoneVerified === true);

  const verifyEmailMutation = useVerifyEmailOtpMutation();
  const verifyPhoneMutation = useVerifyPhoneOtpMutation();
  const resendEmailMutation = useResendEmailVerificationOtpMutation();
  const resendPhoneMutation = useResendPhoneVerificationOtpMutation();
  const sendChangeEmailOtpMutation = useSendChangeEmailOtpMutation();
  const verifyChangeEmailMutation = useVerifyChangeEmailMutation();
  const sendChangePhoneOtpMutation = useSendChangePhoneOtpMutation();
  const verifyChangePhoneMutation = useVerifyChangePhoneMutation();
  const updateMyDetailsMutation = useUpdateMyDetailsMutation();

  const verificationContact = {
    email: normalizeEmail(user.email),
    phone: getUserFullPhoneNumber(user),
  };

  useEffect(() => {
    setIsEmailVerified(user.isEmailVerified === true);
  }, [user.isEmailVerified]);

  useEffect(() => {
    setIsPhoneVerified(user.isPhoneVerified === true);
  }, [user.isPhoneVerified]);

  useEffect(() => {
    setSubmitMessage(initialMessage);
  }, [initialMessage]);

  const persistVerificationState = (updates: Partial<AuthUser>) => {
    const currentUser = getAuthenticatedUser() ?? user;
    const nextUser = {
      ...currentUser,
      ...updates,
    };

    setAuthenticatedUser(nextUser);
    dispatch(setUser(nextUser));
  };

  const parseOtp = (otp: string, field: 'email' | 'phone') => {
    const trimmedOtp = otp.trim();

    if (!/^\d{6}$/.test(trimmedOtp)) {
      if (field === 'email') {
        setEmailOtpError('Enter a valid 6-digit OTP');
      } else {
        setPhoneOtpError('Enter a valid 6-digit OTP');
      }
      return null;
    }

    if (field === 'email') {
      setEmailOtpError(null);
    } else {
      setPhoneOtpError(null);
    }

    return Number(trimmedOtp);
  };

  const setVerificationSuccessMessage = (
    nextEmailVerified: boolean,
    nextPhoneVerified: boolean
  ) => {
    if (nextEmailVerified && nextPhoneVerified) {
      setSubmitMessage('Account verified successfully. Redirecting...');
      return;
    }

    if (nextEmailVerified) {
      setSubmitMessage('Email verified successfully. Verify your phone number to continue.');
      return;
    }

    if (nextPhoneVerified) {
      setSubmitMessage('Phone number verified successfully. Verify your email to continue.');
    }
  };

  const handleVerifyEmail = () => {
    setSubmitError(null);
    const otp = parseOtp(emailOtp, 'email');

    if (!otp) {
      return;
    }

    verifyEmailMutation
      .mutateAsync(otp)
      .then(() => {
        setIsEmailVerified(true);
        setEmailOtp('');
        persistVerificationState({ isEmailVerified: true });
        setVerificationSuccessMessage(true, isPhoneVerified);
      })
      .catch((error) => {
        setEmailOtpError(getAuthErrorMessage('verifyEmail', error));
      });
  };

  const handleVerifyPhone = () => {
    setSubmitError(null);
    const otp = parseOtp(phoneOtp, 'phone');

    if (!otp) {
      return;
    }

    verifyPhoneMutation
      .mutateAsync(otp)
      .then(() => {
        setIsPhoneVerified(true);
        setPhoneOtp('');
        persistVerificationState({ isPhoneVerified: true });
        setVerificationSuccessMessage(isEmailVerified, true);
      })
      .catch((error) => {
        setPhoneOtpError(getAuthErrorMessage('verifyPhone', error));
      });
  };

  const handleResendEmailOtp = () => {
    setSubmitError(null);

    resendEmailMutation
      .mutateAsync(undefined)
      .then((response) => {
        setSubmitMessage(response.message);
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('resendEmailVerificationOtp', error));
      });
  };

  const handleResendPhoneOtp = () => {
    setSubmitError(null);

    resendPhoneMutation
      .mutateAsync(undefined)
      .then((response) => {
        setSubmitMessage(response.message);
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('resendPhoneVerificationOtp', error));
      });
  };

  const handleSaveName = () => {
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    if (!trimmedFirst || !trimmedLast) {
      setNameError('Enter your first and last name.');
      return;
    }
    setNameError(null);

    // The mutation's onQueryStarted stores the returned user, which re-renders this step.
    updateMyDetailsMutation
      .mutateAsync({ firstName: trimmedFirst, lastName: trimmedLast })
      .then(() => setSubmitMessage('Name saved.'))
      .catch((error) => setNameError(handleApiError(error).message));
  };

  const handleChangeContact = () => {
    setSubmitError(null);
    setSubmitMessage(null);
    setIsEditingContact((current) => !current);
  };

  const handleSendChangeEmailOtp = () => {
    setSubmitError(null);
    const trimmedEmail = normalizeEmail(nextEmail);
    if (!trimmedEmail) {
      setSubmitError('Enter a valid email address.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setSubmitError('Enter a valid email address.');
      return;
    }

    sendChangeEmailOtpMutation
      .mutateAsync({ email: trimmedEmail })
      .then((response) => {
        setEmailChangeOtpSent(true);
        setSubmitMessage(response.message || 'OTP sent to your new email.');
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('sendChangeEmailOtp', error));
      });
  };

  const handleVerifyChangeEmail = () => {
    setSubmitError(null);
    const otp = changeEmailOtp.trim();
    if (!/^\d{6}$/.test(otp)) {
      setSubmitError('Enter a valid 6-digit email OTP.');
      return;
    }

    verifyChangeEmailMutation
      .mutateAsync({
        email: normalizeEmail(nextEmail),
        otp: Number(otp),
      })
      .then((response) => {
        persistVerificationState({
          ...response.user,
          isEmailVerified: true,
        });
        setIsEmailVerified(true);
        setChangeEmailOtp('');
        setSubmitMessage('Email updated and verified successfully.');
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('verifyChangeEmail', error));
      });
  };

  const handleSendChangePhoneOtp = () => {
    setSubmitError(null);
    const trimmedPhone = nextPhone.trim();

    const phoneError = getFullPhoneNumberError(trimmedPhone);
    if (phoneError) {
      setPhoneChangeError(phoneError);
      setSubmitError(phoneError);
      return;
    }

    setPhoneChangeError(null);
    sendChangePhoneOtpMutation
      .mutateAsync({ fullPhoneNumber: trimmedPhone })
      .then((response) => {
        setPhoneChangeOtpSent(true);
        setSubmitMessage(response.message || 'OTP sent to your new phone number.');
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('sendChangePhoneOtp', error));
      });
  };

  const handleVerifyChangePhone = () => {
    setSubmitError(null);
    const phoneError = getFullPhoneNumberError(nextPhone);
    if (phoneError) {
      setPhoneChangeError(phoneError);
      setSubmitError(phoneError);
      return;
    }
    setPhoneChangeError(null);

    const otp = changePhoneOtp.trim();
    if (!/^\d{6}$/.test(otp)) {
      setSubmitError('Enter a valid 6-digit phone OTP.');
      return;
    }

    verifyChangePhoneMutation
      .mutateAsync({
        fullPhoneNumber: nextPhone.trim(),
        otp: Number(otp),
      })
      .then((response) => {
        persistVerificationState({
          ...response.user,
          isPhoneVerified: true,
        });
        setIsPhoneVerified(true);
        setChangePhoneOtp('');
        setSubmitMessage('Phone number updated and verified successfully.');
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('verifyChangePhone', error));
      });
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 w-full duration-500">
      <div className="mb-3 pt-1 lg:pt-0">
        <h1 className="text-foreground text-xl font-semibold tracking-tight sm:text-2xl md:text-3xl">
          {isAccountIncomplete ? 'Complete Your Account' : 'Verify Account'}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm font-medium">
          {isAccountIncomplete
            ? 'Add the missing details below to continue.'
            : 'Complete verification for '}
          {!isAccountIncomplete && (
            <>
              <span className="text-primary font-semibold">{verificationContact.email}</span>
              {' & '}
              <span className="text-primary font-semibold">{verificationContact.phone}</span>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={handleChangeContact}
          disabled={
            sendChangeEmailOtpMutation.isPending ||
            verifyChangeEmailMutation.isPending ||
            sendChangePhoneOtpMutation.isPending ||
            verifyChangePhoneMutation.isPending
          }
          className="text-primary mt-2 text-xs font-semibold hover:underline disabled:opacity-50"
        >
          {sendChangeEmailOtpMutation.isPending ||
          verifyChangeEmailMutation.isPending ||
          sendChangePhoneOtpMutation.isPending ||
          verifyChangePhoneMutation.isPending
            ? 'Please wait...'
            : 'Wrong email or phone? Change details'}
        </button>
      </div>

      {missing.name ? (
        <div className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="First Name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              placeholder="First name"
              autoComplete="given-name"
            />
            <Input
              label="Last Name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              placeholder="Last name"
              autoComplete="family-name"
            />
          </div>
          {nameError && <p className="text-destructive text-xs font-semibold">{nameError}</p>}
          <Button
            type="button"
            onClick={handleSaveName}
            disabled={updateMyDetailsMutation.isPending}
          >
            {updateMyDetailsMutation.isPending ? 'Saving...' : 'Save Name'}
          </Button>
        </div>
      ) : null}

      {isEditingContact ? (
        <div className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="space-y-2">
            <Input
              label="New Email"
              value={nextEmail}
              onChange={(event) => setNextEmail(normalizeEmailInput(event.target.value))}
              placeholder="Enter new email"
              type="email"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleSendChangeEmailOtp}
                disabled={sendChangeEmailOtpMutation.isPending}
              >
                {sendChangeEmailOtpMutation.isPending ? 'Sending...' : 'Send Email OTP'}
              </Button>
              {emailChangeOtpSent ? (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <Input
                      value={changeEmailOtp}
                      onChange={(event) => setChangeEmailOtp(event.target.value)}
                      placeholder="Email OTP"
                    />
                    <Button
                      type="button"
                      onClick={handleVerifyChangeEmail}
                      disabled={verifyChangeEmailMutation.isPending}
                    >
                      {verifyChangeEmailMutation.isPending ? 'Verifying...' : 'Verify Email'}
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs font-medium">
                    Not recieving code? Contact : +91 7009902737
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <PhoneInput
              label="New Phone"
              value={nextPhone}
              onChange={(phone) => {
                setNextPhone(phone);
                if (phoneChangeError) {
                  setPhoneChangeError(null);
                }
              }}
              placeholder="Enter phone number with country code"
              error={phoneChangeError || undefined}
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleSendChangePhoneOtp}
                disabled={sendChangePhoneOtpMutation.isPending}
              >
                {sendChangePhoneOtpMutation.isPending ? 'Sending...' : 'Send Phone OTP'}
              </Button>
              {phoneChangeOtpSent ? (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <Input
                      value={changePhoneOtp}
                      onChange={(event) => setChangePhoneOtp(event.target.value)}
                      placeholder="Phone OTP"
                    />
                    <Button
                      type="button"
                      onClick={handleVerifyChangePhone}
                      disabled={verifyChangePhoneMutation.isPending}
                    >
                      {verifyChangePhoneMutation.isPending ? 'Verifying...' : 'Verify Phone'}
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs font-medium">
                    Not recieving code? Contact : +91 7009902737
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {/* No email/phone yet means there is nothing to send a code to; it is added above. */}
        {!missing.email && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Mail className="text-primary/70 size-4" />
              <span className="text-foreground/70 text-sm font-semibold">Email Code</span>
              {isEmailVerified && (
                <span className="ml-auto flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                  <CheckCircle2 className="size-3.5" />
                  Verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="0  0  0  0  0  0"
                value={emailOtp}
                onChange={(event) => {
                  setEmailOtp(event.target.value);
                  if (emailOtpError) {
                    setEmailOtpError(null);
                  }
                }}
                error={emailOtpError || undefined}
                disabled={isEmailVerified}
              />
              <Button
                type="button"
                onClick={handleVerifyEmail}
                disabled={isEmailVerified || verifyEmailMutation.isPending}
                className="min-w-[80px] shrink-0"
              >
                {verifyEmailMutation.isPending ? '...' : 'Verify'}
              </Button>
            </div>
            <p className="text-muted-foreground text-xs font-medium">
              Not recieving code? Contact : +91 7009902737
            </p>
            <button
              type="button"
              onClick={handleResendEmailOtp}
              disabled={isEmailVerified || resendEmailMutation.isPending}
              className="text-primary/70 hover:text-primary flex items-center gap-1.5 pl-0.5 text-[11px] font-medium transition-colors disabled:opacity-40"
            >
              <Mail className="size-3" />
              {resendEmailMutation.isPending ? 'Sending...' : 'Resend email code'}
            </button>
          </div>
        )}

        {!missing.phone && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Phone className="text-primary/70 size-4" />
              <span className="text-foreground/70 text-sm font-semibold">Phone Code</span>
              {isPhoneVerified && (
                <span className="ml-auto flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                  <CheckCircle2 className="size-3.5" />
                  Verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="0  0  0  0  0  0"
                value={phoneOtp}
                onChange={(event) => {
                  setPhoneOtp(event.target.value);
                  if (phoneOtpError) {
                    setPhoneOtpError(null);
                  }
                }}
                error={phoneOtpError || undefined}
                disabled={isPhoneVerified}
              />
              <Button
                type="button"
                onClick={handleVerifyPhone}
                disabled={isPhoneVerified || verifyPhoneMutation.isPending}
                className="min-w-[80px] shrink-0"
              >
                {verifyPhoneMutation.isPending ? '...' : 'Verify'}
              </Button>
            </div>
            <p className="text-muted-foreground text-xs font-medium">
              Not recieving code? Contact : +91 7009902737
            </p>
            <button
              type="button"
              onClick={handleResendPhoneOtp}
              disabled={isPhoneVerified || resendPhoneMutation.isPending}
              className="text-primary/70 hover:text-primary flex items-center gap-1.5 pl-0.5 text-[11px] font-medium transition-colors disabled:opacity-40"
            >
              <Phone className="size-3" />
              {resendPhoneMutation.isPending ? 'Sending...' : 'Resend phone code'}
            </button>
          </div>
        )}
      </div>

      {submitError && (
        <p className="bg-destructive/5 border-destructive/15 text-destructive mt-4 rounded-xl border p-2.5 text-center text-xs font-semibold">
          {submitError}
        </p>
      )}

      {submitMessage && (
        <p className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-medium text-emerald-600">
          {submitMessage}
        </p>
      )}

      <p className="text-muted-foreground mt-6 text-center text-[11px] italic opacity-60">
        If you don&apos;t have a recent OTP yet, use the resend buttons above.
      </p>
    </div>
  );
};
