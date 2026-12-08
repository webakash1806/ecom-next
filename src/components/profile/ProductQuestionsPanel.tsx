import React from 'react';
import { Link } from 'react-router-dom';

import { MessageSquareText } from 'lucide-react';

import { PanelShell } from '@/components/profile/ProfileFormControls';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/helpers/error.helpers';
import { useMyProductQuestionsQuery } from '@/hooks/useProductQuestions.hooks';
import type { ProductQuestionStatus } from '@/types/productQuestions.types';

const getStatusClassName = (status: ProductQuestionStatus): string => {
  switch (status) {
    case 'approved':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'rejected':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
};

const toLabel = (value: string): string => {
  return value.charAt(0).toUpperCase() + value.slice(1);
};

interface ProductQuestionsPanelProps {
  isAuthenticated: boolean;
}

const ProductQuestionsPanel: React.FC<ProductQuestionsPanelProps> = ({ isAuthenticated }) => {
  const questionsQuery = useMyProductQuestionsQuery({}, isAuthenticated);
  const questions = questionsQuery.data?.results ?? [];
  const errorMessage = questionsQuery.error ? handleApiError(questionsQuery.error).message : null;

  return (
    <PanelShell title="My Questions">
      {!isAuthenticated ? (
        <div className="rounded-[10px] border border-rose-200 bg-rose-50 px-3.5 py-3 text-[0.88rem] font-medium text-rose-700">
          Please sign in to review your product questions.
        </div>
      ) : null}

      {isAuthenticated && questionsQuery.isLoading ? (
        <div className="rounded-[10px] border border-[#e6edf4] bg-white px-4 py-6 text-sm text-[#677384]">
          Loading your questions...
        </div>
      ) : null}

      {isAuthenticated && errorMessage ? (
        <div className="rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
          <p>{errorMessage}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              void questionsQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {isAuthenticated && !questionsQuery.isLoading && !errorMessage && questions.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#dbe5ee] bg-[#fafcff] px-4 py-8 text-center">
          <MessageSquareText className="mx-auto h-8 w-8 text-[#7b8ba1]" />
          <h3 className="mt-3 text-[1rem] font-semibold text-[#2f343d]">No questions yet</h3>
          <p className="mt-1 text-[0.9rem] text-[#7e8795]">
            Ask from any product page and the full thread will appear here.
          </p>
        </div>
      ) : null}

      {isAuthenticated && !questionsQuery.isLoading && !errorMessage && questions.length > 0 ? (
        <div className="space-y-4">
          {questions.map((question) => (
            <article
              key={question.id}
              className="rounded-[10px] border border-[#e6edf4] bg-white px-4 py-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  {question.product ? (
                    <Link
                      to={`/product/${question.product.slug}`}
                      className="text-[0.95rem] font-semibold text-[#1f5f99] hover:underline"
                    >
                      {question.product.name}
                    </Link>
                  ) : (
                    <p className="text-[0.95rem] font-semibold text-[#303642]">Unknown product</p>
                  )}
                  <p className="mt-1 text-xs text-[#7e8795]">
                    Asked on {new Date(question.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClassName(question.status)}`}
                >
                  {toLabel(question.status)}
                </span>
              </div>

              <div className="mt-4 rounded-[10px] border border-[#eef3f8] bg-[#fafcff] px-3.5 py-3">
                <p className="text-xs font-semibold tracking-wide text-[#6f8096] uppercase">
                  Your question
                </p>
                <p className="mt-1 text-[0.92rem] leading-6 text-[#344256]">{question.content}</p>
              </div>

              {question.answer ? (
                <div className="mt-3 rounded-[10px] border border-[#dce8f6] bg-[#f5f9ff] px-3.5 py-3">
                  <p className="text-xs font-semibold tracking-wide text-[#35618f] uppercase">
                    Admin answer
                  </p>
                  <p className="mt-1 text-[0.92rem] leading-6 text-[#344256]">
                    {question.answer.content}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-[0.88rem] text-[#7e8795]">
                  Team Printer Point has not answered yet.
                </p>
              )}
            </article>
          ))}
        </div>
      ) : null}
    </PanelShell>
  );
};

export default ProductQuestionsPanel;
