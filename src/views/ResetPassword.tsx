'use client';

import AuthLayout from '@/components/auth/AuthLayout';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';

const ResetPassword = () => {
  return (
    <AuthLayout showShowcase fullScreen>
      <ResetPasswordForm />
    </AuthLayout>
  );
};

export default ResetPassword;
