const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/bcbp.js');
const { parse, escapeHtml, dayOfYearToDate } = globalThis.BCBP;

// Made-up passengers and booking references.
const leg = (o = {}) => {
  const f = { pnr: 'ABC123', from: 'HAM', to: 'AMS', carrier: 'KL', flight: '1234', day: '358',
    cabin: 'Y', seat: '012A', seq: '0045', status: '1', optional: '', ...o };
  return f.pnr.padEnd(7) + f.from + f.to + f.carrier.padEnd(3) + f.flight.padEnd(5) + f.day + f.cabin
    + f.seat + f.seq.padEnd(5) + f.status
    + f.optional.length.toString(16).toUpperCase().padStart(2, '0') + f.optional;
};
const pass = (legs, name = 'DOE/JANE') => `M${legs.length}${name.padEnd(20)}E${legs.join('')}`;
const NOW = new Date(2026, 11, 24);

test('single leg', () => {
  const r = parse(pass([leg()]), NOW);
  assert.equal(r.namePretty, 'JANE DOE');
  assert.equal(r.eticket, true);
  const { pnr, from, to, carrier, flight, seat, sequence, cabin } = r.legs[0];
  assert.deepEqual({ pnr, from, to, carrier, flight, seat, sequence, cabin }, { pnr: 'ABC123', from: 'HAM',
    to: 'AMS', carrier: 'KL', flight: '1234', seat: '12A', sequence: '45', cabin: 'Economy' });
});

test('status 1 means checked in', () => {
  assert.equal(parse(pass([leg()]), NOW).legs[0].status, 'Ticket issued, checked in');
  assert.equal(parse(pass([leg({ status: '0' })]), NOW).legs[0].status, 'Ticket issued, not checked in');
});

test('two legs, with airline data between them', () => {
  const r = parse(pass([leg({ optional: '>5180  6357BKL 0000000000' }), leg({ from: 'AMS', to: 'JFK', cabin: 'J' })]), NOW);
  assert.equal(r.legs.length, 2);
  assert.equal(r.legs[1].from, 'AMS');
  assert.equal(r.legs[1].cabin, 'Business');
});

test('name without a slash', () => {
  assert.equal(parse(pass([leg()], 'MADONNA'), NOW).namePretty, 'MADONNA');
});

test('other barcodes are not boarding passes', () => {
  for (const s of ['', 'https://example.com', 'MATMSG:TO:a@b.example;;', 'M1SHORT', null]) assert.equal(parse(s), null);
});

test('day of year picks the nearest date', () => {
  const ymd = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
  assert.deepEqual(ymd(dayOfYearToDate('002', NOW)), [2027, 1, 2]);
  assert.deepEqual(ymd(dayOfYearToDate('358', NOW)), [2026, 12, 24]);
  assert.deepEqual(ymd(dayOfYearToDate('366', new Date(2024, 11, 30))), [2024, 12, 31]);
  assert.equal(dayOfYearToDate('000', NOW), null);
});

test('barcode text cannot inject HTML', () => {
  assert.equal(escapeHtml('<img src=x>"\'&'), '&#60;img src=x&#62;&#34;&#39;&#38;');
});
