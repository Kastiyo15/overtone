# Clearer phone menus (v1.21.0)

Built from the approved mock-up. Only layout and navigation changed; lessons, XP and saved data are the same.

- **Top bar:** on phones the page name takes the logo's place.
- **Path:** three tabs, Units, Extra practice and Theory. All 11 units show, with 9 to 11 marked "After Unit 8" until they open.
- **Play:** Guitar time plus four tiles. Guitar time, Flashcards and Games have their own screens (`#guitar`, `#cards`, `#games`).
- **Fretboard:** Notes, Shapes and Keys. Slim string column; tap a string letter to hide it. Six frets across. Buttons replace the main dropdowns; less used settings sit under More.
- **Custom quiz:** buttons for topic, strings (any combination) and length.

`js/chips.js` draws the buttons over hidden `<select>` elements, so each screen's logic still reads the selects.

`js/curriculum/study-controller.js` was retired in v1.18.0. If it is still in your folder, delete it; `npm run check` fails while it is there.
