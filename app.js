/* MoneyWise — pocket money & savings tracker
 * Plain JavaScript, no libraries, no backend. All data stays in localStorage.
 */
'use strict';

var STORAGE_KEY = 'moneywise.v1';
var BUILD = 'v1.2.0 · 12 Dec 2026, 00:32 IST';
var MAX_AMOUNT = 10000000; // ₹1,00,00,000

var CATEGORIES = {
  in: ['Pocket money', 'Gift', 'Scholarship', 'Part-time work', 'Other income'],
  out: ['Snacks & food', 'Travel', 'Books & stationery', 'Mobile & internet',
        'Games & fun', 'Clothes', 'Health', 'Gifts given', 'Other']
};

/* ---------------- state ---------------- */

var state = {
  entries: [],
  goal: { target: 0, date: '' },
  budget: 0,
  seq: 1
};

var storageOK = true;
var editingId = null;
var filters = { category: '', from: '', to: '', search: '' };

/* ---------------- small helpers ---------------- */

var inrFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });

function money(n) {
  var v = Math.round((Number(n) || 0) * 100) / 100;
  return '₹' + inrFmt.format(v);
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function pad2(n) { return String(n).padStart(2, '0'); }

function isoOf(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function todayISO() { return isoOf(new Date()); }

/* Strict calendar parse: rejects 2026-02-30, 2026-13-01, etc. */
function parseISO(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return null;
  var p = s.split('-').map(Number);
  var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  if (dt.getUTCFullYear() !== p[0] || dt.getUTCMonth() !== p[1] - 1 || dt.getUTCDate() !== p[2]) return null;
  return dt;
}

/* Whole days from aISO to bISO (b - a). */
function dayDiff(aISO, bISO) {
  var a = parseISO(aISO), b = parseISO(bISO);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function prettyDate(iso) {
  var d = parseISO(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function uid() {
  return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }

function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

function toast(msg) {
  var el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { el.classList.remove('show'); }, 2600);
}

/* ---------------- persistence ---------------- */

function load() {
  var raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    storageOK = false;
    return;
  }
  if (!raw) return;
  try {
    var data = JSON.parse(raw);
    if (data && Array.isArray(data.entries)) {
      state.entries = data.entries.filter(function (e) {
        return e && typeof e.amount === 'number' && parseISO(e.date) && (e.type === 'in' || e.type === 'out');
      }).map(function (e) {
        return {
          id: e.id || uid(),
          date: e.date,
          type: e.type,
          category: String(e.category || 'Other'),
          amount: Math.abs(Number(e.amount)) || 0,
          note: String(e.note || ''),
          createdAt: Number(e.createdAt) || Date.now()
        };
      });
      if (data.goal && typeof data.goal === 'object') {
        state.goal = {
          target: Math.max(0, Number(data.goal.target) || 0),
          date: parseISO(data.goal.date) ? data.goal.date : ''
        };
      }
      state.budget = Math.max(0, Number(data.budget) || 0);
      state.seq = Number(data.seq) || (state.entries.length + 1);
    }
  } catch (e) {
    console.warn('MoneyWise: could not read saved data, starting empty.', e);
  }
}

function save() {
  if (!storageOK) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      entries: state.entries,
      goal: state.goal,
      budget: state.budget,
      seq: state.seq
    }));
    return true;
  } catch (e) {
    storageOK = false;
    toast('Could not save: browser storage is full or blocked.');
    return false;
  }
}

/* ---------------- calculations ---------------- */

function totals(list) {
  var src = list || state.entries;
  var tIn = 0, tOut = 0, nIn = 0, nOut = 0;
  src.forEach(function (e) {
    if (e.type === 'in') { tIn += e.amount; nIn++; } else { tOut += e.amount; nOut++; }
  });
  return { in: tIn, out: tOut, balance: tIn - tOut, nIn: nIn, nOut: nOut };
}

function categoryTotals(list) {
  var map = {};
  (list || state.entries).forEach(function (e) {
    if (e.type !== 'out') return;
    map[e.category] = (map[e.category] || 0) + e.amount;
  });
  return Object.keys(map).map(function (k) { return { name: k, amount: map[k] }; })
    .sort(function (a, b) { return b.amount - a.amount; });
}

