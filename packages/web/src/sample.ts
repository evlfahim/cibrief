export const SAMPLE_LOG = `
$ npm test
> cibrief@0.1.0 test
> vitest run

 FAIL  src/parser.test.ts > parseLog extracts exit code
AssertionError: expected 1 to be 0
  at Object.<anonymous> (src/parser.test.ts:42:11)

 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 12 passed (13)

exit code: 1
`;
