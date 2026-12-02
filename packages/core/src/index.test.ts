import { describe, it, expect } from 'vitest';
import { smoke, VERSION } from './index.js';
describe('smoke', () => {
  it('returns ok', () => { expect(smoke()).toBe('cibrief-core-ok'); });
  it('has version', () => { expect(VERSION).toBe('0.1.0'); });
});
