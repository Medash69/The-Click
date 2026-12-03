import assert from 'node:assert/strict';
import { cpus, release } from 'node:os';
import { performance } from 'node:perf_hooks';
import { products, years } from '../../data/museum.ts';
import { compareEras as before } from '../../reports/greenskill/eraCompare.before.ts';
import { compareEras as after } from '../../src/lib/eraCompare.ts';

const warmupRounds = 300;
const measuredRounds = 20_000;
const sampleCount = 9;
const cases = products.flatMap((product) => years.flatMap((initial) =>
  years.map((comparison) => ({ product, initial, comparison })),
));

for (const { product, initial, comparison } of cases) {
  const expected = before(product, initial, comparison);
  const actual = after(product, initial, comparison);
  assert.ok(expected && actual, `Époque manquante pour ${product.slug}: ${initial} / ${comparison}`);
  assert.strictEqual(actual[0], expected[0]);
  assert.strictEqual(actual[1], expected[1]);
}

function execute(compare, rounds) {
  let checksum = 0;
  for (let round = 0; round < rounds; round += 1) {
    for (const { product, initial, comparison } of cases) {
      const entries = compare(product, initial, comparison);
      checksum += entries[0].year + entries[1].year;
    }
  }
  return checksum;
}

function sample(compare) {
  const cpuStart = process.cpuUsage();
  const elapsedStart = performance.now();
  const checksum = execute(compare, measuredRounds);
  const elapsedMs = performance.now() - elapsedStart;
  const { user, system } = process.cpuUsage(cpuStart);
  return { elapsedMs, cpuMs: (user + system) / 1000, checksum };
}

function countYearReads(compare) {
  let reads = 0;
  for (const product of products) {
    const timeline = product.timeline.map((entry) => new Proxy(entry, {
      get(target, key, receiver) {
        if (key === 'year') reads += 1;
        return Reflect.get(target, key, receiver);
      },
    }));
    const instrumented = { ...product, timeline };
    for (const initial of years) {
      for (const comparison of years) compare(instrumented, initial, comparison);
    }
  }
  return reads;
}

function summarize(samples, field) {
  const sorted = samples.map((entry) => entry[field]).sort((left, right) => left - right);
  return { min: sorted[0], median: sorted[Math.floor(sorted.length / 2)], max: sorted.at(-1) };
}

assert.equal(execute(before, warmupRounds), execute(after, warmupRounds));
const beforeSamples = [];
const afterSamples = [];
for (let run = 0; run < sampleCount; run += 1) {
  if (run % 2 === 0) {
    beforeSamples.push(sample(before));
    afterSamples.push(sample(after));
  } else {
    afterSamples.push(sample(after));
    beforeSamples.push(sample(before));
  }
  assert.equal(beforeSamples[run].checksum, afterSamples[run].checksum);
}

const measurements = {
  measuredAt: new Date().toISOString(),
  runtime: { node: process.version, platform: process.platform, arch: process.arch, release: release(), cpu: cpus()[0]?.model },
  workload: {
    products: products.length,
    years,
    comparisonsPerRound: cases.length,
    warmupRounds,
    measuredRounds,
    comparisonsPerSample: cases.length * measuredRounds,
    sampleCount,
    order: 'Ordre des variantes alterné à chaque paire d’échantillons',
  },
  before: {
    yearReadsPerRound: countYearReads(before),
    elapsedMs: summarize(beforeSamples, 'elapsedMs'),
    cpuMs: summarize(beforeSamples, 'cpuMs'),
    samples: beforeSamples,
  },
  after: {
    yearReadsPerRound: countYearReads(after),
    elapsedMs: summarize(afterSamples, 'elapsedMs'),
    cpuMs: summarize(afterSamples, 'cpuMs'),
    samples: afterSamples,
  },
};
process.stdout.write(`${JSON.stringify(measurements, null, 2)}\n`);
