"use client";

import * as React from "react";

import { cn } from "./cn.js";
import { Label } from "./label.js";

/** The content area under `PageHeader`: one inset and one rhythm for every page. */
export function PageBody({
  width = "full",
  children,
  ...props
}: Pick<React.HTMLAttributes<HTMLDivElement>, "aria-busy"> & {
  /** `reading` caps text and forms at a comfortable measure. */
  width?: "full" | "reading";
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 px-4 pb-16 pt-4 md:px-6",
        width === "reading" && "max-w-3xl",
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** One 36px control row: filters and search at the start, actions at the end. Wraps when narrow. */
export function Toolbar({
  start,
  end,
}: {
  start?: React.ReactNode;
  end?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-2">
      <div className="flex min-w-0 flex-[1_1_14rem] flex-wrap items-center gap-2">
        {start}
      </div>
      {end && <div className="flex flex-wrap items-center gap-2">{end}</div>}
    </div>
  );
}

/**
 * Two panes that fill the window below `PageHeader` and scroll on their own: a list with
 * the open item, or a document with its details. Narrow screens stack them, or show one.
 */
export function SplitView({
  pane,
  paneLabel,
  paneSide = "end",
  paneWidth = "details",
  narrow = "stacked",
  children,
}: {
  pane: React.ReactNode;
  /** Names the pane for assistive technology. */
  paneLabel: string;
  paneSide?: "start" | "end";
  /** `details` 320px, `list` 400px, `half` an even split. */
  paneWidth?: "details" | "list" | "half";
  /** What a phone shows: both panes in reading order, or only one of them. */
  narrow?: "stacked" | "main" | "pane";
  children: React.ReactNode;
}): React.JSX.Element {
  const side = (
    <section
      aria-label={paneLabel}
      className={cn(
        "min-w-0 border-border lg:min-h-0 lg:overflow-y-auto",
        paneSide === "start"
          ? "lg:border-r"
          : "border-t lg:border-l lg:border-t-0",
        narrow === "main" && "hidden lg:block",
        narrow === "pane" && "border-t-0",
      )}
    >
      {pane}
    </section>
  );
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] lg:h-[calc(100dvh-3.5rem)] lg:grid-rows-[minmax(0,1fr)]",
        paneWidth === "half" && "lg:grid-cols-2",
        paneSide === "start"
          ? cn(
              paneWidth === "details" && "lg:grid-cols-[20rem_minmax(0,1fr)]",
              paneWidth === "list" && "lg:grid-cols-[25rem_minmax(0,1fr)]",
            )
          : cn(
              paneWidth === "details" && "lg:grid-cols-[minmax(0,1fr)_20rem]",
              paneWidth === "list" && "lg:grid-cols-[minmax(0,1fr)_25rem]",
            ),
      )}
    >
      {paneSide === "start" && side}
      <div
        className={cn(
          "min-w-0 lg:min-h-0 lg:overflow-y-auto",
          narrow === "pane" && "hidden lg:block",
        )}
      >
        {children}
      </div>
      {paneSide === "end" && side}
    </div>
  );
}

/** A titled block inside a pane or page. */
export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section className="grid min-w-0 gap-2">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Label and value rows for detail pages and side panels. */
export function PropertyList({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return <dl className="grid text-sm">{children}</dl>;
}

export function Property({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="grid min-h-8 grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/**
 * A visible label above its control. The control receives the generated id, so the two
 * are always connected.
 */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  /** A short rule the person needs before they type. */
  hint?: string;
  children: (id: string) => React.ReactNode;
}): React.JSX.Element {
  const id = React.useId();
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <Label htmlFor={id} variant="field">
        {label}
      </Label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Stacks fields, or sets short related ones side by side when there is room. */
export function FieldGroup({
  columns = 1,
  children,
}: {
  columns?: 1 | 2 | 3;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-3",
      )}
    >
      {children}
    </div>
  );
}
