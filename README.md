# YamTyping

A typing trainer for children. It teaches a US QWERTY keyboard from the home-row bumps through a short story, one small step at a time.

Open `index.html` in a browser. No install and no server.

## How a lesson works

1. Read which finger to use.
2. Press **I'm ready** (or Enter).
3. Type the glowing letter. The on-screen key uses the same color as the finger.
4. A wrong key does not move ahead. Press the glowing key. Backspace is not required.
5. Finish the line. **70%** accuracy opens the next level. **85%** is two stars. **96%** is three stars.

Speed is shown as words per minute and never gates the path. Stars are kept at their best, so a weaker replay does not wipe a better run. Progress is stored in this browser (`localStorage`).

Lessons assume a **US QWERTY** keyboard. F and J have the home-row bumps. Shift is the pinky on the opposite side from the letter.

## Path

| Levels | World | What you learn |
| --- | --- | --- |
| 1–6 | Home Row | F J, D K, S L, A ;, words, G H |
| 7–13 | Every Letter | E I, R U, T Y, W O Q P, C V B, N M, X Z |
| 14–16 | Real Writing | Periods, capitals, comma ? ! ' |
| 17–18 | Super Typer | Number row, then a short story |
| 1–7 | Using the Mouse | Left click, moving, big buttons, right-click, double-click, drag, small buttons |

Mouse lessons are a separate track. The first one is open immediately, and it does not lock or unlock the typing levels. A click on the wrong place does not move ahead. The same star rules apply: 70%, 85%, and 96%.

Each exercise only uses keys from earlier levels, plus the new keys named at the start. The letters you type stay in English. The rest of the screen follows the language you pick.

## Languages

The menu in the upper right lists every loaded language file. The choice is saved in this browser. Next to Sound, the theme control switches Light, Dark, or System. That choice is saved here too.

Included packs: `EN`, `zh_TW`, `zh_CN`, `JP`, `FR`, `DE`.

To add another language:

1. Copy `lang/en.js` to `lang/your_id.js`.
2. Change `id`, `native`, and `htmlLang`. Keep every key. Translate only the values. `{name}` placeholders must stay as they are.
3. Add `<script src="lang/your_id.js"></script>` in `index.html`, after `lang/en.js` and before `js/levels.js`.

A missing key falls back to English. `EN` has to stay loaded.
