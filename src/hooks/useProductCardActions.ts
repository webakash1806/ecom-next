import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { handleApiError } from '@/helpers/error.helpers';
import { useAddCartItemMutation } from '@/hooks/useCart.hooks';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import { getAuthPath } from '@/helpers/auth.helpers';

type UseProductCardActionsParams = {
  isAddingToCart?: boolean;
  isBuyingNow?: boolean;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onCardClick?: () => void;
  productId?: number;
  productSlug?: string;
};

export const useProductCardActions = ({
  isAddingToCart,
  isBuyingNow,
  onAddToCart,
  onBuyNow,
  onCardClick,
  productId,
  productSlug,
}: UseProductCardActionsParams) => {
  const MESSAGE_HIDE_DELAY_MS = 5000;
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const addCartItemMutation = useAddCartItemMutation();
  const [cartActionError, setCartActionError] = useState<string | null>(null);
  const [cartActionSuccess, setCartActionSuccess] = useState<string | null>(null);
  const [statusCountdown, setStatusCountdown] = useState<number | null>(null);
  const hideTimeoutRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  const clearStatusTimers = () => {
    if (hideTimeoutRef.current !== null) {
      window.clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }

    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  const scheduleStatusHide = () => {
    clearStatusTimers();
    setStatusCountdown(MESSAGE_HIDE_DELAY_MS / 1000);

    countdownIntervalRef.current = window.setInterval(() => {
      setStatusCountdown((current) => {
        if (current === null) {
          return null;
        }

        if (current <= 1) {
          return null;
        }

        return current - 1;
      });
    }, 1000);

    hideTimeoutRef.current = window.setTimeout(() => {
      setCartActionError(null);
      setCartActionSuccess(null);
      setStatusCountdown(null);
      clearStatusTimers();
    }, MESSAGE_HIDE_DELAY_MS);
  };

  const canNavigateToProduct = Boolean(productSlug);
  const isInteractive = typeof onCardClick === 'function' || canNavigateToProduct;
  const internalActionPending = addCartItemMutation.isPending;
  const resolvedIsAddingToCart =
    isAddingToCart !== undefined ? isAddingToCart : internalActionPending;
  const resolvedIsBuyingNow = isBuyingNow !== undefined ? isBuyingNow : internalActionPending;

  const ensureAuthenticated = (): boolean => {
    if (user) {
      return true;
    }

    navigate(getAuthPath('login'));
    return false;
  };

  const handleAddToCartClick = async () => {
    if (typeof onAddToCart === 'function') {
      onAddToCart();
      return;
    }

    if (!productId || !ensureAuthenticated()) {
      return;
    }

    setCartActionError(null);
    setCartActionSuccess(null);
    try {
      await addCartItemMutation.mutateAsync({ productId, quantity: 1 });
      setCartActionSuccess('Added to the cart');
      scheduleStatusHide();
    } catch (error) {
      setCartActionSuccess(null);
      setCartActionError(handleApiError(error).message);
      scheduleStatusHide();
    }
  };

  const handleBuyNowClick = async () => {
    if (typeof onBuyNow === 'function') {
      onBuyNow();
      return;
    }

    if (!productId || !ensureAuthenticated()) {
      return;
    }

    setCartActionError(null);
    setCartActionSuccess(null);
    try {
      await addCartItemMutation.mutateAsync({ productId, quantity: 1 });
      navigate('/cart');
    } catch (error) {
      setCartActionSuccess(null);
      setCartActionError(handleApiError(error).message);
      scheduleStatusHide();
    }
  };

  const handleCardClick = () => {
    if (typeof onCardClick === 'function') {
      onCardClick();
      return;
    }

    if (productSlug) {
      navigate(`/product/${productSlug}`);
    }
  };

  return {
    cartActionError,
    cartActionSuccess,
    statusCountdown,
    handleAddToCartClick,
    handleBuyNowClick,
    handleCardClick,
    isInteractive,
    resolvedIsAddingToCart,
    resolvedIsBuyingNow,
  };
};
