# YouTube Feed Purifier

De-emphasize sponsored content, videos with low view counts, and outdated uploads on YouTube.

**Why**: the modern YouTube feed is a mess. Between relentless "Sponsored" posts, videos with double-digit views, and years-old uploads, finding something relevant is difficult. 
This tool doesn't hide them entirely (which can break the layout) but instead greys them out and disables them to reduce visual distraction.

### Easy Install
Install the script directly via Greasy Fork:
[link](https://greasyfork.org/en/scripts/561303-youtube-feed-purifier).

### Manual Install
1. Install a UserScript manager extension such as Tampermonkey, Violentmonkey, or Greasemonkey.
2. Create a new script in your manager's dashboard.
3. Copy the full content of `script.js` into the editor.
4. Save the script and refresh YouTube.

## Preview

### Filtering Results
The purifier identifies unwanted videos, greying them out and disabling clicks to keep the focus on relevant content.

![Filtering Result](screenshots/result.png)


### Settings Interface
The script includes a built-in settings modal to customize filtering thresholds and toggle features.

![Settings Interface](screenshots/settings.png)

## Disclaimer

This script interacts directly with the YouTube DOM. Significant updates to YouTube's site layout may cause the filters to fail until the script is updated to match the new structure.

## AI Notice

This project was developed with the assistance of Artificial Intelligence.

## License

MIT