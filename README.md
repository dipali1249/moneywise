# MoneyWise — Pocket Money &amp; Savings Tracker

A single-page, offline-first web app that helps students record pocket money and expenses,
see where their money goes, and reach a savings goal by a target date.

Built for the **IAIB 2026** problem statement: *"Build a browser-based money tracker that helps
students record pocket money received and expenses, understand spending categories, and make
progress towards a savings goal with a target date."*

No login. No server. No build step. All data stays in the browser (`localStorage`).

---

## Quick start

**Open it locally**

1. Download or clone this folder.
2. Double-click `index.html` (or open it in any modern browser).

**Run it from a local server** (optional, useful on a phone in the same Wi-Fi)

```bash
cd moneywise
python3 -m http.server 8000
# then open http://localhost:8000
```

**Publish it free (live link for submission)**

- **GitHub Pages** — push this folder to a public repository → *Settings → Pages → Source: Deploy from a branch → `main` / `root`* → your app is at `https://<username>.github.io/<repo>/`.
- **Netlify Drop** — drag this folder onto <https://app.netlify.com/drop>. You get a public URL in seconds.
- **Vercel / Cloudflare Pages** — import the repository, framework preset "Other", no build command, output directory `/`.

There are no secrets, keys or environment variables anywhere in this project.

---

## Screenshots

| Phone (390 px) | Desktop (1280 px) |
| --- | --- |
| ![Phone view](screenshots/phone-top.png) | ![Desktop view](screenshots/desktop.png) |

The bottom half of the app is split into three tabs — **Add entry**, **Money coach** and
**History** — so the dashboard stays at the top and only one section is open at a time.

![Money coach tab](screenshots/phone-coach.png)

Full-length captures: [`screenshots/phone-full.png`](screenshots/phone-full.png),
[`screenshots/tablet-full.png`](screenshots/tablet-full.png).

---

## The six required features

| ID | Feature | How it works in MoneyWise |
| --- | --- | --- |
| **F1** | Add an entry | Form with date, money in/out, category, amount and an optional note. Every field is validated before saving: blank amount, `0`, negative numbers, non-numeric text, more than 2 decimal places, an amount above ₹1,00,00,000, a missing category, a category that does not match the in/out type, a future date, a date before 2000, and impossible dates such as 30 February are all rejected with a readable message. Invalid fields are outlined and focused. |
| **F2** | Saved history | Every record is written to `localStorage` under the key `moneywise.v1` and is reloaded on the next visit — it survives refresh, closing the tab and reopening the browser. History is listed newest first (by date, then by the order added). |
| **F3** | Edit and delete | Each row has **Edit** (loads the record into the form, button becomes *Save changes*) and **Delete** (asks for confirmation). Totals, chart, progress bar, alerts and tips are recalculated and redrawn on the same tick. |
| **F4** | Filter or search | Filter by category, by a *from*–*to* date range, and a free-text search over the note and category. A summary line shows how many records are shown and their in/out/net totals. **Clear** resets all filters. |
| **F5** | Goal and dashboard | Set a target amount and target date (plus an optional monthly budget). The dashboard shows money received, money spent and current balance, a category chart, and a progress bar with the percentage and the amount still to go. |
| **F6** | Smart alerts | At least two messages that change with the data, at least one date-based. See the table below. |

### What the alerts say

1. **Date-based savings alert** — `Save ₹66 a day to reach ₹2,000 in 20 days.`
   Formula: `ceil((target − balance) / days remaining)`. Handles the last day, a passed goal
   date, a reached goal, and a goal with no date.
2. **Category share alert** — `Books & stationery is 40% of your spending (₹450 of ₹1,119).`
   Formula: `category spend ÷ total spend`, from the recorded expenses. A second line appears
   for the next-largest category when it is 20% or more.
3. **Budget alert** (bonus) — how much of this month's budget is used and what is left, or how
   far over budget the user is.
4. **Inactivity alert** — `No entries for 6 days…` when the latest record is 5 or more days old.
5. **No-spend streak** (bonus) — consecutive days with no expenses, counted back from today.

---

## Bonus features (optional marks)

- **Monthly spending budget** with 80% and 100% warnings.
- **No-spend streak** counter and alert.
- **Savings milestones** — the progress bar turns green at 100%, and the goal card switches to
  a "goal reached" message.
