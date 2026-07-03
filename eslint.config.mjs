// Flat ESLint config (ESLint 9). Covers all TS in the monorepo.
// Next.js-specific lint rules can be layered in later; typescript-eslint
// catches the classes of bugs that matter most on the backend.
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/next-env.d.ts'],
  },
  ...tseslint.configs.recommended,
  {
    rules: {
      // Allow intentionally-unused args when prefixed with _ (e.g. Express error handlers)
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
