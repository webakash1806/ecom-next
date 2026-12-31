import type * as React from 'react';

import { TEXTAREA_LOOK } from '@/components/ui/field-look';
import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(TEXTAREA_LOOK, 'flex min-h-19.5 py-2', className)}
      data-slot="textarea"
      {...props}
    />
  );
}
Textarea.displayName = 'Textarea';

export { Textarea };
