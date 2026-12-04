# Workspace Directives & Constraints

## FRONT-END LOCK DIRECTIVE (CRITICAL)

The front-end of this project is strictly **LOCKED** as per user instruction.

### Prohibitions:
1. **DO NOT modify any existing front-end files** under `src/` (including components, pages, styles, data, assets, router, and context) unless the user explicitly commands or gives direct permission to edit a specific file.
2. **DO NOT alter front-end build configurations or root files**: `index.html`, `vite.config.ts`, `tsconfig.json`, `src/index.css`.
3. **DO NOT refactor, reorganize, or restyle** any existing UI elements, design systems, colors, animations, or component layouts.
4. **DO NOT delete or rename** any front-end assets, pages, or components.

### Allowed Actions:
- Backend / API development (if/when requested).
- Database schemas, migrations, services, backend routes, or middleware created in separate backend directories.
- Reading/analyzing frontend code to understand data contracts, endpoints, schemas, or requirements without modifying it.
- Modifying frontend code **ONLY** after the user explicitly types a prompt asking to modify front-end files or confirms permission.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
