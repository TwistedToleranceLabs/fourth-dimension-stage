# Fourth Dimension Tap Company, version 2

A website for a Boston tap dance company, made to feel like their stage.

**See it:** https://twistedtolerancelabs.github.io/fourth-dimension-stage/v2/

## The idea

The logo is orange and purple. Added together as light, those two colors make white. So the whole site is lit by two lamps, one of each color, and everyone who steps in front of them throws two shadows.

- `js/light.js` is the stage: the lamps, the wall, the floor, the shadows and the letters cut into the beams
- `js/cues.js` is the lighting plot, one cue for every show and page
- `js/show.js` is the stage manager: it follows the scroll and calls the cues
- `js/sculpture.js` and `js/rehearsal.js` stack seven seconds of the company's first rehearsal (September 2022) into one solid object
- `js/faces.js` lights the sixteen portraits; `js/trade.js` trades tap phrases with you; `js/title.js` draws the headings

It is plain HTML, CSS and JavaScript with no libraries. Browsers without WebGL 2 get photographs of the same stage. The pause button, or a reduced-motion setting, holds everything still.

## Before launch

Every form is switched off and nothing here sends a message. Search engines are asked not to list it.

## Type

FD Fourth was drawn for the company from its logo. Ysabeau Office is by Catharsis Fonts, under the SIL Open Font License (`fonts/OFL-Ysabeau-Office.txt`).
