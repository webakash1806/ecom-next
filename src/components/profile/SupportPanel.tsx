import React from 'react';
import { Link } from 'react-router-dom';

import { Loader2, MessageCircle, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EMAIL_REGEX, normalizeEmail, normalizeEmailInput } from '@/helpers/contact.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { getFullPhoneNumberError } from '@/helpers/phone.helpers';
import { getPolicyPagePath } from '@/helpers/policy.helpers';
import { useMyOrdersQuery } from '@/hooks/useOrders.hooks';
import {
  useCreateSupportTicketMutation,
  useMySupportTicketByIdQuery,
  useMySupportTicketsQuery,
} from '@/hooks/useSupport.hooks';
import type { AuthUser } from '@/types/auth.types';
import type { LoggedInSupportType, SupportTicketStatus } from '@/types/support.types';

import { NoticeBanner, PanelShell } from './ProfileFormControls';
import type { PhoneFieldMeta } from './profile.types';
import { buildFullPhoneNumber, splitFullPhoneNumber } from './profile.utils';

const PAGE_SIZE = 10;
const COMMENT_MAX_LENGTH = 1000;
const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const SUPPORT_TYPE_OPTIONS: Array<{ value: LoggedInSupportType; label: string }> = [
  { value: 'REQUEST_CANCELLATION', label: 'Request Cancellation' },
  { value: 'RETURN_REPLACEMENT', label: 'Return / Replacement' },
  { value: 'TECHNICAL_INSTALLATION', label: 'Technical / Installation Support' },
  { value: 'SHIPMENT_LOGISTIC', label: 'Shipment / Logistic' },
];

const ISSUE_TYPE_OPTIONS_BY_SUPPORT_TYPE: Record<LoggedInSupportType, string[]> = {
  REQUEST_CANCELLATION: [
    'Order Created by Mistake',
    'Item(s) Would Not Arrive on Time',
    'Shipping Cost Too High',
    'Item Price Too High',
    'Found Cheaper Somewhere Else',
    'Need to Change Shipping Address',
    'Need to Change Billing Address',
    'Reason Not Mentioned',
  ],
  RETURN_REPLACEMENT: [
    'Received a broken/damaged item',
    'Item received is beyond expiry date',
    'Quality of the product not as expected',
    'Received wrong item',
    'Part(s) are missing from the package',
    'Item was missing from the package',
    'Reason Not Mentioned',
  ],
  SHIPMENT_LOGISTIC: [
    'Delay in Delivery',
    'Courier Website Showing Delivered',
    'Status is Not Changing from 5 Days',
    'Want to Accept Order but Courier Status is Returned',
    'Hold Order Delivery',
    'Need to Change Shipping Address',
    'Reason Not Mentioned',
  ],
  TECHNICAL_INSTALLATION: [],
};

const formatLabel = (value: string): string =>
  value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());

const getStatusClasses = (status: SupportTicketStatus): string => {
  switch (status) {
    case 'RESOLVED':
      return 'border-[#b9e7c8] bg-[#eefbf2] text-[#166534]';
    case 'IN_PROGRESS':
      return 'border-[#d7e5f5] bg-[#f5f9ff] text-[#24548b]';
    default:
      return 'border-[#f5d7b9] bg-[#fff7ed] text-[#b45309]';
  }
};

const formatDate = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return DATE_FORMATTER.format(parsed);
};

const getIssueTypeLabel = (supportType: LoggedInSupportType): string => {
  switch (supportType) {
    case 'REQUEST_CANCELLATION':
      return 'Reason for Cancellation';
    case 'RETURN_REPLACEMENT':
      return 'Reason for Return / Replacement';
    case 'TECHNICAL_INSTALLATION':
      return 'Technical Support Reason';
    case 'SHIPMENT_LOGISTIC':
      return 'Shipment / Logistic Issue';
    default:
      return 'Issue Type';
  }
};

