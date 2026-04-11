import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Base path for GitHub project pages (`/<repo>/`); user/org pages stay `/`. */
function githubPagesBase(): string {
  if (process.env.GITHUB_PAGES !== 'true') return '/';
  const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
  if (!repo) return '/';
  if (repo.endsWith('.github.io')) return '/';
  return `/${repo}/`;
}

export default defineConfig({
  root: '.',
  base: githubPagesBase(),
  plugins: [react()],
  server: { open: true },
});
