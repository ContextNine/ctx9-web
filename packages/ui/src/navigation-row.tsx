"use client";

import { ChevronRight } from "lucide-react";
import type * as React from "react";

import { cn } from "./cn.js";
import { NavigationLink } from "./navigation.js";
import type { AppIcon } from "./shell.js";

/** Separated rows for short navigational lists. Use DataTable when rows need columns. */
export function NavigationList({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-[minmax(0,1fr)] divide-y divide-border border-b border-border"
    >
      {children}
    </ul>
  );
}

/**
 * One full-width link: optional icon, title with detail beneath and right-aligned meta.
 * Rows that open a page end in a chevron. In a `SplitView` list, `current` marks the open
 * item instead. Never add a second link or Open button inside it.
 */
export function NavigationRow({
  href,
  title,
  detail,
  detailLines = 1,
  meta,
  icon: Icon,
  current,
  onIntent,
}: {
  href: string;
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** Two lines suit rows whose detail is the content, such as a quote. */
  detailLines?: 1 | 2;
  meta?: React.ReactNode;
  icon?: AppIcon;
  /** Whether this row is open beside the list. Leave undefined for rows that open a page. */
  current?: boolean;
  /** Pointer or keyboard intent, for prefetching the destination's data. */
  onIntent?: () => void;
}): React.JSX.Element {
  const selectable = current !== undefined;
  return (
    <li>
      <NavigationLink
        href={href}
        {...(current ? { "aria-current": "true" as const } : {})}
        {...(onIntent ? { onPointerEnter: onIntent, onFocus: onIntent } : {})}
        className={cn(
          "group/row flex min-h-12 gap-3 px-4 py-2.5 text-sm no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus",
          selectable ? "items-start" : "items-center",
          current
            ? "bg-neutral-100 dark:bg-mono-900"
            : "hover:bg-sidebar-hover focus-visible:bg-sidebar-hover",
        )}
      >
        {Icon && (
          <Icon
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-muted-foreground",
              selectable && "mt-0.5",
            )}
          />
        )}
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex min-w-0 items-baseline justify-between gap-3">
            <span className="truncate font-medium text-foreground">
              {title}
            </span>
            {selectable && meta && (
              <span className="shrink-0 text-xs text-muted-foreground">
                {meta}
              </span>
            )}
          </span>
          {detail && (
            <span
              className={cn(
                "text-mono-700 dark:text-mono-300",
                detailLines === 2 ? "line-clamp-2" : "truncate",
              )}
            >
              {detail}
            </span>
          )}
        </span>
        {!selectable && (
          <>
            {meta && (
              <span className="shrink-0 text-mono-700 dark:text-mono-300">
                {meta}
              </span>
            )}
            <ChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-colors group-hover/row:text-foreground group-focus-visible/row:text-foreground"
            />
          </>
        )}
      </NavigationLink>
    </li>
  );
}
