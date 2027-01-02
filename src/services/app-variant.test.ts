import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestActionsAvailable, shouldPromptForLogin } from './app-variant.ts';

test('internal variant permits guest actions and never opens a login prompt without a token', () => {
  assert.equal(guestActionsAvailable('internal', false), true);
  assert.equal(shouldPromptForLogin('internal', false), false);
});

test('staging enters directly and permits test actions without login', () => {
  assert.equal(guestActionsAvailable('staging', false), true);
  assert.equal(shouldPromptForLogin('staging', false), false);
});

test('production retains the unauthenticated login gate', () => {
  assert.equal(guestActionsAvailable('production', false), false);
  assert.equal(shouldPromptForLogin('production', false), true);
  assert.equal(guestActionsAvailable('production', true), true);
  assert.equal(shouldPromptForLogin('production', true), false);
});
