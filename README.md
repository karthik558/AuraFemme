# Aura Femme

Aura Femme is a browser-based period tracker and cycle journal. Record period starts, symptoms, mood and notes, compare cycles, and prepare a PDF for an appointment. You can explore a sample cycle before creating a local profile.

**Calendar estimates cannot confirm ovulation, calculate an individual pregnancy probability, or tell you when unprotected sex is safe.** Do not use this app as contraception or for diagnosis.

## Run locally

Use Node.js 22.13+ or a current Node.js 24 release with npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. There is no application server, database or API key to configure.

| Command | Purpose |
| --- | --- |
| `npm test` | Run Node tests for date arithmetic, cycle boundaries, history and backup validation |
| `npm run lint` | Check TypeScript and React with ESLint |
| `npm run typecheck` | Check TypeScript project references |
| `npm run build` | Type-check and generate the static site, service worker and manifest in `dist/` |
| `npm run preview` | Serve the production build locally |

For production, serve `dist/` at the site root over HTTPS. Configure the host to return `index.html` for unknown page paths to enable the in-app recovery screen. The service worker precaches application assets after a successful production visit. Browser data is tied to the site origin, including its port.

## Using the tracker

1. Open **Create profile** and enter the first day of the latest period, usual durations and tracking goal. The sample profile disables entry saves.
2. The dashboard shows a greeting, biological insight, cycle day, estimated phase, ovulation and next period. Under **Biological inputs**, preview a goal or duration change, then use **Save details**. Open **Cycle** in the header on smaller screens. The custom date picker supports jumping by month and year. Dashboard shortcuts lead to the phase breakdown or cycle history, symptom radar and counts, an expandable anatomy guide for each phase, and illustrative hormone curves. Use **Log today** or choose a calendar date to record symptoms, mood and notes. Open a saved entry to edit or delete it.
3. Use **Past period log → + Add date** to enter any known start up to today, in any order. Choosing a different **Last period start** also offers **Add start** to preserve the existing dates or **Correct** to replace the latest one when possible. When a new period begins, choose its date in **Calendar** and select **Record period start**. If you already logged the wrong day, select the correct day within 20 days of the latest start and choose **Move start**. For larger corrections, use **Edit cycle**. Recording a new start preserves the previous one. Multiple starts can occur within the same calendar month.
4. Use **History** to search entries, review recorded intervals and filter by cycle or the last seven days. Select an earlier start to remove it. Daily notes survive changes to period dates.
5. **Safety** marks the selected date and estimated fertile window on a cycle timeline and hormone illustration. With eligible past cycles, it also compares their estimated windows. Choose **Include in report** to carry the comparison into the PDF preview.
6. In **Reports**, select the cycles whose entries should appear. The current summary stays visible. You can toggle phase maps, symptom counts and the hormone illustration. The curves use relative units for education and do not represent personal measurements. Personal notes are off by default. Review the preview for sensitive information before downloading.
7. **Reference** provides searchable reading topics in English, Malayalam, Tamil, Hindi, Spanish and Arabic. Reports offer translated labels in these languages. Some explanations, controls, dates and symptom names remain in English.

Custom menus support arrow keys, typing to find an option, Enter to choose and Escape to close. File access and downloads use the browser’s file controls. Settings contains theme selection, backup controls and profile switching. To delete a profile, switch profiles and select **Delete** beside the saved name. Keyboard shortcuts include 1–6 for navigation, Shift+D for theme, and Ctrl or Command with comma, E or I for settings, export or import. Browser shortcuts may take precedence.

## How estimates work

- Today follows the device’s local calendar. Date-only values use UTC arithmetic to avoid daylight-saving offsets.
- The first period day is day 1. The next estimated period is the start plus the usual cycle length. A start on 20 February 2024 with a 28-day cycle gives 19 March 2024.
- Estimated ovulation day equals cycle length minus luteal length. With 28 and 14 days this is day 14, or 4 March in the example. The displayed window runs from five days before through one day after, bounded by the cycle. It can overlap estimated bleeding.
- The form accepts whole numbers of 21–40 days per cycle, 2–10 days of bleeding and 10–18 days for the luteal phase. These are model limits, not medical thresholds.
- Past intervals use consecutive recorded starts. Only intervals of 21–40 days contribute to the history average and cycle-length chart. Hover over a bar to see its dates and duration.
- For longer gaps, the calendar and History estimate possible missing starts by dividing the gap evenly into whole cycles of 21–40 days. The count uses the recent suggested length, falling back to your configured length. For example, 10 April and 16 May give a 36-day interval. Adding 8 December suggests five possible starts between May and December. These guesses are excluded from records, averages and fertility calculations. Adding an intermediate date recalculates the gaps. History never silently changes the configured length.
- The calendar calculates each month on demand, with no six-cycle cutoff. A solid line marks a recorded start and a dashed line marks an estimated one. **Jump to a date** supports the next ten years. Estimates become less reliable with distance. When a start is due or missing, future period projections remain visible while fertility estimates pause. No forecast becomes a record automatically.
- Recording or moving a start immediately shifts the forecast. **Cycle** suggests a length using the rounded average of eligible intervals among the last six completed cycles. A single interval is tentative. Choose **Preview** and **Save details**, or **Use** in the calendar entry, to apply a suggestion. For example, a 22 November start plus 28 days predicts 20 December. Recording 19 December gives a 27-day interval. With a 27-day setting the next estimate is 15 January.

## Storage and backups

Zustand stores profiles and logs in browser local storage under `aura-femme-storage`. **There is no password protection, app-level encryption or cloud sync.** Anyone with access to this browser profile can view the records. Clearing site data, losing a device or ending a private session can remove the data.

Download a JSON backup for each profile before changing browsers or clearing site data. Restore a complete backup through Settings or the profile chooser. The app validates dates, durations and log structure and opens the backup as a separate profile. A PDF cannot restore a profile. Keep downloads secure. Earlier releases may also have saved legacy browser keys.

## Interface and verification

The opening droplet animation respects reduced-motion preferences. Settings uses left-aligned actions with icons. The overview prioritizes the current cycle and the next expected period. The calendar distinguishes recorded starts, estimates, today and entries. Narrow layouts stack the panels. The bottom bar links to Home, Calendar, History and Reports. More opens Safety, Reference and Settings. Dialogs should scroll independently, close with Escape and preserve keyboard focus. Empty histories, unavailable estimates and invalid inputs should explain what to do next.

When changing the UI, check widths around 320, 390, 768, 1024, 1280 and 1536 pixels in both themes. Check month boundaries, a six-row month, long notes, profile switching, sample mode, backup recovery, report selection and right-to-left reading. Use synthetic data.

The main entry points are `src/App.tsx`, `src/index.css`, `src/App.css`, `src/forms.css`, `src/store.ts`, `src/utils/calculator.ts` and `src/utils/backup.ts`. Screen components live in `src/components/`. The tests in `tests/` verify software behavior. They do not establish clinical accuracy.

© 2026 Karthik Lal. All rights reserved.
