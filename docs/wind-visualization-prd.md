# Homepage wind display

[Live homepage](https://redcable.io/) · [Tracking issue](https://github.com/raycan/raycan.github.io/issues/2)

## What it should show

- **Place:** A fixed point in Minneapolis, not the visitor's location.
- **Speed and direction:** Modeled wind speed in mph. The compass label names where wind comes **from**. The arrow and trails show where air **goes**. For a northwest wind, the label reads **NW**, and the arrow and trails go southeast.
- **Time:** Show **As of** with the provider's reading time in Central Time. Add the date if the reading is from another day. Never use the visitor's clock or fetch time as the reading time.
- **Refresh failures:** Keep the last valid reading and label it **Cached** after a failed refresh. Label a reading **Stale** at one hour, including when a successful response still carries old data. Do not replace a newer valid reading with an older one. Without a usable reading, show **Wind unavailable** without a numeric speed.
- **Presentation:** Keep the weather display on the homepage only. Keep the text available to assistive technology and retain reduced-motion behavior. The artwork illustrates wind flow; it is not a weather map. Gusts may influence the animation but are not the displayed speed.

## Verified and still open

- **Direction is live.** On Nov 29 at 3:45 p.m. CT, the Minneapolis feed returned 8.6 mph from 313°. The live page displayed **NW 9 mph** while the arrow and trails moved southeast. This was checked in Chromium and WebKit, with desktop and mobile viewports. The [direction fix](https://github.com/raycan/raycan.github.io/pull/5) also covers the cardinal bearings, north wraparound and missing-data placeholders.
- **Reading time and stale-data labels are still open.** The homepage clock shows wall time. The existing cache stores fetch time, and the page has no visible stale-data label. A fresh fetch of an old reading can look current. The previous timestamp change was rolled back and is not live.
- **Different providers can differ.** Exact agreement with Apple Weather is not required. Verify rendering against the site's own input, comparing the same time, location, unit and wind field when using another source as a cross-check.

## How to verify a change

1. Capture a real provider response and compare the source label, rounded speed, arrow, motion and reading time with the page. Reject malformed values or unexpected units without displaying them as calm wind.
2. Check failed refreshes with and without a cache, a successful response with an old timestamp, arrival of an older reading after a newer one, and a valid cached reading from another day. Confirm that legacy cached fetch time is not presented as a reading time.
3. Check desktop and mobile layouts, reduced motion and navigation away from and back to Home. Only call it live after checking the deployed page in a browser with the real feed, and keep a screenshot showing the result.
