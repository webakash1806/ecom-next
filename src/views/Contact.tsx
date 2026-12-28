'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

const contactImage = '/assets/contact.jpeg';
import { Button } from '@/components/ui/button';
import { CaptchaInput } from '@/components/ui/captcha-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import { Textarea } from '@/components/ui/textarea';
import { EMAIL_REGEX, normalizeEmail, normalizeEmailInput } from '@/helpers/contact.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { getFullPhoneNumberError } from '@/helpers/phone.helpers';
import { useCreateGuestSupportTicketMutation } from '@/hooks/useSupport.hooks';

const DEFAULT_SUPPORT_CATEGORY = 'GENERAL' as const;
const CAPTCHA_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_LENGTH = 6;

const createCaptchaCode = (): string =>
  Array.from(
    { length: CAPTCHA_LENGTH },
    () => CAPTCHA_CHARACTERS[Math.floor(Math.random() * CAPTCHA_CHARACTERS.length)]
  ).join('');

const Contact = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [captchaCode, setCaptchaCode] = useState(() => createCaptchaCode());
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (notice && noticeRef.current) {
      noticeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [notice]);
  const createGuestSupportTicketMutation = useCreateGuestSupportTicketMutation();

  const refreshCaptcha = () => {
    setCaptchaCode(createCaptchaCode());
    setCaptchaInput('');
    setCaptchaError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setNotice(null);
    setCaptchaError(null);
    setPhoneError(null);

    const normalizedName = name.trim();
    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = phone.trim();
    const normalizedSubject = subject.trim();
    const normalizedMessage = message.trim();
    const normalizedCaptcha = captchaInput.trim().toUpperCase();

    if (
      !normalizedName ||
      !normalizedEmail ||
      !normalizedPhone ||
      !normalizedSubject ||
      !normalizedMessage
    ) {
      if (!normalizedPhone) {
        setPhoneError('Phone number is required.');
      } else {
        setPhoneError(getFullPhoneNumberError(normalizedPhone, 'Phone number'));
      }
      setNotice({
        tone: 'error',
        message: 'Please fill in all fields before sending your message.',
      });

      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setNotice({
        tone: 'error',
        message: 'Enter a valid email address.',
      });

      return;
    }

    const phoneError = getFullPhoneNumberError(normalizedPhone, 'Phone number');
    if (phoneError) {
      setPhoneError(phoneError);
      setNotice({
        tone: 'error',
        message: phoneError,
      });

      return;
    }

    if (!normalizedCaptcha) {
      setCaptchaError('Please enter the captcha code.');
      setNotice({
        tone: 'error',
        message: 'Please complete captcha verification before sending your message.',
      });

      return;
    }

    if (normalizedCaptcha !== captchaCode) {
      setCaptchaError('Invalid captcha code. Please try again.');
      setNotice({
        tone: 'error',
        message: 'Captcha did not match. Please try again.',
      });

      refreshCaptcha();
      return;
    }

    try {
      const ticket = await createGuestSupportTicketMutation.mutateAsync({
        name: normalizedName,
        email: normalizedEmail,
        phone: normalizedPhone,
        subject: normalizedSubject,
        category: DEFAULT_SUPPORT_CATEGORY,
        message: normalizedMessage,
      });

      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      setPhoneError(null);
      refreshCaptcha();
      setNotice({
        tone: 'success',
        message: `Message sent successfully. Ticket #${ticket.id} has been created.`,
      });
    } catch (error) {
      setNotice({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  return (
    <section className="bg-[#f2f4f8] px-4 py-7 md:px-8 md:py-10">
      <div className="mx-auto w-full max-w-[1220px]">
        <div className="mt-6 grid gap-2 lg:grid-cols-2">
          <div className="flex items-center justify-center">
            <img
              src={contactImage}
              alt="Contact support"
              className="h-auto w-full max-w-[800px] object-contain"
              loading="lazy"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
            <h1 className="text-center text-xl font-semibold text-slate-900 md:text-2xl">
              Send us a message
            </h1>

            {notice ? (
              <div ref={noticeRef}>
                <p
                  className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
                    notice.tone === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {notice.message}
                </p>
              </div>
            ) : null}

            <form className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
              <Input
                name="name"
                label="Your name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                disabled={createGuestSupportTicketMutation.isPending}
              />
              <Input
                name="email"
                label="Email address"
                type="email"
                placeholder="Enter email address"
                value={email}
                onChange={(event) => setEmail(normalizeEmailInput(event.target.value))}
                required
                disabled={createGuestSupportTicketMutation.isPending}
              />
              <div className="sm:col-span-1">
                <PhoneInput
                  label="Your phone"
                  value={phone}
                  onChange={(nextPhone) => {
                    setPhone(nextPhone);
                    if (phoneError) {
                      setPhoneError(null);
                    }
                  }}
                  placeholder="Contact number"
                  error={phoneError || undefined}
                  required
                  disabled={createGuestSupportTicketMutation.isPending}
                />
                <input type="hidden" name="phone" value={phone} />
              </div>
              <Input
                name="subject"
                label="Subject"
                type="text"
                placeholder="Short title"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                required
                disabled={createGuestSupportTicketMutation.isPending}
              />

              <div className="space-y-1.5 sm:col-span-2">
                <Label
                  htmlFor="contact-message"
                  className="text-muted-foreground text-xs font-semibold sm:text-[0.8rem]"
                >
                  Message
                </Label>
                <Textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  required
                  disabled={createGuestSupportTicketMutation.isPending}
                />
              </div>

              <div className="sm:col-span-2">
                <CaptchaInput
                  label="Security Verification"
                  code={captchaCode}
                  value={captchaInput}
                  onChange={(value) => {
                    setCaptchaInput(value.toUpperCase());
                    if (captchaError) {
                      setCaptchaError(null);
                    }
                  }}
                  onRefresh={refreshCaptcha}
                  error={captchaError ?? undefined}
                  disabled={createGuestSupportTicketMutation.isPending}
                  inputId="contact-captcha"
                />
              </div>

              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createGuestSupportTicketMutation.isPending}
                >
                  {createGuestSupportTicketMutation.isPending ? 'Sending...' : 'Send'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