const getPolicyForSupportType = (
  supportType: LoggedInSupportType
): { label: string; path: string } => {
  switch (supportType) {
    case 'REQUEST_CANCELLATION':
      return {
        label: 'Order Cancellation Policy',
        path: getPolicyPagePath('order-cancellation-policy'),
      };
    case 'RETURN_REPLACEMENT':
      return { label: 'Return Policy', path: getPolicyPagePath('return-policy') };
    case 'SHIPMENT_LOGISTIC':
      return { label: 'Shipping Policy', path: '/shipping-policy' };
    case 'TECHNICAL_INSTALLATION':
      return { label: 'Terms & Conditions', path: '/terms-of-service' };
    default:
      return {
        label: 'Order Cancellation Policy',
        path: getPolicyPagePath('order-cancellation-policy'),
      };
  }
};

interface SupportPanelProps {
  user: AuthUser | null;
  profileEmail: string;
  profileCountryCode: string;
  profilePhoneNumber: string;
}

const SupportPanel: React.FC<SupportPanelProps> = ({
  user,
  profileEmail,
  profileCountryCode,
  profilePhoneNumber,
}) => {
  const isAuthenticated = Boolean(user);

  const [page, setPage] = React.useState(1);
  const [selectedTicketId, setSelectedTicketId] = React.useState<number | null>(null);
  const [email, setEmail] = React.useState('');
  const [countryCode, setCountryCode] = React.useState('+91');
  const [phone, setPhone] = React.useState('');
  const [orderId, setOrderId] = React.useState('');
  // The buyer picks one of their own orders instead of typing an order number.
  // 100 is the API's page cap: the most recent orders, which is what tickets are about.
  const myOrdersQuery = useMyOrdersQuery({ page: 1, limit: 100 }, isAuthenticated);
  const myOrders = myOrdersQuery.data?.results ?? [];
  const [supportType, setSupportType] = React.useState<LoggedInSupportType>('REQUEST_CANCELLATION');
  const [issueType, setIssueType] = React.useState('');
  const [comment, setComment] = React.useState('');
  const [consent, setConsent] = React.useState(false);
  const [phoneError, setPhoneError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const noticeRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (notice && noticeRef.current) {
      noticeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [notice]);

  React.useEffect(() => {
    const nextEmail =
      normalizeEmail(profileEmail) ||
      (typeof user?.email === 'string' ? normalizeEmail(user.email) : '');
    const nextCountryCode =
      profileCountryCode.trim() ||
      (typeof user?.countryCode === 'string' && user.countryCode.trim()
        ? user.countryCode.trim()
        : '+91');
    const nextPhone =
      profilePhoneNumber.trim() ||
      (user?.phoneNumber !== undefined && user?.phoneNumber !== null
        ? String(user.phoneNumber).trim()
        : '');

    setEmail(nextEmail);
    setCountryCode(nextCountryCode);
    setPhone(nextPhone);
  }, [
    profileCountryCode,
    profileEmail,
    profilePhoneNumber,
    user?.countryCode,
    user?.email,
    user?.phoneNumber,
  ]);

  const handlePhoneChange = (fullPhoneNumber: string, meta: PhoneFieldMeta) => {
    const nextPhoneState = splitFullPhoneNumber(fullPhoneNumber, meta.country?.dialCode);
    setCountryCode(nextPhoneState.countryCode);
    setPhone(nextPhoneState.phoneNumber);
  };

  const ticketsQuery = useMySupportTicketsQuery({ page, limit: PAGE_SIZE }, isAuthenticated);
  const ticketDetailQuery = useMySupportTicketByIdQuery(
    selectedTicketId ?? undefined,
    isAuthenticated && Boolean(selectedTicketId)
  );
  const createTicketMutation = useCreateSupportTicketMutation();
  const supportPolicy = getPolicyForSupportType(supportType);
  const issueTypeOptions = ISSUE_TYPE_OPTIONS_BY_SUPPORT_TYPE[supportType];

  const tickets = React.useMemo(
    () => ticketsQuery.data?.results ?? [],
    [ticketsQuery.data?.results]
  );
  const totalResults = ticketsQuery.data?.totalResults ?? 0;
  const totalPages = ticketsQuery.data
    ? Math.max(1, Math.ceil(ticketsQuery.data.totalResults / ticketsQuery.data.limit))
    : 1;
  const selectedTicket = ticketDetailQuery.data ?? null;

  React.useEffect(() => {
    if (tickets.length === 0) {
      setSelectedTicketId(null);
      return;
    }

    setSelectedTicketId((currentTicketId) => {
      if (currentTicketId && tickets.some((ticket) => ticket.id === currentTicketId)) {
        return currentTicketId;
      }

      return tickets[0].id;
    });
  }, [tickets]);

  React.useEffect(() => {
    if (supportType === 'TECHNICAL_INSTALLATION') {
      setIssueType('');
      return;
    }

    setIssueType((current) => (issueTypeOptions.includes(current) ? current : ''));
  }, [issueTypeOptions, supportType]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    setPhoneError(null);
    const normalizedOrderId = orderId.trim().replace(/^#/, '');
    const normalizedEmail = normalizeEmail(email);
    const fullPhoneNumber = buildFullPhoneNumber(countryCode, phone);

    if (!normalizedEmail) {
      setNotice({
        tone: 'error',
        message: 'Email is required.',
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

    if (!countryCode.trim()) {
      setNotice({
        tone: 'error',
        message: 'Country code is required.',
      });
      return;
    }

    const phoneError = getFullPhoneNumberError(fullPhoneNumber, 'Mobile phone number');
    if (phoneError) {
      setPhoneError(phoneError);
      setNotice({
        tone: 'error',
        message: phoneError,
      });
      return;
    }

    if (!normalizedOrderId) {
      setNotice({
        tone: 'error',
        message: 'Select the order this ticket is about.',
      });
      return;
    }

    if (!issueType.trim()) {
      setNotice({
        tone: 'error',
        message: `${getIssueTypeLabel(supportType)} is required.`,
      });
      return;
    }

    if (!comment.trim()) {
      setNotice({
        tone: 'error',
        message: 'Comment is required.',
      });
      return;
    }

    if (!consent) {
      setNotice({
        tone: 'error',
        message: `Please accept the ${supportPolicy.label}.`,
      });
      return;
    }

    try {
      const createdTicket = await createTicketMutation.mutateAsync({
        email: normalizedEmail,
        countryCode: countryCode.trim(),
        phone: phone.trim(),
        orderId: normalizedOrderId,
        supportType,
        issueType: issueType.trim(),
        comment: comment.trim(),
        consent: true,
      });

      setOrderId('');
      setSupportType('REQUEST_CANCELLATION');
      setIssueType('');
      setComment('');
      setConsent(false);
      setPhoneError(null);
      setPage(1);
      setSelectedTicketId(createdTicket.id);
      setNotice({
        tone: 'success',
        message: `Ticket #${createdTicket.id} created successfully.`,
      });
      void ticketsQuery.refetch();
    } catch (error) {
      setNotice({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  return (
    <PanelShell title="Support Ticket">
      <section className="space-y-5">
        {!isAuthenticated ? (
          <NoticeBanner tone="error" message="Please sign in to manage support tickets." />
        ) : (
          <>
            {notice ? (
              <div ref={noticeRef}>
                <NoticeBanner {...notice} />
              </div>
            ) : null}

            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-[12px] border border-[#e6edf4] bg-white p-4"
            >
              <div>
                <h2 className="text-[1rem] font-semibold text-[#2f343d]">
                  Having any issues with your Order? Fill out this form!
                </h2>
                <p className="mt-1 text-[0.88rem] text-[#7e8795]">
                  We are here to help if you need technical support, cancellation, return, or
                  replacement assistance.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  type="email"
                  label="Email"
                  required
                  value={email}
                  onChange={(event) => setEmail(normalizeEmailInput(event.target.value))}
                  placeholder="name@example.com"
                  disabled={createTicketMutation.isPending}
                />

                <PhoneInput
                  label="Mobile Phone Number"
                  required
                  value={buildFullPhoneNumber(countryCode, phone)}
                  onChange={(fullPhoneNumber, meta) => {
                    handlePhoneChange(fullPhoneNumber, meta);
                    if (phoneError) {
                      setPhoneError(null);
                    }
                  }}
                  placeholder="Enter phone number with country code"
                  error={phoneError || undefined}
                  disabled={createTicketMutation.isPending}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-muted-foreground/80 text-xs font-semibold">
                    Order ID *
                  </label>
                  <Select
                    value={orderId}
                    onValueChange={setOrderId}
                    disabled={
                      createTicketMutation.isPending || myOrdersQuery.isLoading || !myOrders.length
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          myOrdersQuery.isLoading
                            ? 'Loading your orders...'
                            : myOrders.length
                              ? 'Select an order'
                              : 'No orders found'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {myOrders.map((order) => (
                        <SelectItem key={order.id} value={order.orderNumber}>
                          #{order.orderNumber.replace(/^#/, '')} ·{' '}
                          {DATE_FORMATTER.format(new Date(order.createdAt))} · ₹
                          {Number(order.total).toLocaleString('en-IN')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!myOrdersQuery.isLoading && !myOrders.length ? (
                    <p className="text-[0.8rem] text-[#5f6b7c]">
                      A ticket is raised against one of your orders.{' '}
                      <Link
                        to="/profile?tab=orders"
                        className="text-[#24548b] underline underline-offset-2"
                      >
                        View your orders
                      </Link>
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground/80 text-xs font-semibold">
                    Support Type *
                  </label>
                  <Select
                    value={supportType}
                    onValueChange={(value) => setSupportType(value as LoggedInSupportType)}
                  >
                    <SelectTrigger className="h-11 rounded-xl border-[#d6deea] bg-[#f9fbfd]">
                      <SelectValue placeholder="Choose support type" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORT_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {supportType === 'TECHNICAL_INSTALLATION' ? (
                <div className="space-y-1.5">
                  <Input
                    type="text"
                    label={getIssueTypeLabel(supportType)}
                    required
                    value={issueType}
                    onChange={(event) => setIssueType(event.target.value)}
                    placeholder="Describe your technical issue"
                    disabled={createTicketMutation.isPending}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-muted-foreground/80 text-xs font-semibold">
                    {getIssueTypeLabel(supportType)} *
                  </label>
                  <Select value={issueType || undefined} onValueChange={setIssueType}>
                    <SelectTrigger className="h-11 rounded-xl border-[#d6deea] bg-[#f9fbfd]">
                      <SelectValue placeholder={`Choose ${getIssueTypeLabel(supportType)}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {issueTypeOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-muted-foreground/80 text-xs font-semibold">
                  Add a comment *
                </label>
                <Textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  maxLength={COMMENT_MAX_LENGTH}
                  placeholder="Tell us more details"
                  disabled={createTicketMutation.isPending}
                  className="min-h-[120px] resize-y rounded-xl border-[#d6deea] bg-[#f9fbfd]"
                />
                <p className="text-right text-[0.78rem] text-[#7e8795]">
                  {comment.length} of {COMMENT_MAX_LENGTH} max characters
                </p>
              </div>

              <div className="space-y-2">
                <label className="flex items-start gap-2 text-[0.88rem] text-[#2f343d]">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#c5d2e1]"
                  />
                  <span>I accept the {supportPolicy.label}</span>
                </label>
                <p className="text-[0.8rem] text-[#5f6b7c]">
                  <Link
                    to={supportPolicy.path}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#24548b] underline underline-offset-2"
                  >
                    Click here to Read {supportPolicy.label}
                  </Link>
                </p>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={createTicketMutation.isPending}>
                  {createTicketMutation.isPending ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.9rem] text-[#7e8795]">
                {totalResults === 1 ? '1 ticket found' : `${totalResults} tickets found`}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void ticketsQuery.refetch();
                  if (selectedTicketId) {
                    void ticketDetailQuery.refetch();
                  }
                }}
              >
                <RefreshCw size={14} />
                Refresh
              </Button>
            </div>

            {ticketsQuery.error ? (
              <NoticeBanner tone="error" message={handleApiError(ticketsQuery.error).message} />
            ) : null}

            {ticketsQuery.isLoading ? (
              <div className="flex min-h-[180px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
                <Loader2 size={18} className="mr-2 animate-spin" />
                Loading tickets...
              </div>
            ) : tickets.length > 0 ? (
              <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
                <div className="space-y-3">
                  {tickets.map((ticket) => {
                    const isSelected = ticket.id === selectedTicketId;

                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        onClick={() => setSelectedTicketId(ticket.id)}
                        className={`w-full rounded-[12px] border p-4 text-left transition ${
                          isSelected
                            ? 'border-[#1f5f9f] bg-[#f5f9ff] shadow-sm'
                            : 'border-[#e6edf4] bg-white hover:border-[#c9d6e5]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-[0.95rem] font-semibold text-[#303642]">
                              #{ticket.id} {ticket.subject}
                            </h3>
                            <p className="mt-1 text-[0.82rem] text-[#7e8795]">
                              {formatLabel(ticket.category)} | {formatDate(ticket.createdAt)}
                            </p>
                          </div>
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(ticket.status)}`}
                          >
                            {formatLabel(ticket.status)}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                  {totalPages > 1 ? (
                    <div className="flex items-center justify-between rounded-[12px] border border-[#e6edf4] bg-white px-3 py-3">
                      <span className="text-[0.85rem] text-[#5f6b7c]">
                        Page {page} of {totalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={page <= 1}
                          onClick={() => setPage((current) => Math.max(1, current - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={page >= totalPages}
                          onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-4 rounded-[12px] border border-[#e6edf4] bg-white p-4">
                  {selectedTicketId ? (
                    ticketDetailQuery.isLoading ? (
                      <div className="flex min-h-[180px] items-center justify-center text-[#657084]">
                        <Loader2 size={18} className="mr-2 animate-spin" />
                        Loading ticket details...
                      </div>
                    ) : ticketDetailQuery.error ? (
                      <NoticeBanner
                        tone="error"
                        message={handleApiError(ticketDetailQuery.error).message}
                      />
                    ) : selectedTicket ? (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf1f7] pb-4">
                          <div>
                            <h2 className="text-[1.05rem] font-semibold text-[#2f343d]">
                              #{selectedTicket.id} {selectedTicket.subject}
                            </h2>
                            <p className="mt-1 text-[0.86rem] text-[#7e8795]">
                              {formatLabel(selectedTicket.category)} | Created{' '}
                              {formatDate(selectedTicket.createdAt)}
                            </p>
                          </div>
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(selectedTicket.status)}`}
                          >
                            {formatLabel(selectedTicket.status)}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {selectedTicket.messages.map((ticketMessage) => {
                            const isAdminMessage = ticketMessage.senderRole === 'ADMIN';

                            return (
                              <div
                                key={ticketMessage.id}
                                className={`rounded-[12px] border px-4 py-3 ${
                                  isAdminMessage
                                    ? 'border-[#d7e5f5] bg-[#f5f9ff]'
                                    : 'border-[#e6edf4] bg-[#f8fafc]'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[0.8rem] font-semibold tracking-[0.08em] text-[#6a7789] uppercase">
                                    {isAdminMessage ? 'Support Team' : 'You'}
                                  </p>
                                  <span className="text-[0.78rem] text-[#7e8795]">
                                    {formatDate(ticketMessage.createdAt)}
                                  </span>
                                </div>
                                <p className="mt-2 text-[0.92rem] leading-6 whitespace-pre-wrap text-[#2f343d]">
                                  {ticketMessage.message}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    ) : null
                  ) : (
                    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 text-center">
                      <MessageCircle size={24} className="text-[#24548b]" />
                      <h3 className="mt-3 text-[1rem] font-semibold text-[#2f343d]">
                        Select a ticket
                      </h3>
                      <p className="mt-1 max-w-md text-[0.88rem] text-[#5f6b7c]">
                        Ticket messages and status updates will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-8 text-center">
                <h3 className="text-[1rem] font-semibold text-[#2f343d]">No support tickets yet</h3>
                <p className="mt-2 text-[0.9rem] text-[#5f6b7c]">
                  Create a ticket above and it will appear here.
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </PanelShell>
  );
};

export default SupportPanel;
