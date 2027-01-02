import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestActionsAvailable, shouldPromptForLogin } from './app-variant.ts';

test('internal variant permits guest actions and never opens a login prompt without a token', () => {
  assert.equal(guestActionsAvailable('internal', false), true);
  assert.equal(shouldPromptForLogin('internal', false), false);
});

test('non-internal variants retain their existing unauthenticated login gate', () => {
  for (const variant of ['production', 'staging']) {
    assert.equal(guestActionsAvailable(variant, false), false);
    assert.equal(shouldPromptForLogin(variant, false), true);
    assert.equal(guestActionsAvailable(variant, true), true);
    assert.equal(shouldPromptForLogin(variant, true), false);
  }
});
