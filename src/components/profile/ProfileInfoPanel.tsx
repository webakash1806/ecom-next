import React from 'react';

import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import type { AuthUser } from '@/helpers/auth.helpers';

import { AvatarGraphic, PanelShell } from './ProfileFormControls';
import { AUTH_LABEL_CLASSNAME } from './profile.constants';
import type { FieldErrors, PhoneFieldMeta, ProfileFormState } from './profile.types';
import { buildFullPhoneNumber } from './profile.utils';

interface ProfileInfoPanelProps {
  formState: ProfileFormState;
  fieldErrors: FieldErrors;
  user: AuthUser | null;
  displayName: string;
  emailIsInvalid: boolean;
  profileNotice?: { tone: 'success' | 'error'; message: string } | null;
  isProfileSaving: boolean;
  isLogoutPending: boolean;
  isDeleteAccountPending: boolean;
  emailChangeOtp: string;
  phoneChangeOtp: string;
  isEmailChangeOtpSent: boolean;
  isPhoneChangeOtpSent: boolean;
  isSendingEmailChangeOtp: boolean;
  isSendingPhoneChangeOtp: boolean;
  isVerifyingEmailChangeOtp: boolean;
  isVerifyingPhoneChangeOtp: boolean;
  onFieldChange: (field: keyof ProfileFormState, value: string) => void;
  onPhoneChange: (fullPhoneNumber: string, meta: PhoneFieldMeta) => void;
  onEmailChangeOtpChange: (value: string) => void;
  onPhoneChangeOtpChange: (value: string) => void;
  onSendEmailChangeOtp: () => void;
  onSendPhoneChangeOtp: () => void;
  onVerifyEmailChangeOtp: () => void;
  onVerifyPhoneChangeOtp: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

const ProfileInfoPanel: React.FC<ProfileInfoPanelProps> = ({
  formState,
  fieldErrors,
  user,
  displayName,
  emailIsInvalid,
  profileNotice,
  isProfileSaving,
  isLogoutPending,
  isDeleteAccountPending,
  emailChangeOtp,
  phoneChangeOtp,
  isEmailChangeOtpSent,
  isPhoneChangeOtpSent,
  isSendingEmailChangeOtp,
  isSendingPhoneChangeOtp,
  isVerifyingEmailChangeOtp,
  isVerifyingPhoneChangeOtp,
  onFieldChange,
  onPhoneChange,
  onEmailChangeOtpChange,
  onPhoneChangeOtpChange,
  onSendEmailChangeOtp,
  onSendPhoneChangeOtp,
  onVerifyEmailChangeOtp,
  onVerifyPhoneChangeOtp,
  onLogout,
  onDeleteAccount,
  onSubmit,
}) => {
  const noticeRef = React.useRef<HTMLParagraphElement>(null);

  React.useEffect(() => {
    if (profileNotice && noticeRef.current) {
      noticeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [profileNotice]);

  return (
    <PanelShell title="">
      <div className="mx-auto w-full max-w-[860px]">
        <AvatarGraphic />
        <h2 className="mt-3 text-center text-[1.3rem] font-semibold text-[#2f343d] sm:text-[1.45rem] md:text-[1.7rem]">
          {displayName}
        </h2>

        <form className="mt-5 sm:mt-6" onSubmit={onSubmit}>
          {profileNotice && (
            <p
              ref={noticeRef}
              className={`mb-5 rounded-[8px] border px-3 py-2 text-[0.84rem] font-medium ${
                profileNotice.tone === 'success'
                  ? 'border-[#b9e7c8] bg-[#eefbf2] text-[#166534]'
                  : 'border-[#f2c2c6] bg-[#fff5f5] text-[#b42318]'
              }`}
            >
              {profileNotice.message}
            </p>
          )}

          <div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:gap-x-4 sm:gap-y-4 lg:grid-cols-2">
            <Input
              label="First Name"
              value={formState.firstName}
              onChange={(event) => onFieldChange('firstName', event.target.value)}
              placeholder="First name"
              autoComplete="given-name"
              error={fieldErrors.firstName}
              labelClassName={AUTH_LABEL_CLASSNAME}
            />

            <Input
              label="Last Name"
              value={formState.lastName}
              onChange={(event) => onFieldChange('lastName', event.target.value)}
              placeholder="Last name"
              autoComplete="family-name"
              error={fieldErrors.lastName}
              labelClassName={AUTH_LABEL_CLASSNAME}
            />

            <div className="space-y-2">
              <PhoneInput
                label="Phone Number"
                value={buildFullPhoneNumber(formState.countryCode, formState.phoneNumber)}
                onChange={onPhoneChange}
                placeholder="Enter phone number with country code"
                error={fieldErrors.phoneNumber}
                labelClassName={`!${AUTH_LABEL_CLASSNAME.replace(/ /g, ' !')}`}
              />
              <div className="-mt-1 flex items-center gap-2">
                <Button
                  type="button"
                  className="py-2"
                  variant="outline"
                  onClick={onSendPhoneChangeOtp}
                  disabled={isSendingPhoneChangeOtp}
                >
                  {isSendingPhoneChangeOtp
                    ? 'Sending...'
                    : isPhoneChangeOtpSent
                      ? 'Resend OTP'
                      : 'Send OTP'}
                </Button>
                {isPhoneChangeOtpSent ? (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <Input
                        value={phoneChangeOtp}
                        onChange={(event) => onPhoneChangeOtpChange(event.target.value)}
                        placeholder="Enter phone OTP"
                        className="max-w-[220px]"
                      />
                      <Button
                        type="button"
                        className="py-2"
                        onClick={onVerifyPhoneChangeOtp}
                        disabled={isVerifyingPhoneChangeOtp}
                      >
                        {isVerifyingPhoneChangeOtp ? 'Verifying...' : 'Verify'}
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
              <Input
                label="Email"
                value={formState.email}
                onChange={(event) => onFieldChange('email', event.target.value)}
                placeholder="Email"
                type="email"
                autoComplete="email"
                error={fieldErrors.email}
                suffix={
                  user?.isEmailVerified === false || emailIsInvalid ? (
                    <AlertTriangle size={18} className="text-[#ff5f63]" />
                  ) : (
                    <CheckCircle2 size={18} className="text-[#22c55e]" />
                  )
                }
                labelClassName={AUTH_LABEL_CLASSNAME}
              />
              <div className="-mt-1 flex items-center gap-2">
                <Button
                  type="button"
                  className="py-2"
                  variant="outline"
                  onClick={onSendEmailChangeOtp}
                  disabled={isSendingEmailChangeOtp}
                >
                  {isSendingEmailChangeOtp
                    ? 'Sending...'
                    : isEmailChangeOtpSent
                      ? 'Resend OTP'
                      : 'Send OTP'}
                </Button>
                {isEmailChangeOtpSent ? (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <Input
                        value={emailChangeOtp}
                        onChange={(event) => onEmailChangeOtpChange(event.target.value)}
                        placeholder="Enter email OTP"
                        className="max-w-[220px]"
                      />
                      <Button
                        type="button"
                        onClick={onVerifyEmailChangeOtp}
                        className="py-2"
                        disabled={isVerifyingEmailChangeOtp}
                      >
                        {isVerifyingEmailChangeOtp ? 'Verifying...' : 'Verify'}
                      </Button>
                    </div>
                    <p className="text-muted-foreground text-xs font-medium">
                      Not recieving code? Contact : +91 7009902737
                    </p>
                  </div>
                ) : null}
              </div>
            </div>

            <Input
              label="New Password"
              value={formState.newPassword}
              onChange={(event) => onFieldChange('newPassword', event.target.value)}
              placeholder="Minimum 8 characters long"
              error={fieldErrors.newPassword}
              type="password"
              autoComplete="new-password"
              labelClassName={AUTH_LABEL_CLASSNAME}
            />

            <Input
              label="Confirm Password"
              value={formState.confirmPassword}
              onChange={(event) => onFieldChange('confirmPassword', event.target.value)}
              placeholder="Minimum 8 characters long"
              error={fieldErrors.confirmPassword}
              type="password"
              autoComplete="new-password"
              labelClassName={AUTH_LABEL_CLASSNAME}
            />
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            {user && (
              <Button
                type="button"
                variant="outline"
                className="py-2"
                onClick={onLogout}
                disabled={isLogoutPending || isDeleteAccountPending || isProfileSaving}
              >
                {isLogoutPending ? 'Logging out...' : 'Logout'}
              </Button>
            )}
            {user && (
              <Button
                type="button"
                variant="destructive"
                className="py-2"
                onClick={onDeleteAccount}
                disabled={isDeleteAccountPending || isProfileSaving || isLogoutPending}
              >
                {isDeleteAccountPending ? 'Deleting...' : 'Delete Account'}
              </Button>
            )}
            <Button
              className="py-2"
              type="submit"
              disabled={isProfileSaving || isDeleteAccountPending || isLogoutPending}
            >
              {isProfileSaving ? 'Updating...' : 'Update'}
            </Button>
          </div>
        </form>
      </div>
    </PanelShell>
  );
};

export default ProfileInfoPanel;
