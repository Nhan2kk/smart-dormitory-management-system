# Color system

`tokens.css` is the single source of truth for application colors and the Tailwind v4 theme.

- `--palette-*` contains exactly 20 base colors.
- `@theme inline` exposes the palette and semantic colors as Tailwind utilities.
- Components use `bg-surface`, `bg-surface-muted`, `text-app`, `text-app-muted`,
  `border-app-border`, `bg-primary`, `text-on-primary` and other Tailwind color classes.
- Light and dark themes reuse the same palette and introduce no new colors.
- To rebrand the application, update this file only.

Do not add hexadecimal, RGB, HSL, CSS color variables or named colors directly inside React
components. Raw CSS variables are reserved for libraries that cannot consume class names, such as
Recharts SVG attributes.
