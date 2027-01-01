# Browsers and known limits

## Browsers

| Browser | Oldest version expected to work | How it is checked |
| --- | --- | --- |
| Chrome, Edge and other Chromium browsers | 111 | Automated tests in current Chrome, at phone and desktop sizes |
| Safari on iPhone, iPad and Mac | 16.4 | Not tested automatically |
| Firefox | 113 | Not tested automatically |

The version numbers were worked out from the features the code uses, not by trying each old browser.

## What each game needs

| | JavaScript | 3D graphics (WebGL 2) | Works offline after one visit |
| --- | --- | --- | --- |
| A Piano für Elise | Yes | Yes. Without it, a page explains why and offers another game | Yes |
| The Lineup | Yes | No | Yes |
| Cutting Chai | Yes | No | Yes |
| Slightly Bigger | Yes | Better with it. Without it, flat pictures replace the 3D scene | Yes, though a picture not seen before may be missing |
| Clean Deck Daily | Yes | Yes. Without it, a page explains why and offers another game | Yes |

[thegameforge.win/status.html](https://thegameforge.win/status.html) checks the browser it is opened in, separately from whether today's games are in place.

3D graphics can be missing in a modern browser too: switched off in settings or by a workplace, blocked by a privacy extension, or unavailable on a remote desktop.

## Known limits

- Progress lives in one browser on one device. It does not follow you to another, and clearing site data removes it. Safari can also remove it by itself after about a week without a visit, unless the site is on the Home Screen.
- The day changes at midnight on the device's own clock, so changing the clock changes the day.
- The shared streak in Today's Forge starts from what each game had already saved. The Lineup only kept its latest day before 28 December 2026, so its earlier days can't be counted.
- Days won in Clean Deck Daily count towards Today's Forge. Days played but not won don't.
- Clean Deck Daily has 1,092 deals, one for each day until late December 2029. After that they repeat.
- On an iPhone with the silent switch on, A Piano für Elise may have no sound. Keys that are missing are also shown along the bottom.
- Upcoming days of A Piano für Elise, The Lineup, Cutting Chai and Slightly Bigger can be worked out from the public source.
