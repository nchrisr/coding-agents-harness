import { plugin as shadcn } from '@shadcn/lint';
import tsParser from '@typescript-eslint/parser';
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));

describe('bug: the catalog screen stays on the design system', () => {
  it('has no palette colours, one-off values, inline styles or restyled components', async () => {
    const eslint = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ['src/**/*.tsx'],
          languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
          plugins: { shadcn },
          rules: {
            'shadcn/no-raw-colors': 'error',
            'shadcn/no-arbitrary-values': 'error',
            'shadcn/no-inline-styles': 'error',
            'shadcn/no-restyle': ['error', { allow: ['layout'] }],
          },
        },
      ],
    });
    const [result] = await eslint.lintFiles(['src/screens/catalog-screen.tsx']);
    const problems = (result?.messages ?? []).map((m) => `${m.line}: ${m.ruleId}: ${m.message}`);
    expect(problems).toEqual([]);
  }, 30000);
});
