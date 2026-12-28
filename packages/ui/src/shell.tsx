"use client";

import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Menu,
  PanelLeft,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import * as React from "react";

import { Button } from "./button.js";
import { cn } from "./cn.js";
import {
  hoverSideTabsStyles,
  selectedSidebarStyles,
  selectedTextStyles,
  sidebarTextStyles,
} from "./impression-recipes.js";
import { NavigationLink } from "./navigation.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu.js";

export type AppIcon = LucideIcon;

export interface AppNavigationItem {
  id: string;
  label: string;
  href: string;
  current?: boolean;
  icon?: AppIcon;
}

/** Product-local sidebar links always carry an icon so collapsed rails stay legible. */
export type AppSidebarItem = AppNavigationItem & {
  icon: AppIcon;
  /** Work waiting behind this link, such as responses to review. */
  count?: number;
};

export interface AccountTenant {
  id: string;
  name: string;
  detail?: string;
  current?: boolean;
  onSelect?: () => void;
}

export interface AccountMenuAction {
  id: string;
  label: string;
  href?: string;
  onSelect?: () => void;
  icon?: React.ReactNode;
}

export interface AccountMenuProps {
  tenant: string;
  userName: string;
  userDetail?: string;
  tenants?: readonly AccountTenant[];
  productSettings?: Omit<AccountMenuAction, "id" | "icon">;
  onOpenTenantAccountSettings: () => void;
  onSignOut: () => void;
}

function Initials({ value }: { value: string }): React.JSX.Element {
  const initials = value
    .split(/\s+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border-strong bg-input text-xs font-semibold text-foreground">
      {initials || "C9"}
    </span>
  );
}

function AccountAction({ action }: { action: AccountMenuAction }) {
  const content = (
    <>
      <span className="grid size-4 shrink-0 place-items-center text-muted-foreground">
        {action.icon}
      </span>
      <span className="min-w-0 whitespace-normal break-words">
        {action.label}
      </span>
    </>
  );
  return (
    <DropdownMenuItem
      preset="accountAction"
      asChild
      {...(action.onSelect ? { onSelect: action.onSelect } : {})}
    >
      {action.href ? (
        <NavigationLink href={action.href}>{content}</NavigationLink>
      ) : (
        <div>{content}</div>
      )}
    </DropdownMenuItem>
  );
}

