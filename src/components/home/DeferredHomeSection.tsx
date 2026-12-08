import { type ComponentType, type LazyExoticComponent, type ReactNode, Suspense } from 'react';
import { useInView } from 'react-intersection-observer';

type DeferredHomeSectionProps = {
  component: LazyExoticComponent<ComponentType<Record<string, unknown>>>;
  componentProps?: Record<string, unknown>;
  fallback?: ReactNode;
  placeholderHeightClassName?: string;
  rootMargin?: string;
};

const DeferredHomeSection = ({
  component: Component,
  componentProps,
  fallback,
  placeholderHeightClassName = 'min-h-[18rem]',
  rootMargin = '500px 0px',
}: DeferredHomeSectionProps) => {
  const { inView, ref } = useInView({
    rootMargin,
    triggerOnce: true,
  });

  return (
    <div ref={ref}>
      {inView ? (
        <Suspense
          fallback={
            fallback ?? (
              <div
                className={`w-full animate-pulse rounded-xl bg-slate-200/70 ${placeholderHeightClassName}`}
              />
            )
          }
        >
          <Component {...(componentProps ?? {})} />
        </Suspense>
      ) : (
        (fallback ?? (
          <div
            className={`w-full animate-pulse rounded-xl bg-slate-200/70 ${placeholderHeightClassName}`}
          />
        ))
      )}
    </div>
  );
};

export default DeferredHomeSection;
