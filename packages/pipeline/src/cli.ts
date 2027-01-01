// Stage wiring lands with the pipeline tasks in 06_Plan Phase 2. Until then every
// stage must fail loudly instead of looking absent or passing on empty input.
console.error('no migrations yet');
process.exit(1);