- **Money coach** — four short, rule-based tips built from the student's own numbers (biggest
  category and what cutting a third would save, the daily amount to put aside first, last 7
  days of spending, budget left). No AI service is called; the tips are plain rules over the
  local data, and the card says "Rule-based tips".
- **Extras** — export a JSON backup, import it back, "Load sample data" for quick testing,
  light and dark themes that follow the device setting, and full keyboard/screen-reader labels.

---

## How it is built

```
moneywise/
├── index.html   structure of the page
├── styles.css   all styling, mobile-first, light + dark
├── app.js       all logic: storage, validation, calculations, rendering
├── screenshots/ README images
├── README.md    this file
└── SUBMISSION-CHECKLIST.md  feature-to-code map, video script, pre-submit tests
```

- **No libraries, no frameworks, no build tools.** Plain HTML, CSS and JavaScript (ES5-style
  syntax so it runs on older phones too). The chart and progress bar are plain HTML elements,
  not canvas or an image.
- **Storage.** One `localStorage` key, `moneywise.v1`, holding
  `{ entries: [...], goal: { target, date }, budget, seq }`. Each entry is
  `{ id, date: "YYYY-MM-DD", type: "in" | "out", category, amount, note, createdAt }`.
  If storage is blocked (private mode with cookies disabled), the app still runs and says so.
- **Money handling.** Amounts are stored as numbers and rounded to 2 decimals; display uses the
  Indian grouping format (`₹1,80,000` style) through `Intl.NumberFormat('en-IN')`.
- **Dates.** Stored as `YYYY-MM-DD` and compared as whole UTC days, so the "days left" and
  "days since" figures never drift by timezone or daylight saving.
- **Layout.** The dashboard (totals, goal, alerts, chart) is always visible; the form, the coach
  tips and the record list live in three tabs below it. On a phone the tabs sit side by side and
  the form is one field per row; from 960 px the dashboard becomes two columns, the entry form
  uses two fields per row, and the tab bar stays a compact segmented control.
  Tap targets are at least 44 px, and the layout has no horizontal scroll at 360 px.

---

## Using the app

1. Open the app — it starts empty.
2. Set the goal (target amount + date) with **Set goal** in the *Savings goal* card.
3. Add money received (pocket money, gift) and money spent (snacks, travel) with **Add entry**.
4. Watch the totals, chart, progress bar and alerts update after every add, edit or delete.
5. Switch tabs: **Money coach** for tips built from your numbers, **History** for every record
   with filters, edit and delete. Tapping **Edit** in History jumps back to the Add entry tab
   with that record loaded.
6. Press **Load sample data** to see the app with fictional entries (₹1,800 received, ₹1,119
   spent, a ₹2,000 goal 20 days away). **Delete all data** removes everything.

Only fictional data should be entered — this is a demo app, not a place for real personal or
financial details.

---

## Tools and libraries used

- **Libraries:** none. No jQuery, no chart library, no CSS framework, no fonts loaded from a CDN.
- **App builders:** none — the app is hand-written.
- **AI assistance:** the code was written with the help of **Sarvam AI** (an AI assistant), and
  reviewed and tested as described below. No AI service is used at runtime by the app.
- **Testing tools (development only, not shipped):** headless Chromium driven by
  `puppeteer-core`, plus `node --check` for syntax checking.
- **Fonts:** the device's system font stack.
- **Icons:** plain text and inline SVG, no icon library.

---

## Testing done

Automated browser tests ran against the real page at a 360×800 phone viewport and a 1280×900
desktop viewport, covering 40 checks:

- totals, balance and percentage maths against a known set of entries;
- validation: blank amount, negative amount, future date, invalid category;
- add → reload → data still there; edit → totals change; delete → totals change back;
- category filter, date-range filter, text search and clear;
- goal form: hidden until opened, saved percentage, past date rejected;
- type toggle switching the category list, on touch events;
- no console errors, no horizontal overflow at 360 px.

---

## Known limitations

- Data lives in one browser on one device — there is no sync between phone and laptop, and
  clearing site data deletes it. The JSON export/import is the manual backup path.
- "Savings" is taken to be the current balance (money received minus money spent). The app does
  not model money moved into a separate bank or wallet.
- Amounts are capped at ₹1,00,00,000 per entry to catch typos.
- Not tested on a physical phone; layout and touch behaviour were checked in an emulated
  360 px and 390 px mobile viewport.

---

## License

MIT — free to use, change and submit.
