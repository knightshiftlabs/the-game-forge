# Accessibility

What each game supports today, and what it doesn't. This was written from the code and its automated tests. **No game has been checked by a person who uses a screen reader**, so treat the screen reader column as how it is built, not as proof that it works well.

| | Keyboard | Screen reader | Without colour, sound or fine movement |
| --- | --- | --- | --- |
| **The Lineup** | Keys 1 to 5 place a friend; everything else is a button | Arrivals, places and results are announced | Places can be tapped instead of dragged. Sound is optional |
| **Cutting Chai** | Hold Space or Enter to pour, let go to stop | Results are announced, but judging a pour needs sight | Needs steady timing. There is no untimed mode |
| **Slightly Bigger** | Played by typing | Answers and results are announced | Runs against a clock, with no untimed mode |
| **Clean Deck Daily** | Tab turns on a mode where every card is a button; H hints, U undoes | The same mode names every card and move | Cards can be tapped instead of dragged. Untimed: the time shown never costs anything |

## Everywhere

- Follows the device's settings for reduced motion. The hub, The Lineup, Cutting Chai and Slightly Bigger also follow reduced transparency and higher contrast.
- The hub, The Lineup and the text pages follow light and dark mode.
- Sound is never needed to play.
- Today's Forge says how many games are done in words, not only with coloured marks.

## Known gaps

- Cutting Chai can't be played without seeing the glasses.
- Clean Deck Daily's page turns pinch-to-zoom off so touches go to the cards. Some phones allow zooming anyway, others don't.
- Clean Deck Daily doesn't open without 3D graphics.
- Colour contrast has no automatic test.

If something here stops you from playing, write to [hello@thegameforge.win](mailto:hello@thegameforge.win).