function monthSpent() {
  var prefix = todayISO().slice(0, 7);
  return state.entries.reduce(function (sum, e) {
    return (e.type === 'out' && e.date.slice(0, 7) === prefix) ? sum + e.amount : sum;
  }, 0);
}

function last7Spent() {
  var today = todayISO();
  return state.entries.reduce(function (sum, e) {
    var d = dayDiff(e.date, today);
    return (e.type === 'out' && d >= 0 && d <= 6) ? sum + e.amount : sum;
  }, 0);
}

/* Consecutive days with no spending, counting back from today (or yesterday). */
function noSpendStreak() {
  if (!state.entries.length) return 0;
  var spentDays = {}, earliest = '';
  state.entries.forEach(function (e) {
    if (e.type === 'out') spentDays[e.date] = true;
    if (!earliest || e.date < earliest) earliest = e.date;
  });
  var today = new Date();
  if (spentDays[isoOf(today)]) today.setDate(today.getDate() - 1);
  var streak = 0, guard = 0, maxDays = earliest ? dayDiff(earliest, isoOf(new Date())) + 1 : 0;
  while (!spentDays[isoOf(today)] && guard < 400 && guard < maxDays) {
    streak++;
    today.setDate(today.getDate() - 1);
    guard++;
  }
  return streak;
}

function daysSinceLastEntry() {
  if (!state.entries.length) return null;
  var latest = state.entries.reduce(function (m, e) { return e.date > m ? e.date : m; }, '');
  return dayDiff(latest, todayISO());
}

/* ---------------- rendering ---------------- */

function render() {
  var t = totals();
  renderStats(t);
  renderGoal(t);
  renderAlerts(t);
  renderChart();
  renderTips(t);
  renderHistory();
}

function renderStats(t) {
  $('#statIn').textContent = money(t.in);
  $('#statOut').textContent = money(t.out);
  $('#statBal').textContent = money(t.balance);
  $('#chipBalance').textContent = money(t.balance);
  $('#statInNote').textContent = plural(t.nIn, 'entry', 'entries');
  $('#statOutNote').textContent = plural(t.nOut, 'entry', 'entries');
  $('#statBalNote').textContent = 'Received minus spent';
}

function renderGoal(t) {
  var g = state.goal;
  var saved = Math.max(0, t.balance);
  var hasGoal = g.target > 0;

  $('#goalSaved').textContent = money(saved);
  $('#goalOf').textContent = hasGoal ? 'of ' + money(g.target) + ' target' : 'no target set yet';

  var pct = hasGoal ? Math.min(100, Math.round((saved / g.target) * 1000) / 10) : 0;
  $('#goalPctPill').textContent = (hasGoal ? pct : 0) + '%';

  var bar = $('#progressBar'), fill = $('#progressFill');
  bar.setAttribute('aria-valuenow', String(Math.round(pct)));
  bar.setAttribute('aria-valuetext', (hasGoal ? pct : 0) + '% of the savings goal');
  fill.style.width = Math.min(100, pct) + '%';
  fill.classList.toggle('done', hasGoal && saved >= g.target);

  var meta = $('#goalMeta');
  if (!hasGoal) {
    meta.textContent = 'Set a target amount and a date to start tracking.';
  } else if (!g.date) {
    meta.textContent = 'Target date not set — add one to get the daily saving amount.';
  } else {
    var days = dayDiff(todayISO(), g.date);
    var remaining = Math.max(0, g.target - saved);
    if (saved >= g.target) {
      meta.textContent = 'Goal reached on ' + prettyDate(todayISO()) + '. Set a new goal to keep going.';
    } else if (days < 0) {
      meta.textContent = 'Target date passed ' + plural(-days, 'day') + ' ago · ' + money(remaining) + ' still needed.';
    } else if (days === 0) {
      meta.textContent = 'Last day of your goal · ' + money(remaining) + ' still needed.';
    } else {
      meta.textContent = money(remaining) + ' to go · ' + plural(days, 'day') + ' left (until ' + prettyDate(g.date) + ').';
    }
  }
}

