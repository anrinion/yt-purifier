# YouTube Feed Purifier

Filter out sponsored content, videos with low view counts, and outdated uploads.

## Features

* **Sponsored Content Filter:** Detects and hides videos marked as "Sponsored," "#ad," or "Paid Partnership" using three selectable levels of strictness.
* **Low View Count Filter:** Hides videos that fall below a configurable threshold (default is 1,000 views).
* **Old Content Filter:** Automatically hides videos older than a specific number of days (default is 90 days).
* **Scope Control:** Choose whether to apply filters on the Homepage, Subscriptions feed, or Channel pages.
* **Configuration UI:** Includes a built-in settings modal to toggle filters and adjust thresholds in real-time.
* **Statistics Panel:** An optional overlay that displays the number of videos processed and filtered during your session.

## Installation

1.  Install a UserScript manager extension such as Tampermonkey, Violentmonkey, or Greasemonkey.
2.  Create a new script in your manager's dashboard.
3.  Copy the full content of `script.js` into the editor.
4.  Save the script and refresh YouTube.

## Development and AI Notice

This project was developed with the assistance of Artificial Intelligence.

## Disclaimer

This script interacts directly with the YouTube DOM. Significant updates to YouTube's site layout may cause the filters to fail until the script is updated to match the new structure.

## License

MIT