export function AccountMenu({
  tenant,
  userName,
  userDetail,
  tenants = [],
  productSettings,
  onOpenTenantAccountSettings,
  onSignOut,
}: AccountMenuProps): React.JSX.Element {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const settingsPending = React.useRef(false);
  const menuActions: AccountMenuAction[] = [
    ...(productSettings
      ? [
          {
            id: "product-settings",
            label: productSettings.label,
            ...(productSettings.href ? { href: productSettings.href } : {}),
            ...(productSettings.onSelect
              ? { onSelect: productSettings.onSelect }
              : {}),
            icon: <Settings aria-hidden="true" className="size-4" />,
          },
        ]
      : []),
    {
      id: "tenant-account-settings",
      label: "Tenant and account settings",
      onSelect: () => {
        settingsPending.current = true;
        setOpen(false);
      },
      icon: <Settings aria-hidden="true" className="size-4" />,
    },
  ];
  const availableTenants =
    tenants.length > 0
      ? tenants
      : [{ id: "current", name: tenant, current: true }];

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          preset="accountTrigger"
        >
          <Initials value={userName || tenant} />
          <span className="grid min-w-0 flex-1 gap-0.5 md:group-data-[collapsed=true]/sidebar:hidden">
            <span className="truncate text-sm font-semibold text-foreground">
              {tenant}
            </span>
            {userName && (
              <span className="truncate text-xs font-normal text-muted-foreground">
                {userName}
              </span>
            )}
          </span>
          <ChevronsUpDown
            aria-hidden="true"
            className="size-4 text-muted-foreground md:group-data-[collapsed=true]/sidebar:hidden"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        preset="account"
        onCloseAutoFocus={(event) => {
          if (!settingsPending.current) return;
          settingsPending.current = false;
          event.preventDefault();
          triggerRef.current?.focus();
          // Open after the menu releases its modal focus and pointer guards.
          window.requestAnimationFrame(onOpenTenantAccountSettings);
        }}
      >
        {(userName || userDetail) && (
          <div className="grid gap-0.5 px-3 py-2">
            {userName && (
              <strong className="truncate text-sm font-semibold">
                {userName}
              </strong>
            )}
            {userDetail && (
              <span className="truncate text-xs text-muted-foreground">
                {userDetail}
              </span>
            )}
          </div>
        )}
        {availableTenants.map((item) => (
          <DropdownMenuItem
            key={item.id}
            preset="tenant"
            {...(item.onSelect ? { onSelect: item.onSelect } : {})}
          >
            <Initials value={item.name} />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <strong className="truncate text-sm font-semibold">
                {item.name}
              </strong>
              {item.detail && (
                <span className="truncate text-xs text-muted-foreground">
                  {item.detail}
                </span>
              )}
            </span>
            {item.current && (
              <Check aria-label="Current tenant" className="mr-1 size-4" />
            )}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator className="mx-3" />
        {menuActions.map((action) => (
          <AccountAction key={action.id} action={action} />
        ))}
        <DropdownMenuSeparator className="mx-3" />
        <DropdownMenuItem preset="accountAction" onSelect={onSignOut}>
          <span className="grid size-4 shrink-0 place-items-center text-muted-foreground">
            <LogOut aria-hidden="true" className="size-4" />
          </span>
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Ctx9Mark(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="size-8 shrink-0" viewBox="0 0 64 64">
      <g fill="currentColor" shapeRendering="crispEdges">
        <rect x="10" y="10" width="12" height="12" />
        <rect x="26" y="10" width="12" height="12" />
        <rect x="42" y="26" width="12" height="12" />
        <rect x="10" y="42" width="12" height="12" />
        <rect x="42" y="42" width="12" height="12" />
      </g>
      <rect
        x="10"
        y="26"
        width="12"
        height="12"
        fill="#e9f59f"
        shapeRendering="crispEdges"
      />
    </svg>
  );
}

/** Square app icon used by the app switcher; falls back to the CTX9 mark. */
function AppMark({ icon: Icon }: { icon?: AppIcon }): React.JSX.Element {
  if (!Icon) return <Ctx9Mark />;
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground text-background">
      <Icon aria-hidden="true" className="size-4" strokeWidth={2.25} />
    </span>
  );
}

/** Names the product. It becomes the app switcher when more than one app is installed. */
export function AppSidebarHeader({
  product,
  icon,
  products = [],
}: {
  product: string;
  icon?: AppIcon;
  products?: readonly AppNavigationItem[];
}): React.JSX.Element {
  const current = products.find((item) => item.current);
  const mark = icon ?? current?.icon;
  if (products.length < 2)
    return (
      <div className="flex min-h-14 items-center gap-2.5 px-3">
        <AppMark {...(mark ? { icon: mark } : {})} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold md:group-data-[collapsed=true]/sidebar:sr-only">
          {product}
        </span>
      </div>
    );
  return (
    <div className="flex min-h-14 items-center px-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            preset="appSwitcher"
            aria-label={`Open All apps. Current app: ${product}`}
          >
            <AppMark {...(mark ? { icon: mark } : {})} />
            <span className="min-w-0 flex-1 text-left text-sm font-semibold md:group-data-[collapsed=true]/sidebar:hidden">
              {product}
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted-foreground md:group-data-[collapsed=true]/sidebar:hidden"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="bottom"
          align="start"
          sideOffset={4}
          preset="appSwitcher"
        >
          {products.map((item) => (
            <DropdownMenuItem key={item.id} asChild preset="application">
              <NavigationLink href={item.href} className="no-underline">
                {item.icon && (
                  <item.icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.current && (
                  <Check aria-label="Current service" className="size-4" />
                )}
              </NavigationLink>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** Product-local navigation. The label names the landmark for assistive technology only. */
export function AppSidebarGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <nav aria-label={label} className="grid gap-0.5 px-2">
      {children}
    </nav>
  );
}

/** Impression's sidebar menu row: 36px, 18px icon, medium weight, muted until hovered or current. */
export function AppSidebarLink({
  item,
}: {
  item: AppSidebarItem;
}): React.JSX.Element {
  const Icon = item.icon;
  return (
    <NavigationLink
      href={item.href}
      aria-current={item.current ? "page" : undefined}
      title={item.label}
      className={cn(
        "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-0",
        sidebarTextStyles,
        hoverSideTabsStyles,
        item.current && cn(selectedSidebarStyles, selectedTextStyles),
      )}
    >
      <Icon aria-hidden="true" size={18} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate md:group-data-[collapsed=true]/sidebar:sr-only">
        {item.label}
      </span>
      {item.count !== undefined && (
        <span className="tabular-nums text-muted-foreground md:group-data-[collapsed=true]/sidebar:sr-only">
          {item.count}
        </span>
      )}
    </NavigationLink>
  );
}

const ShellContext = React.createContext<{
  collapsed: boolean;
  toggleCollapsed: () => void;
  openMenu: () => void;
} | null>(null);

/**
 * The authenticated application frame: sidebar, skip link and main region. Each page
 * renders its own `PageHeader`, which also carries the sidebar and menu controls.
 */
export function ApplicationLayout({
  product,
  icon,
  products,
  navigation,
  secondaryNavigation = [],
  sidebarHeader,
  account,
  sidebarFooter,
  children,
  className,
  skipLinkLabel = "Skip to content",
  mainId = "main-content",
}: {
  product: string;
  /** The product's own mark. Defaults to the current entry in `products`. */
  icon?: AppIcon;
  /** Installed apps. The product name becomes a switcher when there are at least two. */
  products?: readonly AppNavigationItem[];
  navigation: readonly AppSidebarItem[];
  /** Links outside the product's main work, kept at the bottom of the sidebar. */
  secondaryNavigation?: readonly AppSidebarItem[];
  /** Product context above the links, such as a space switcher. Hidden when collapsed. */
  sidebarHeader?: React.ReactNode;
  account?: AccountMenuProps;
  /** Replaces the account menu in apps without accounts. Hidden when collapsed. */
  sidebarFooter?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  skipLinkLabel?: string;
  mainId?: string;
}): React.JSX.Element {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  React.useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented)
        setMobileOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, []);
  const shell = React.useMemo(
    () => ({
      collapsed,
      toggleCollapsed: () => {
        setCollapsed((value) => !value);
      },
      openMenu: () => {
        setMobileOpen(true);
      },
    }),
    [collapsed],
  );
  return (
    <div
      className={cn(
        "min-h-dvh bg-background text-foreground dark:bg-black md:grid",
        "md:grid-cols-[232px_minmax(0,1fr)]",
        "data-[collapsed=true]:md:grid-cols-[56px_minmax(0,1fr)]",
        className,
      )}
      data-collapsed={collapsed}
    >
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
        href={`#${mainId}`}
      >
        {skipLinkLabel}
      </a>
      <aside
        aria-label={`${product} sidebar`}
        data-mobile-open={mobileOpen}
        data-collapsed={collapsed}
        className="group/sidebar fixed inset-y-0 left-0 z-40 flex w-[264px] -translate-x-full flex-col border-r border-border bg-sidebar transition-[width,transform] duration-150 data-[mobile-open=true]:translate-x-0 md:sticky md:top-0 md:h-dvh md:w-auto md:translate-x-0"
        onClick={(event) => {
          // Following a link on a phone leaves the drawer.
          if (
            event.target instanceof Element &&
            event.target.closest("a[href]")
          )
            setMobileOpen(false);
        }}
      >
        <div className="flex items-center">
          <div className="min-w-0 flex-1">
            <AppSidebarHeader
              product={product}
              {...(icon ? { icon } : {})}
              {...(products ? { products } : {})}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            className="m-3 md:hidden"
            onClick={() => {
              setMobileOpen(false);
            }}
            aria-label="Close menu"
          >
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2 pt-1">
          {sidebarHeader && (
            <div className="px-2 md:group-data-[collapsed=true]/sidebar:hidden">
              {sidebarHeader}
            </div>
          )}
          <AppSidebarGroup label={`${product} navigation`}>
            {navigation.map((item) => (
              <AppSidebarLink key={item.id} item={item} />
            ))}
          </AppSidebarGroup>
          {secondaryNavigation.length > 0 && (
            <div className="mt-auto">
              <AppSidebarGroup label={`${product} administration`}>
                {secondaryNavigation.map((item) => (
                  <AppSidebarLink key={item.id} item={item} />
                ))}
              </AppSidebarGroup>
            </div>
          )}
        </div>
        {account && (
          <div className="border-t border-border p-2">
            <AccountMenu {...account} />
          </div>
        )}
        {sidebarFooter && (
          <div className="border-t border-border px-3 py-2 md:group-data-[collapsed=true]/sidebar:hidden">
            {sidebarFooter}
          </div>
        )}
      </aside>
      {mobileOpen && (
        <Button
          type="button"
          variant="ghost"
          preset="mobileBackdrop"
          onClick={() => {
            setMobileOpen(false);
          }}
          aria-label="Close menu"
        />
      )}
      <main id={mainId} tabIndex={-1} className="min-w-0 focus:outline-none">
        <ShellContext.Provider value={shell}>{children}</ShellContext.Provider>
      </main>
    </div>
  );
}

/**
 * The one bar at the top of every page: where you are, its state, and what you can do.
 * `parents` lead to the page; on a phone they shrink to a single back link.
 */
export function PageHeader({
  title,
  parents = [],
  status,
  actions,
}: {
  title: string;
  parents?: readonly { label: string; href: string }[];
  status?: React.ReactNode;
  actions?: React.ReactNode;
}): React.JSX.Element {
  const shell = React.useContext(ShellContext);
  const parent = parents.at(-1);
  return (
    <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-background px-4 py-2 dark:bg-black">
      <div className="flex min-w-0 flex-[1_1_10rem] items-center gap-2">
        {shell && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              className="md:hidden"
              onClick={shell.openMenu}
              aria-label="Open menu"
            >
              <Menu aria-hidden="true" className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              className="hidden md:inline-flex"
              onClick={shell.toggleCollapsed}
              aria-label={
                shell.collapsed ? "Expand sidebar" : "Collapse sidebar"
              }
            >
              <PanelLeft aria-hidden="true" className="size-4" />
            </Button>
          </>
        )}
        {parent && (
          <Button
            asChild
            type="button"
            variant="ghost"
            size="iconSm"
            className="md:hidden"
          >
            <NavigationLink
              href={parent.href}
              aria-label={`Back to ${parent.label}`}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </NavigationLink>
          </Button>
        )}
        {parents.length > 0 && (
          <nav aria-label="Breadcrumb" className="hidden shrink-0 md:block">
            <ol className="flex items-center gap-2 text-sm">
              {parents.map((item) => (
                <li key={item.href} className="flex items-center gap-2">
                  <NavigationLink
                    href={item.href}
                    className="max-w-48 truncate text-muted-foreground no-underline transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </NavigationLink>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="min-w-0 truncate text-sm font-semibold" title={title}>
          {title}
        </h1>
        {status && <div className="ml-1 shrink-0">{status}</div>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}

export function AuthShell({
  title,
  description,
  children,
  footer,
  brandHref = "https://platform.ctx9.com",
  brandTitle = "Complex infrastructure, made quiet.",
  brandDescription = "One account for your services, publications, and encrypted configuration.",
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  brandHref?: string;
  brandTitle?: string;
  brandDescription?: string;
}): React.JSX.Element {
  return (
    <main className="grid min-h-dvh bg-background text-foreground dark:bg-black lg:grid-cols-2">
      <section className="flex min-w-0 items-center justify-center bg-sidebar px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <NavigationLink
            href={brandHref}
            className="text-sm font-semibold text-foreground no-underline"
          >
            CTX9
          </NavigationLink>
          <header className="mt-16 mb-7 grid gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            {description && (
              <p className="text-sm text-secondary-foreground">{description}</p>
            )}
          </header>
          <div className="grid gap-4">{children}</div>
          {footer && (
            <footer className="mt-10 text-sm text-muted-foreground">
              {footer}
            </footer>
          )}
        </div>
      </section>
      <aside className="hidden min-w-0 items-center justify-center border-l border-mono-800 bg-black p-14 text-white lg:flex">
        <div className="w-full max-w-lg border border-border p-11">
          <h2 className="text-4xl font-semibold leading-tight tracking-[-0.035em] xl:text-5xl">
            {brandTitle}
          </h2>
          <p className="mt-7 max-w-md font-mono text-sm leading-7 text-mono-300">
            {brandDescription}
          </p>
        </div>
      </aside>
    </main>
  );
}

export function FocusedShell({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  return (
    <main className="min-h-dvh bg-background px-4 py-12 text-foreground dark:bg-black sm:px-6">
      <div className={cn("mx-auto grid w-full max-w-md gap-6", className)}>
        <NavigationLink
          href="https://platform.ctx9.com"
          className="font-medium text-foreground no-underline"
        >
          CTX9
        </NavigationLink>
        <header className="grid gap-2">
          <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </header>
        {children}
        {footer && (
          <footer className="text-sm text-muted-foreground">{footer}</footer>
        )}
      </div>
    </main>
  );
}