function renderAlerts(t) {
  var out = [];
  var g = state.goal;
  var saved = Math.max(0, t.balance);

  /* 1. Date-based goal alert (required: uses dates) */
  if (g.target > 0 && g.date) {
    var days = dayDiff(todayISO(), g.date);
    var remaining = Math.max(0, g.target - saved);
    if (saved >= g.target) {
      out.push({ tone: 'good', ico: '✓', text: 'Goal reached: you have ' + money(saved) + ', which covers your ' + money(g.target) + ' target.' });
    } else if (days < 0) {
      out.push({ tone: 'warn', ico: '!', text: 'Your goal date (' + prettyDate(g.date) + ') passed ' + plural(-days, 'day') + ' ago and ' + money(remaining) + ' is still needed. Set a new target date.' });
    } else if (days === 0) {
      out.push({ tone: 'warn', ico: '!', text: money(remaining) + ' still needed and today is the last day of your goal.' });
    } else {
      var perDay = Math.ceil(remaining / days);
      out.push({
        tone: days <= 7 ? 'warn' : 'info',
        ico: '₹',
        text: 'Save ' + money(perDay) + ' a day to reach ' + money(g.target) + ' in ' + plural(days, 'day') + '.'
      });
    }
  } else if (g.target > 0 && !g.date) {
    out.push({ tone: 'info', ico: 'i', text: 'Add a target date to your goal so MoneyWise can work out the daily amount you need to save.' });
  } else {
    out.push({ tone: 'info', ico: 'i', text: 'No savings goal yet. Set a target amount and a date to track your progress.' });
  }

  /* 2. Category share alert (required: calculated from recorded expenses) */
  var cats = categoryTotals();
  if (cats.length && t.out > 0) {
    var top = cats[0];
    var share = Math.round((top.amount / t.out) * 100);
    out.push({
      tone: share >= 40 ? 'warn' : 'info',
      ico: '%',
      text: top.name + ' is ' + share + '% of your spending (' + money(top.amount) + ' of ' + money(t.out) + ').'
    });
    if (cats[1] && cats[1].amount > 0) {
      var second = Math.round((cats[1].amount / t.out) * 100);
      if (second >= 20) {
        out.push({ tone: 'info', ico: '%', text: 'Next is ' + cats[1].name + ' at ' + second + '% of your spending.' });
      }
    }
  }

  /* 3. Monthly budget alert (bonus feature) */
  if (state.budget > 0) {
    var spent = monthSpent();
    var used = Math.round((spent / state.budget) * 100);
    if (spent > state.budget) {
      out.push({ tone: 'warn', ico: '!', text: 'Over budget: you have spent ' + money(spent) + ' of your ' + money(state.budget) + ' monthly budget (' + used + '%).' });
    } else if (used >= 80) {
      out.push({ tone: 'warn', ico: '!', text: used + '% of your monthly budget used. Only ' + money(state.budget - spent) + ' left for the rest of this month.' });
    } else {
      out.push({ tone: 'good', ico: '✓', text: money(state.budget - spent) + ' left in this month\'s budget (' + used + '% used).' });
    }
  }

  /* 4. Inactivity alert (uses dates) */
  var gap = daysSinceLastEntry();
  if (gap === null) {
    out.push({ tone: 'info', ico: 'i', text: 'No entries yet. Add the money you received and what you spent to get started.' });
  } else if (gap >= 5) {
    out.push({ tone: 'warn', ico: '!', text: 'No entries for ' + plural(gap, 'day') + '. Your balance may be out of date — add anything you spent.' });
  }

  /* 5. No-spend streak (bonus feature) */
  var streak = noSpendStreak();
  if (streak >= 2) {
    out.push({ tone: 'good', ico: '★', text: 'No-spend streak: ' + plural(streak, 'day') + ' without spending.' });
  }

  $('#alerts').innerHTML = out.map(function (a) {
    return '<li class="alert ' + a.tone + '"><span class="ico" aria-hidden="true">' + esc(a.ico) +
      '</span><span>' + esc(a.text) + '</span></li>';
  }).join('');
}

