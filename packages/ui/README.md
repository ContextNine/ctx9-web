# @ctx9/ui

Impression-aligned controls and application compositions for internal products, with one light theme and one dark theme. Import `@ctx9/ui/styles.css` exactly once in the application root.

Licensed under Apache-2.0, published on public npm. See `NOTICE`, `THIRD_PARTY_NOTICES.md` and `dist/fonts/licenses/` for bundled third-party attribution. Source and release acceptance are at [ContextNine/ctx9-web](https://github.com/ContextNine/ctx9-web).

```tsx
import "@ctx9/ui/styles.css";
import {
  ApplicationLayout,
  AuthShell,
  Button,
  DataTable,
  Input,
  NavigationProvider,
  NewChatIcon,
  PageBody,
  PageHeader,
} from "@ctx9/ui";
```

The package owns:

- typed Impression component variants and shared style enforcement;
- a typed TanStack Table v8 composition for real operational rows;
- calendar, time, timezone, date-time, and date-range controls;
- loading, empty, denied, unavailable, and error states;
- a collapsible sidebar with an app switcher and account menu, and focused or two-column authentication shells;
- one page header with breadcrumb, title, status and actions, plus page, split-view, section and form layouts;
- the canonical CTX9 favicon at `@ctx9/ui/icon.svg`;
- a framework-neutral link adapter. Next applications supply `next/link` through `NavigationProvider`.

Applications own product row types, columns, URL state, and mutations. Shared components own keyboard behavior, focus, overflow, and light/dark styling. Select variants instead of supplying appearance classes, and run `ctx9-ui-style-check` over application sources.

Animations are allowed. Keep Impression's existing spinning action loader and
pulsing skeletons when migrating their usages.

Every `Button` supplies the named `group/btn` hover hook, including `href` and
`asChild` links. Descendants can use `group-hover/btn:` without caller classes
on the Button. Appearance still belongs to variants and presets.

`NewChatIcon` uses this hook to turn its pen black in light mode or white in dark
mode and trace one tiny clockwise circle over 500ms. Reduced motion keeps only
the colour change. Its SVG allows overflow so the pen stays visible.

```tsx
<Button preset="chatLauncher">
  <NewChatIcon className="size-5" />
  New chat
</Button>
```
