#!/usr/bin/env node
/**
 * Quick test script to verify all three providers.
 * Run from promptmeter directory: node test-providers.js
 */
const { ClaudeProvider } = require('./src/main/providers/claude');
const { CodexProvider } = require('./src/main/providers/codex');
const { CursorProvider } = require('./src/main/providers/cursor');

async function main() {
  console.log('=== PromptMeter Provider Test ===\n');

  const providers = [
    new ClaudeProvider(),
    new CodexProvider(),
    new CursorProvider(),
  ];

  for (const p of providers) {
    try {
      console.log(`Testing ${p.displayName}...`);
      const result = await p.fetch();
      console.log(`  Status: ${result.status}`);
      console.log(`  Plan:   ${result.plan ?? 'n/a'}`);
      console.log(`  Max %:  ${result.percentUsed ?? 'n/a'}`);
      if (result.limits && result.limits.length > 0) {
        for (const l of result.limits) {
          console.log(`  └─ ${l.label}: ${l.percentUsed}% (${l.used}/${l.total}) resetAt=${l.resetAt ?? 'n/a'}`);
        }
      }
      if (result.message) {
        console.log(`  Message: ${result.message}`);
      }
    } catch (err) {
      console.error(`  ERROR: ${err.message}`);
    }
    console.log();
  }

  console.log('Done.');
}

main();
