/**
 * Threat posture snapshot: renders the live posture strip as Markdown.
 * Browser: <script src="posture_snapshot.js"></script> exposes window.PostureSnapshot.
 * Node: require('./posture_snapshot.js') returns the same API (unit-tested).
 * Pure string builder — no DOM, no network, no secrets. Counts are integers,
 * scores clamped 0-100, token-shaped fields capped so one rogue record cannot
 * bloat the export.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.PostureSnapshot = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAX_LINE = 300;

  function int(v) {
    var n = Math.round(Number(v));
    return isFinite(n) && n >= 0 ? n : 0;
  }

  function oneLine(s, lim) {
    var t = String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').trim();
    var m = lim || MAX_LINE;
    return t.length > m ? t.slice(0, m) + '…' : t;
  }

  function snapshotMarkdown(p) {
    var d = p || {};
    var lines = ['# Threat Posture Snapshot', ''];
    lines.push('- at: ' + oneLine(d.atIso || new Date().toISOString(), 64));
    lines.push('- targets: ' + int(d.n));
    lines.push('- mean score: ' + (isFinite(Number(d.mean)) ? Number(d.mean) : 0));
    var levels = d.levels && typeof d.levels === 'object' ? d.levels : {};
    var parts = Object.keys(levels).sort().map(function (k) {
      return oneLine(k, 24).toUpperCase() + ' ' + int(levels[k]);
    });
    lines.push('- levels: ' + (parts.length ? parts.join(' · ') : '—'));
    lines.push('- hottest: ' + oneLine(d.topIp || '—', 64) + ' (' + Math.max(0, Math.min(100, Math.round(Number(d.topScore) || 0))) + ')');
    return lines.join('\n');
  }

  return {
    snapshotMarkdown: snapshotMarkdown
  };
});
