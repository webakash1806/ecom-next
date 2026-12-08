'use client';

import HomeLayout from '@/Layout/HomeLayout';
import AuthLayout from '@/components/auth/AuthLayout';
import { SendOtpForm } from '@/components/auth/SendOtpForm';

const SendOtp = () => {
  return (
    <HomeLayout>
      <AuthLayout>
        <SendOtpForm />
      </AuthLayout>
    </HomeLayout>
  );
};

export default SendOtp;
