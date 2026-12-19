---
'wc-datepicker': patch
---

Fix repeated weekday headers in locales such as Vietnamese. When truncation produces duplicate labels, use narrow weekday names if all seven are distinct and fit within three characters.
