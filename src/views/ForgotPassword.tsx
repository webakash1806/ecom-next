'use client';

import AuthLayout from '@/components/auth/AuthLayout';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';

const ForgotPassword = () => {
  return (
    <AuthLayout showShowcase fullScreen>
      <ForgotPasswordForm />
    </AuthLayout>
  );
};

export default ForgotPassword;