function renderChart() {
  var cats = categoryTotals();
  var t = totals();
  $('#chartTotal').textContent = money(t.out) + ' spent';

  var empty = $('#chartEmpty');
  var chart = $('#chart');
  if (!cats.length) {
    chart.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  var max = cats[0].amount || 1;
  chart.innerHTML = cats.map(function (c) {
    var pct = Math.round((c.amount / t.out) * 100);
    var width = Math.max(3, Math.round((c.amount / max) * 100));
    return '<div class="bar-row">' +
      '<span class="bar-name">' + esc(c.name) + ' · ' + pct + '%</span>' +
      '<span class="bar-amount">' + esc(money(c.amount)) + '</span>' +
      '<span class="bar-track"><span class="bar-fill" style="width:' + width + '%"></span></span>' +
      '</div>';
  }).join('');
}

function renderTips(t) {
  var tips = [];
  var cats = categoryTotals();
  var g = state.goal;
  var saved = Math.max(0, t.balance);

  if (cats.length && t.out > 0) {
    var top = cats[0];
    var share = Math.round((top.amount / t.out) * 100);
    if (share >= 30) {
      tips.push('“' + top.name + '” is your biggest expense at ' + share + '%. Cutting it by a third would save about ' + money(Math.round(top.amount / 3)) + '.');
    }
  }

  if (g.target > 0) {
    var remaining = Math.max(0, g.target - saved);
    if (remaining > 0) {
      var days = g.date ? dayDiff(todayISO(), g.date) : 0;
      if (days > 0) {
        tips.push('Put ' + money(Math.ceil(remaining / days)) + ' aside first each day, before you spend anything else.');
      } else {
        tips.push(money(remaining) + ' left to reach your goal — set a target date to turn that into a daily amount.');
      }
    } else {
      tips.push('You have met your goal. Keep the balance untouched and set the next target.');
    }
  }

  var week = last7Spent();
  if (week === 0 && state.entries.length) {
    tips.push('Nothing spent in the last 7 days. That is ' + plural(noSpendStreak(), 'day') + ' of no-spend.');
  } else if (week > 0) {
    tips.push('You spent ' + money(week) + ' in the last 7 days — about ' + money(Math.round(week / 7)) + ' a day.');
  }

  if (state.budget > 0) {
    var left = state.budget - monthSpent();
    tips.push(left > 0
      ? 'This month you can still spend ' + money(left) + ' and stay inside your budget.'
      : 'You are ' + money(-left) + ' over this month\'s budget. Try a no-spend day to recover.');
  } else {
    tips.push('Set a monthly spending budget above to get a warning before you overspend.');
  }

  tips.push('Record every expense on the day it happens — small snacks add up faster than they feel.');

  $('#tips').innerHTML = tips.slice(0, 4).map(function (text, i) {
    return '<li class="tip"><span class="ico" aria-hidden="true">' + (i + 1) + '</span><span>' + esc(text) + '</span></li>';
  }).join('');
}

function filteredEntries() {
  var q = filters.search.trim().toLowerCase();
  return state.entries.filter(function (e) {
    if (filters.category && e.category !== filters.category) return false;
    if (filters.from && e.date < filters.from) return false;
    if (filters.to && e.date > filters.to) return false;
    if (q) {
      var hay = (e.note + ' ' + e.category + ' ' + (e.type === 'in' ? 'received in income' : 'spent out expense')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }).sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    var ia = state.entries.indexOf(a), ib = state.entries.indexOf(b);
    return ib - ia; // later-added first when dates match
  });
}

function renderHistory() {
  var list = filteredEntries();
  var total = state.entries.length;
  var ul = $('#records');
  var emptyEl = $('#recordsEmpty');

  $('#historyCount').textContent = plural(total, 'record');
  $('#tabHistoryCount').textContent = String(total);
  emptyEl.hidden = list.length > 0;
  emptyEl.textContent = total === 0
    ? 'No records yet. Add your first entry above.'
    : 'No records match these filters.';

  ul.innerHTML = list.map(function (e) {
    var isIn = e.type === 'in';
    var note = e.note ? '<div class="rec-note">' + esc(e.note) + '</div>' : '';
    return '<li class="record ' + (isIn ? 'in' : 'out') + '" data-id="' + esc(e.id) + '">' +
      '<div class="rec-main">' +
        '<div class="rec-title">' + esc(e.category) + '</div>' +
        '<div class="rec-meta">' + esc(prettyDate(e.date)) + ' · ' + (isIn ? 'Received' : 'Spent') + '</div>' +
        note +
      '</div>' +
      '<div class="rec-amount">' + (isIn ? '+' : '−') + esc(money(e.amount)) + '</div>' +
      '<div class="rec-actions">' +
        '<button type="button" data-act="edit" aria-label="Edit ' + esc(e.category) + ' entry of ' + esc(money(e.amount)) + '">Edit</button>' +
        '<button type="button" data-act="del" class="del" aria-label="Delete ' + esc(e.category) + ' entry of ' + esc(money(e.amount)) + '">Delete</button>' +
      '</div>' +
    '</li>';
  }).join('');

  var sum = totals(list);
  $('#filterSummary').textContent = (filters.category || filters.from || filters.to || filters.search)
    ? 'Showing ' + list.length + ' of ' + total + ' records · in ' + money(sum.in) + ' · out ' + money(sum.out) + ' · net ' + money(sum.balance)
    : total + ' records · in ' + money(sum.in) + ' · out ' + money(sum.out) + ' · net ' + money(sum.balance);
}

/* ---------------- category selects ---------------- */

function fillCategorySelect(select, type, keepFirst) {
  var current = select.value;
  var html = keepFirst ? '<option value="">' + keepFirst + '</option>' : '';
  var all = CATEGORIES.in.concat(CATEGORIES.out);
  var list = type ? CATEGORIES[type] : all;
  html += list.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
  select.innerHTML = html;
  if (current && Array.prototype.some.call(select.options, function (o) { return o.value === current; })) {
    select.value = current;
  }
}

function currentType() {
  var checked = document.querySelector('input[name="type"]:checked');
  return checked ? checked.value : 'out';
}

/* ---------------- tabs ---------------- */

var TABS = ['home', 'entry', 'coach', 'history'];
var currentTab = 'home';

function setTab(name, focusPanel) {
  if (TABS.indexOf(name) === -1) name = 'home';
  currentTab = name;
  TABS.forEach(function (t) {
    var btn = $('#tab-' + t);
    var panel = $('#panel-' + t);
    var on = t === name;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    btn.setAttribute('tabindex', on ? '0' : '-1');
    panel.hidden = !on;
  });
  if (focusPanel) {
    var p = $('#panel-' + name);
    if (p) p.focus({ preventScroll: true });
  }
}

/* ---------------- entry form ---------------- */

function showError(msg) {
  var el = $('#entryError');
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = msg;
  el.hidden = false;
}

function resetForm() {
  editingId = null;
  $('#entryForm').reset();
  $('#entryId').value = '';
  $('#date').value = todayISO();
  document.querySelector('input[name="type"][value="out"]').checked = true;
  fillCategorySelect($('#category'), 'out');
  $('#category').value = 'Snacks & food';
  $('#submitBtn').textContent = 'Add entry';
  $('#formMode').textContent = 'New';
  $('#formTitle').textContent = 'Add an entry';
  $('#cancelEditBtn').hidden = true;
  showError('');
  $all('#entryForm .invalid').forEach(function (el) { el.classList.remove('invalid'); });
}

function validateEntry(data) {
  var errors = [];
  $all('#entryForm .invalid').forEach(function (el) { el.classList.remove('invalid'); });

  var d = parseISO(data.date);
  if (!data.date) { errors.push('Choose a date.'); $('#date').classList.add('invalid'); }
  else if (!d) { errors.push('That date does not exist. Check the day and month.'); $('#date').classList.add('invalid'); }
  else if (data.date > todayISO()) { errors.push('The date cannot be in the future.'); $('#date').classList.add('invalid'); }
  else if (data.date < '2000-01-01') { errors.push('Choose a date from the year 2000 onwards.'); $('#date').classList.add('invalid'); }

  if (!(data.type === 'in' || data.type === 'out')) { errors.push('Choose whether the money came in or went out.'); }

  var catList = CATEGORIES[data.type] || [];
  if (!data.category) { errors.push('Choose a category.'); $('#category').classList.add('invalid'); }
  else if (catList.indexOf(data.category) === -1) { errors.push('Choose a category from the list.'); $('#category').classList.add('invalid'); }

  var amtRaw = String(data.amountRaw || '').trim();
  var amt = Number(amtRaw);
  if (!amtRaw) { errors.push('Enter the amount.'); $('#amount').classList.add('invalid'); }
  else if (!isFinite(amt)) { errors.push('Amount must be a number.'); $('#amount').classList.add('invalid'); }
  else if (amt <= 0) { errors.push('Amount must be more than ₹0.'); $('#amount').classList.add('invalid'); }
  else if (amt > MAX_AMOUNT) { errors.push('Amount is too large (maximum ' + money(MAX_AMOUNT) + ').'); $('#amount').classList.add('invalid'); }
  else if (/\.\d{3,}/.test(amtRaw)) {
    errors.push('Use at most 2 decimal places (for example 99.50).'); $('#amount').classList.add('invalid');
  }

  if (data.note.length > 60) { errors.push('Keep the note under 60 characters.'); $('#note').classList.add('invalid'); }

  return errors;
}

function handleEntrySubmit(ev) {
  ev.preventDefault();
  var data = {
    date: $('#date').value,
    type: currentType(),
    category: $('#category').value,
    amountRaw: $('#amount').value,
    note: $('#note').value.trim()
  };

  var errors = validateEntry(data);
  if (errors.length) {
    showError(errors[0] + (errors.length > 1 ? ' (' + (errors.length - 1) + ' more problem' + (errors.length > 2 ? 's' : '') + ' to fix.)' : ''));
    var first = $('#entryForm .invalid');
    if (first) first.focus();
    return;
  }
  showError('');

  var amount = Math.round(Number(data.amountRaw) * 100) / 100;

  if (editingId) {
    var idx = state.entries.findIndex(function (e) { return e.id === editingId; });
    if (idx !== -1) {
      state.entries[idx] = Object.assign({}, state.entries[idx], {
        date: data.date, type: data.type, category: data.category, amount: amount, note: data.note
      });
    }
    toast('Entry updated');
  } else {
    state.entries.push({
      id: uid(),
      date: data.date,
      type: data.type,
      category: data.category,
      amount: amount,
      note: data.note,
      createdAt: Date.now()
    });
    toast('Entry added');
  }

  save();
  resetForm();
  render();
}

function startEdit(id) {
  var e = state.entries.find(function (x) { return x.id === id; });
  if (!e) return;
  editingId = id;
  $('#entryId').value = id;
  $('#date').value = e.date;
  document.querySelector('input[name="type"][value="' + e.type + '"]').checked = true;
  fillCategorySelect($('#category'), e.type);
  $('#category').value = e.category;
  $('#amount').value = e.amount;
  $('#note').value = e.note;
  $('#submitBtn').textContent = 'Save changes';
  $('#formMode').textContent = 'Editing';
  $('#formTitle').textContent = 'Edit entry';
  $('#cancelEditBtn').hidden = false;
  showError('');
  setTab('entry');
  $('#formTitle').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#date').focus();
}

function deleteEntry(id) {
  var e = state.entries.find(function (x) { return x.id === id; });
  if (!e) return;
  var ok = window.confirm('Delete this entry?\n\n' + e.category + ' · ' + money(e.amount) + ' · ' + prettyDate(e.date));
  if (!ok) return;
  state.entries = state.entries.filter(function (x) { return x.id !== id; });
  if (editingId === id) resetForm();
  save();
  render();
  toast('Entry deleted');
}

/* ---------------- goal form ---------------- */

var editingGoal = false;

function openGoalForm() {
  editingGoal = true;
  $('#goalForm').hidden = false;
  $('#goalTarget').value = state.goal.target || '';
  $('#goalDate').value = state.goal.date || '';
  $('#budget').value = state.budget || '';
  $('#goalError').hidden = true;
  $('#editGoalBtn').textContent = 'Close';
  $('#editGoalBtn').setAttribute('aria-expanded', 'true');
  $('#goalTarget').focus();
}

function closeGoalForm() {
  editingGoal = false;
  $('#goalForm').hidden = true;
  $('#editGoalBtn').textContent = 'Set goal';
  $('#editGoalBtn').setAttribute('aria-expanded', 'false');
  $('#goalError').hidden = true;
}

function handleGoalSubmit(ev) {
  ev.preventDefault();
  var target = Number($('#goalTarget').value);
  var date = $('#goalDate').value;
  var budgetRaw = $('#budget').value;
  var budget = budgetRaw === '' ? 0 : Number(budgetRaw);
  var err = $('#goalError');

  function fail(msg) { err.textContent = msg; err.hidden = false; }

  if (!isFinite(target) || target <= 0) return fail('Enter a target amount greater than ₹0.');
  if (target > MAX_AMOUNT) return fail('Target is too large (maximum ' + money(MAX_AMOUNT) + ').');
  if (!date) return fail('Choose a target date.');
  if (!parseISO(date)) return fail('That date does not exist. Check the day and month.');
  if (date < todayISO()) return fail('Choose today or a later date for your goal.');
  if (!isFinite(budget) || budget < 0) return fail('Monthly budget must be ₹0 or more.');
  if (budget > MAX_AMOUNT) return fail('Budget is too large.');

  state.goal = { target: Math.round(target * 100) / 100, date: date };
  state.budget = Math.round(budget * 100) / 100;
  save();
  closeGoalForm();
  render();
  toast('Goal saved');
}

/* ---------------- filters ---------------- */

function applyFilters() {
  filters.category = $('#filterCategory').value;
  filters.from = $('#filterFrom').value;
  filters.to = $('#filterTo').value;
  filters.search = $('#filterSearch').value;
  renderHistory();
}

/* ---------------- demo / backup / reset ---------------- */

function loadDemo() {
  if (state.entries.length && !window.confirm('Replace the current ' + state.entries.length + ' entries with sample data?')) return;

  function back(n) {
    var d = new Date();
    d.setDate(d.getDate() - n);
    return isoOf(d);
  }
  function ahead(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    return isoOf(d);
  }

  var demo = [
    [back(9), 'in', 'Pocket money', 1500, 'Monthly pocket money from Papa'],
    [back(8), 'out', 'Snacks & food', 120, 'Canteen lunch'],
    [back(6), 'out', 'Travel', 60, 'Bus to coaching class'],
    [back(5), 'in', 'Gift', 300, 'Birthday money from Aunt'],
    [back(4), 'out', 'Books & stationery', 450, 'Maths workbook'],
    [back(3), 'out', 'Snacks & food', 90, 'Samosa and tea'],
    [back(2), 'out', 'Mobile & internet', 199, 'Data pack'],
    [back(1), 'out', 'Games & fun', 200, 'Movie with friends']
  ];

  state.entries = demo.map(function (row, i) {
    return { id: uid() + i, date: row[0], type: row[1], category: row[2], amount: row[3], note: row[4], createdAt: Date.now() + i };
  });
  state.goal = { target: 2000, date: ahead(20) };
  state.budget = 1200;
  save();
  resetForm();
  render();
  toast('Sample data loaded');
}

function exportData() {
  var payload = JSON.stringify({ app: 'MoneyWise', build: BUILD, exportedAt: new Date().toISOString(), data: state }, null, 2);
  var blob = new Blob([payload], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'moneywise-backup-' + todayISO() + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  toast('Backup downloaded');
}

function importData(file) {
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(String(reader.result));
      var data = parsed && parsed.data ? parsed.data : parsed;
      if (!data || !Array.isArray(data.entries)) throw new Error('Not a MoneyWise backup file.');
      state.entries = data.entries.map(function (e) {
        return {
          id: e.id || uid(),
          date: e.date,
          type: e.type === 'in' ? 'in' : 'out',
          category: String(e.category || 'Other'),
          amount: Math.abs(Number(e.amount)) || 0,
          note: String(e.note || ''),
          createdAt: Number(e.createdAt) || Date.now()
        };
      }).filter(function (e) { return parseISO(e.date) && e.amount > 0; });
      if (data.goal) state.goal = { target: Number(data.goal.target) || 0, date: parseISO(data.goal.date) ? data.goal.date : '' };
      state.budget = Math.max(0, Number(data.budget) || 0);
      save();
      render();
      toast('Backup restored: ' + plural(state.entries.length, 'entry', 'entries'));
    } catch (e) {
      toast('Could not read that file: ' + e.message);
    }
  };
  reader.onerror = function () { toast('Could not read that file.'); };
  reader.readAsText(file);
}

