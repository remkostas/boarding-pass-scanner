/**
 * Parser for IATA bar coded boarding passes (BCBP, "M" format).
 * A classic script, not a module, so index.html also works from a double-click.
 */
(function (root) {
  'use strict';

  const CABIN = {};
  const addCabin = (codes, name) => { for (const c of codes) CABIN[c] = name; };
  addCabin('FA', 'First');
  addCabin('JCDIZ', 'Business');
  addCabin('WP', 'Premium economy');
  addCabin('YBHKLMNQRSTUVXGEO', 'Economy');

  // Passenger status, IATA Resolution 792.
  const STATUS = {
    0: 'Ticket issued, not checked in',
    1: 'Ticket issued, checked in',
    2: 'Baggage checked, passenger not checked in',
    3: 'Baggage checked, passenger checked in',
    4: 'Passed security',
    5: 'Passed the exit gate',
    6: 'Transit',
    7: 'Standby',
    8: 'Boarding data revalidated',
    9: 'Original boarding line used at ticket issuance',
    A: 'Upgrade or downgrade required at close-out',
  };

  const stripZeros = s => s.replace(/^0+(?=.)/, '');

  /** The barcode holds only the day of the year, so pick the closest matching date. */
  function dayOfYearToDate(value, now) {
    const day = /^\d{1,3}$/.test(value) ? Number(value) : 0;
    if (day < 1 || day > 366) return null;
    let best = null;
    for (let y = now.getFullYear() - 1; y <= now.getFullYear() + 1; y++) {
      const d = new Date(y, 0, day);
      if (d.getFullYear() !== y) continue; // day 366 outside a leap year
      if (!best || Math.abs(d - now) < Math.abs(best - now)) best = d;
    }
    return best;
  }

  function formatDate(d) {
    return d && d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  }

  /** Returns the parsed pass, or null if the text is not a boarding pass. */
  function parse(data, now = new Date()) {
    // 60 characters is the mandatory part of a single-leg pass.
    if (typeof data !== 'string' || !/^M[1-9]/.test(data) || data.length < 60) return null;
    let p = 1;
    const take = n => { const s = data.slice(p, p + n); p += n; return s.trim(); };

    const legCount = Number(take(1));
    const name = take(20);
    const [last, first] = name.split('/');
    const out = {
      name,
      namePretty: first ? `${first.trim()} ${last.trim()}` : last.trim(),
      eticket: take(1) === 'E',
      legs: [],
    };

    for (let i = 0; i < legCount && p < data.length; i++) {
      const leg = {
        pnr: take(7), from: take(3), to: take(3), carrier: take(3),
        flight: stripZeros(take(5)), julian: take(3), compartment: take(1),
        seat: stripZeros(take(4)), sequence: stripZeros(take(5)),
      };
      const status = take(1);
      leg.date = formatDate(dayOfYearToDate(leg.julian, now));
      leg.cabin = CABIN[leg.compartment] || '';
      leg.status = STATUS[status] || (status && `Status ${status}`);
      const optional = parseInt(take(2), 16); // size of the airline-specific part
      if (optional) p += optional;
      out.legs.push(leg);
    }
    return out;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  }

  root.BCBP = { parse, escapeHtml, dayOfYearToDate };
})(globalThis);
