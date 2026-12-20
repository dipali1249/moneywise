# Submission checklist — MoneyWise (IAIB 2026)

Deadline: **19 December 2026, 11:59 PM IST**. Grand finale shortlist: 27 December 2026.
Keep the live link working until 27 December 2026.

---

## 1. The three things you must submit

| # | What | Status | What to do |
| --- | --- | --- | --- |
| 1 | **Public GitHub repository** with all app code and a README (description, features, screenshots, tools used) | Code and README are ready in this folder | Create a public repo, upload every file **including the `screenshots/` folder**, and check the README renders on GitHub |
| 2 | **Live app link** that opens without login | Not done yet — needs publishing | Drag this folder onto <https://app.netlify.com/drop>, or use GitHub Pages (steps in README). Open the link in an incognito window to confirm it loads with no sign-in |
| 3 | **2–3 minute explanation video**, Unlisted YouTube or Google Drive link, English or Hindi | Not done yet — script below | Record on your phone or with a screen recorder, keep it under 3 minutes, set the video to *Unlisted* (not Private), test the link in incognito |

Do not put passwords, API keys or tokens in the repository. This app has none.

---

## 2. Where each required feature lives in the code

| Feature | Code | What a judge will see |
| --- | --- | --- |
| **F1** Add an entry | `index.html` (entry form) · `app.js:523` `validateEntry` · `app.js:554` `handleEntrySubmit` | Try a blank amount, `-50`, a future date or a missing category — each is refused with a message and the bad field is highlighted |
| **F2** Saved history | `app.js:93` `load` · `app.js:132` `save` · `app.js:444` `renderHistory` | Add an entry, refresh the page (F5 or Ctrl+R) — it is still there. Newest first |
| **F3** Edit and delete | `app.js:601` `startEdit` · `app.js:623` `deleteEntry` | Edit an amount and watch every total, the chart, the bar and the alerts move at once; delete and watch them move back |
| **F4** Filter or search | `app.js:426` `filteredEntries` · `app.js:685` `applyFilters` | Open the **History** tab, then pick a category, set a date range, or type in Search; the count and totals line updates |
| **F5** Goal and dashboard | `app.js:232` `renderGoal` · `app.js:349` `renderChart` · goal form in `index.html` | Three totals on every screen; the **Home** tab shows the category chart, the progress bar with % and "₹X to go" |
| **F6** Smart alerts | `app.js` `renderAlerts` | Twelve ranked signals — "Save ₹66 a day to reach ₹2,000 in 20 days.", "Books & stationery is 40% of your spending.", "You spent ₹999 in the last 7 days — about 8.3 times the ₹120 of the 7 days before.", "At this month's pace you will spend about ₹1,734 — ₹534 over your budget." They all change as entries change, and four of them use dates |

Bonus: monthly budget alert with a pace projection, no-spend streak, goal-reached state, the
money coach (three figures plus up to five tips), JSON backup/restore, dark mode.

---

## 3. Video script (2 minutes 50 seconds, well inside the 3 minute limit)

| Time | Say / show |
| --- | --- |
| 0:00 | "Hi, I'm ___. I built MoneyWise for the IAIB problem statement: a money tracker for students who get pocket money and want to save for something." Show the empty app on your phone or laptop |
| 0:20 | "Students lose track of small spends — snacks, bus fare — and a savings target feels impossible without knowing what is left each day. MoneyWise answers three questions: where did my money go, how much is left, and how much must I save each day." |
| 0:50 | **F1** — Add an entry: pick a date, choose *Received* or *Spent*, choose a category, type an amount, add a note. Then show a rejected input: type `-100` or a future date, show the error. |
| 1:10 | **F2** — Refresh the page. The entry is still there. "Everything is saved in the browser, no account needed." |
| 1:25 | **F3** — Edit that entry's amount, point at the totals and chart changing. Delete it, totals change again. |
| 1:40 | **F4** — Filter by category *Snacks & food*, then set a date range, then type in Search, then Clear. |
| 1:55 | **F5** — Set the goal (₹2,000 by 31 January). Point at the progress bar and the three totals. |
| 2:10 | **F6** — Read the two alerts out loud, then add a big expense and show them change. |
| 2:25 | "How I built it: plain HTML, CSS and JavaScript, no libraries, data in localStorage, and the layout is mobile-first." Mention one problem you solved — for example: "The first version showed the wrong category list when I switched from Spent to Received; I fixed it so the category list always matches the type." |
| 2:40 | "Next I would add monthly budgets per category and a weekly summary notification." |

Show your face only if you want to. Speak clearly; do not rush the feature demos.

---

## 4. Test before you submit (10 minutes)

Open the live link in a **private/incognito window** and do this once on a laptop and once on a
phone:

1. The page loads with no login and no error.
2. **Add entry** with a blank amount → error shown. With `-50` → error. With tomorrow's date → error.
3. Add a valid *Spent* entry of ₹100 → balance drops by ₹100, chart shows the category.
4. Refresh → the entry is still listed.
5. **Edit** it to ₹200 → totals and chart update. **Delete** it → they revert.
6. Tap through all four tabs (**Home**, **Add entry**, **Money coach**, **History**) → each shows one section and the Home tab is active on load. In **History**, filter by category and by a date range → the list shrinks; **Clear** → it returns. Then tap **Edit** on a record → the app jumps to the **Add entry** tab with that record loaded.
7. On the **Home** tab, tap **Set goal** and set a goal (₹2,000 by a date 20 days ahead) → progress bar and "Save ₹X a day" alert appear.
8. Add a large expense → the alert text changes.
9. On the phone: nothing scrolls sideways, buttons are easy to tap, the form is usable with the keyboard open.
10. Open the video link and the repository link in incognito too — both must work without your account.

---

## 5. Marks map (100 total)

| Criterion | Marks | Where it is covered |
| --- | --- | --- |
| Six required features work | 36 | All six above, on laptop and phone |
| Correct results and validation | 12 | `validateEntry`, `totals`, `renderGoal`, alert formulas |
| How well the app solves the problem | 12 | Goal + date + daily saving amount, category insight, balance |
| Design, usability, mobile experience | 12 | Mobile-first layout, 44 px targets, light/dark, plain language |
| Code and GitHub repository | 10 | Small readable files, comments, README with screenshots and tools |
| Explanation video | 13 | Script above |
| Optional extras | 5 | Budget, no-spend streak, milestones, money coach, backup/restore |