function resetAll() {
  if (!state.entries.length && !state.goal.target) { toast('Nothing to delete'); return; }
  if (!window.confirm('Delete all entries, the goal and the budget from this browser? This cannot be undone.')) return;
  state = { entries: [], goal: { target: 0, date: '' }, budget: 0, seq: 1 };
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  closeGoalForm();
  resetForm();
  render();
  toast('All data deleted');
}

/* ---------------- wiring ---------------- */

function init() {
  load();

  fillCategorySelect($('#filterCategory'), null, 'All categories');
  $('#date').max = todayISO();
  resetForm(); // today's date, "Spent" selected, category list matching the type

  $('#entryForm').addEventListener('submit', handleEntrySubmit);

  $all('input[name="type"]').forEach(function (r) {
    r.addEventListener('change', function () {
      var type = currentType();
      fillCategorySelect($('#category'), type);
      $('#category').selectedIndex = 0;
    });
  });

  $('#cancelEditBtn').addEventListener('click', function () { resetForm(); });

  TABS.forEach(function (t) {
    var btn = $('#tab-' + t);
    btn.addEventListener('click', function () { setTab(t); });
    btn.addEventListener('keydown', function (ev) {
      var i = TABS.indexOf(t);
      var next = null;
      if (ev.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length];
      else if (ev.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length];
      else if (ev.key === 'Home') next = TABS[0];
      else if (ev.key === 'End') next = TABS[TABS.length - 1];
      if (next) {
        ev.preventDefault();
        setTab(next);
        $('#tab-' + next).focus();
      }
    });
  });

  $('#records').addEventListener('click', function (ev) {
    var btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    var li = btn.closest('.record');
    if (!li) return;
    var id = li.getAttribute('data-id');
    if (btn.getAttribute('data-act') === 'edit') startEdit(id);
    else deleteEntry(id);
  });

  $('#editGoalBtn').addEventListener('click', function () {
    if (editingGoal) closeGoalForm(); else openGoalForm();
  });
  $('#cancelGoalBtn').addEventListener('click', closeGoalForm);
  $('#goalForm').addEventListener('submit', handleGoalSubmit);

  ['#filterCategory', '#filterFrom', '#filterTo'].forEach(function (sel) {
    $(sel).addEventListener('change', applyFilters);
  });
  $('#filterSearch').addEventListener('input', applyFilters);
  $('#clearFilters').addEventListener('click', function () {
    $('#filterCategory').value = '';
    $('#filterFrom').value = '';
    $('#filterTo').value = '';
    $('#filterSearch').value = '';
    applyFilters();
  });

  $('#demoBtn').addEventListener('click', loadDemo);
  $('#exportBtn').addEventListener('click', exportData);
  $('#importFile').addEventListener('change', function (ev) {
    if (ev.target.files && ev.target.files[0]) importData(ev.target.files[0]);
    ev.target.value = '';
  });
  $('#resetBtn').addEventListener('click', resetAll);

  if (!storageOK) toast('Browser storage is blocked, so entries will not be saved after refresh.');

  setTab('home');
  render();
  console.log('MoneyWise ' + BUILD + ' ready');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
