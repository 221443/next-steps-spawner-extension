import * as assert from 'node:assert';
import { normalizeSettings } from '../../src/config/settings';

suite('settings', () => {
  test('clamps repeat-cycle max iterations into the supported range', () => {
    const settings = normalizeSettings({
      'repeatCycle.maxIterations': 99,
      'launch.adapter': 'promptFile'
    });

    assert.equal(settings.repeatCycle.maxIterations, 10);
    assert.equal(settings.launch.adapter, 'promptFile');
  });
});