---
title: Frontend Lock Constraint
trigger: always
---

# Frontend Lock Constraint

- **Status**: LOCKED
- **Scope**: All files in `src/`, `index.html`, `vite.config.ts`, `tsconfig.json`.
- **Policy**:
  - Never edit, modify, overwrite, delete, or refactor any frontend file without explicit, unambiguous permission or direct instructions from the user.
  - The UI, design system, layout, styling, and existing frontend code must remain 100% untouched.
  - When backend, database, or integration tasks are requested, treat the frontend as a read-only reference for API shapes, state contracts, and mock data structures.
