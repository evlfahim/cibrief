import { describe, it, expect } from 'vitest';
import { smoke } from '@cibrief/core';
describe('cli', () => { it('imports core', () => { expect(smoke()).toBe('cibrief-core-ok'); }); });
