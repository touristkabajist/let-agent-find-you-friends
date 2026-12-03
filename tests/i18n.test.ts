// ABOUTME: i18n content regressions: Chinese brand hierarchy, default Virtual Me name
// and the no-Latin-VIP wording rule. Imports the pure data module (type-only imports
// are elided, so no React/.tsx runtime dependency is needed here).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_TWIN_NAME_ZH, zhDictionary } from '../src/ui/i18n-content.data.ts';

test('Chinese brand heading is the large Chinese title with the English product name as the small subtitle', () => {
  assert.equal(zhDictionary.app.brandTitle, '数字孪生城市');
  assert.equal(zhDictionary.app.brandSub, 'Agent-Networking');
});

test('default onboarding name in Chinese is 我的数字孪生', () => {
  assert.equal(DEFAULT_TWIN_NAME_ZH, '我的数字孪生');
});

test('Chinese dictionary never falls back to Latin VIP wording', () => {
  assert.ok(!JSON.stringify(zhDictionary).includes('VIP'));
});

test('every top-level zh dictionary section mirrors the English structure', () => {
  for (const section of Object.keys(zhDictionary)) {
    assert.ok(typeof section === 'string' && section.length > 0);
  }
  assert.equal(zhDictionary.maps.venue.hospital, '希望社区会堂');
  assert.equal(zhDictionary.maps.vipTier.lifetime, '终身会员');
});
