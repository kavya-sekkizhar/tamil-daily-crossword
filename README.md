# Tamil Daily Crossword

A daily crossword for anyone learning to read and spell in Tamil. The clues are in English, and the answers are in Tamil. A built-in Tamil keyboard lets you play without changing your device’s keyboard settings.

**[Play today’s crossword](https://tamil-daily-crossword.pages.dev/)** · Free to play, no sign-in required.

## How to play

1. Pick an Across or Down clue.
2. Fill the highlighted squares using the Tamil keyboard. Tap a consonant to see its vowel forms and pulli form.
3. Press **Submit** to check the answer. Correct squares turn green, and your progress updates.

Stuck? Use a **Letter hint** or a **Picture hint** when one is available. The puzzle changes at midnight Pacific. Progress resets if you refresh or close the page.

## How it works

The app is built with HTML, CSS, and JavaScript. It cycles through 365 puzzles, each with eight clues. The browser checks answers locally, so the app doesn’t need a server to score the puzzle.

## Run it locally

From the project folder, run:

```sh
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000/).

## Explore the code

- `dist/index.html` and `dist/style.css`: page layout and styling
- `dist/app.js`: grid, Tamil keyboard, hints, answer checking, and daily rotation
- `dist/puzzles.json`: all 365 grids, clues, and answers
- `All-365-Puzzles-and-Answer-Keys.csv`: a spreadsheet-friendly version of the 2,920 clues and answers
- `dist/pictures/`: picture hint illustrations
- `test-public.cjs`: tests for gameplay, keyboard input, and the midnight rollover

**Spoiler note:** The JSON and CSV contain the answers. If you’re here to play, start with the live puzzle.

## Run the tests

With Node.js 22.12 or newer:

```sh
npm install --no-save jsdom@27.0.1
node test-public.cjs
```
