import { describe, it, expect } from 'vitest';
import { activate } from './extension.js';
describe('vscode extension', () => { it('activates', () => { expect(() => activate()).not.toThrow(); }); });
