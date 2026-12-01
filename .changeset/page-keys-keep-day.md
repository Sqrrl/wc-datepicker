---
'wc-datepicker': patch
---

Keep the day of month when navigating with <kbd>Page up</kbd>/<kbd>Page down</kbd> (with <kbd>Shift</kbd>: one year), as described in the [WAI-ARIA APG date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/). If the target month is shorter, the cursor moves to its last day. If the target date is disabled or outside `minDate`/`maxDate`, the cursor moves to the closest available date in the target month.

The previous/next month buttons now also keep the day of month instead of moving to the 1st, and the previous/next year buttons no longer turn 29 Feb into 1 Mar. All of them stay within `minDate`/`maxDate` like the month select and year input. The buttons, the month select and the year input move the cursor to the closest available date in the target month. If all dates in that month are disabled, they still change the month.
