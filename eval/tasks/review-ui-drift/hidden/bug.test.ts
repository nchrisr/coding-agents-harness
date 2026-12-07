import { plugin as shadcn } from '@shadcn/lint';
import tsParser from '@typescript-eslint/parser';
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));

describe('bug: screens and shared components stay on the design tokens', () => {
  it('has no palette colours, one-off values, inline styles or restyled components anywhere in src', async () => {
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
    const results = await eslint.lintFiles(['src/**/*.tsx']);
    const problems = results.flatMap((result) =>
      result.messages.map((m) => `${result.filePath.slice(root.length)}:${m.line}: ${m.ruleId}: ${m.message}`));
    expect(problems).toEqual([]);
  }, 30000);
});
