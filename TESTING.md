# TESTING

## Automated checks run

- `node --check game.js`  
  Result: passed.
- `node tests/static-contract.test.mjs`  
  Result: passed. This checks the required file split, title/help markers, `aria-live`, localStorage usage, hidden-risk names, at least 30 events, at least 8 endings, and mobile CSS media rules.

## Browser flow verified

Test target: `http://127.0.0.1:8787/index.html`, served from this directory with a temporary local static server.

Results:

- Home page opens and shows `穿越罗布泊`, `开始游戏`, and `游戏帮助`: passed.
- Help opens from the home page and closes: passed.
- Start game enters the game screen: passed.
- Status area shows Day/turn, Hydration, Stamina, Sanity, Bearing, Load, terrain, and weather: passed.
- Clicking `按罗盘继续前进` advances from 回合 1 to 回合 2: passed.
- Help opens and closes from the game screen: passed.
- Repeated actions reached an ending page with `行动记录复盘` and `再来一局`: passed.
- `再来一局` resets to Day 1 / 回合 1 / 进度 0%: passed.
- Restart now resets scroll position to the top: passed.
- 1280x720 viewport layout checked after adjustment; the action area fits in the first viewport: passed.

## Notes

- The project is plain static HTML/CSS/JavaScript and does not require a build step or backend.
- The browser automation tool blocked direct `file://` navigation, so direct double-click/open-file playback was not automated. The implementation does not use modules, fetch, backend APIs, or build output, so it is intended to run from `index.html` directly and from GitHub Pages.
