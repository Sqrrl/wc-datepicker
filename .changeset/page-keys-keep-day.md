---
'wc-datepicker': patch
---

Keep the day of month when navigating with <kbd>Page up</kbd>/<kbd>Page down</kbd> (with <kbd>Shift</kbd>: one year), as described in the [WAI-ARIA APG date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/). If the target month is shorter, the cursor moves to its last day. If the target date is disabled or outside `minDate`/`maxDate`, the cursor moves to the closest available date in the target month.
