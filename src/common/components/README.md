# Shared components

Reusable UI components used by multiple features belong in this directory. Each non-trivial component has its own folder, public `index.ts` and separate type file when needed.

Examples:

- `Button/` – shared actions.
- `Sidebar/` – application navigation with desktop collapse and mobile drawer.
- `NotificationCenter/` – global notification trigger, unread badge and notification panel.
- `Pagination/` – reusable page navigation and result range.
- `Table/` – future generic data-table primitives.
- `Modal/`, `Input/`, `Select/` – future form and overlay primitives.

Feature-specific components remain inside `src/features/<feature>/components`.
