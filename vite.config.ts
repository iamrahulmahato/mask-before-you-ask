import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * connect-src 'none' makes the browser block fetch, XHR and WebSockets from the page.
 * Trusted Types make innerHTML with a plain string throw, which backs up the lint rule.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "require-trusted-types-for 'script'",
  "trusted-types 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'inject-content-security-policy',
    // Build only: the dev server injects inline scripts and uses a WebSocket for hot reload.
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
          // The policy only covers elements that come after it, so it must be first in <head>.
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

export default defineConfig({
  // Relative paths let the same build work on GitHub Pages under any repository name.
  base: './',
  plugins: [contentSecurityPolicy()],
  build: {
    target: 'es2022',
    // Inlined assets become data: URLs, which the strict policy above would block.
    assetsInlineLimit: 0,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
