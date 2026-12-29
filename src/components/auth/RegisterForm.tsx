import { zodResolver } from '@hookform/resolvers/zod';

import { Suspense, lazy, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';

import { Lock, Mail, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getAuthErrorMessage } from '@/helpers/error.helpers';
import { useRegisterMutation } from '@/hooks/useAuth.hooks';
import { type RegisterSchema, registerSchema } from '@/schemas/auth.schema';

interface RegisterFormProps {
  onToggleForm: () => void;
  onRequireVerification: () => void;
}

const PhoneInput = lazy(() =>
  import('@/components/ui/phone-input').then((module) => ({ default: module.PhoneInput }))
);

const PhoneInputFallback = () => (
  <div className="h-[82px] w-full animate-pulse rounded-lg border border-slate-200 bg-slate-100" />
);

export const RegisterForm = ({ onToggleForm, onRequireVerification }: RegisterFormProps) => {
  const registerMutation = useRegisterMutation();
  const isRegisterPending = registerMutation.isPending;
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<RegisterSchema>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      fullPhoneNumber: '',
      userType: 'endUser',
      password: '',
    },
  });

  const [submitError, setSubmitError] = useState<string | null>(null);

  const onSubmit = (data: RegisterSchema) => {
    setSubmitError(null);
    setPhoneError(null);

    registerMutation
      .mutateAsync(data)
      .then(() => {
        onRequireVerification();
      })
      .catch((error) => {
        setSubmitError(getAuthErrorMessage('register', error));
      });
  };

  const onInvalid = (formErrors: typeof errors) => {
    setPhoneError(formErrors.fullPhoneNumber?.message ?? null);
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 w-full duration-500">
      <div className="mb-4 pt-2 lg:pt-0">
        <h1 className="text-foreground text-xl font-semibold tracking-tight sm:text-2xl md:text-3xl">
          Create Account
        </h1>
        <p className="text-muted-foreground mt-1 text-sm leading-relaxed font-medium sm:text-base">
          Join us today to manage all your printing needs seamlessly.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        className="space-y-1.5 md:space-y-2"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-3">
          <Input
            label="First Name"
            {...register('firstName')}
            placeholder="John"
            error={errors.firstName?.message}
            startIcon={<User className="h-4 w-4" />}
            showIcon
            labelClassName="text-muted-foreground/80 font-semibold text-xs"
          />
          <Input
            label="Last Name"
            {...register('lastName')}
            placeholder="Doe"
            error={errors.lastName?.message}
            startIcon={<User className="h-4 w-4" />}
            showIcon
            labelClassName="text-muted-foreground/80 font-semibold text-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:gap-3.5">
          <Suspense fallback={<PhoneInputFallback />}>
            <Controller
              name="fullPhoneNumber"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  label="Phone Number"
                  value={field.value}
                  onChange={(phone, meta) => {
                    setPhoneError(null);
                    field.onChange(phone, meta);
                  }}
                  error={phoneError || errors.fullPhoneNumber?.message}
                  className="text-base font-medium"
                  labelClassName="!text-muted-foreground/80 !font-semibold !text-xs"
                />
              )}
            />
          </Suspense>
          <Input
            label="Email"
            type="email"
            {...register('email')}
            placeholder="john@example.com"
            error={errors.email?.message}
            startIcon={<Mail className="h-4 w-4" />}
            showIcon
            labelClassName="text-muted-foreground/80 font-semibold text-xs"
          />
        </div>

        <div className="grid grid-cols-1 items-end gap-3 md:gap-3.5">
          <div className="space-y-1">
            <Label className="text-muted-foreground text-xs font-semibold sm:text-[0.8rem]">
              User Type
            </Label>
            <Select
              onValueChange={(value) => setValue('userType', value as RegisterSchema['userType'])}
            >
              <SelectTrigger className="border-border/80 bg-muted/20 rounded-lg">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="endUser">End User</SelectItem>
                <SelectItem value="serviceEngineer">Service Engineer</SelectItem>
                <SelectItem value="dealer">Dealer</SelectItem>
                <SelectItem value="distributor">Distributor</SelectItem>
              </SelectContent>
            </Select>
            {errors.userType && (
              <p className="text-destructive mt-1 text-xs font-semibold">
                {errors.userType.message}
              </p>
            )}
          </div>
          <Input
            label="Password"
            type="password"
            {...register('password')}
            placeholder="********"
            error={errors.password?.message}
            startIcon={<Lock className="h-4 w-4" />}
            showIcon
            labelClassName="text-muted-foreground/80 font-semibold text-xs"
          />
        </div>

        <Button type="submit" className="w-full" disabled={isRegisterPending}>
          {isRegisterPending ? 'Creating account...' : 'Create Account'}
        </Button>

        {submitError && (
          <p className="text-destructive text-sm font-medium" role="alert">
            {submitError}
          </p>
        )}

        <div className="pt-4 text-center">
          <p className="text-muted-foreground text-sm">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onToggleForm}
              className="text-primary font-bold hover:underline"
            >
              Sign in
            </button>
          </p>
        </div>

        <p className="text-muted-foreground text-center text-[10px] leading-relaxed sm:text-[11px]">
          By creating an account or logging in, you agree with our{' '}
          <Link to="/terms-of-service/" className="font-medium underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy-policy/" className="font-medium underline">
            Privacy Policy
          </Link>
        </p>
      </form>
    </div>
  );
};
