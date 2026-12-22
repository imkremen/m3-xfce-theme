# Onecoat

A theme generator in the style of Material 3 (TypeScript): GTK 2/3/4, xfwm4, Kvantum, icons.

- The language of the project is English: code, comments, documents, commits, pull requests. Exceptions: the translations of the window (`tools/translations.json`) and `README.uk.md`. Talk to the user in Ukrainian.
- Keep this file minimal, add nothing to it without the user's permission.
- Change the look of an element only in `src/styles/`, the translators in `src/targets/`. Do not fix small things one by one: change the description or the rule and add a test.
- After changes in `src/`: `npm run bundle`, `npm run typecheck`, `npm run lint`, `npm test`.
- Change `README.md` and `README.uk.md` together.
- Releases and posts only with permission.

Read when needed:
- `docs/DECISIONS.md`: decisions and quirks of GTK, Qt, xfwm4, picom. Before changing the look or the scripts, search it for the name of the element or file.
- `docs/CHECKS.md`: what was checked in the VM. `PLAN.md`: the next steps.
- [`docs/RESEARCH.md`](docs/RESEARCH.md): how similar projects and other desktops do themes, with links to the code. Before a new target or desktop, search it for the name.
