'use client';

import type { ToasterProps } from 'sonner';
import { CircleCheck, Info, OctagonX, TriangleAlert } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

/** Apps import toast from here so it reaches the shared Toaster instance. */
export { toast } from 'sonner';

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: <CircleCheck className="size-4" />,
        info: <Info className="size-4" />,
        warning: <TriangleAlert className="size-4" />,
        error: <OctagonX className="size-4" />,
      }}
      toastOptions={{
        classNames: {
          toast: 'border border-border bg-popover text-foreground',
        },
      }}
      {...props}
    />
  );
}
