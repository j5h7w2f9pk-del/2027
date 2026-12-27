# 2027

Osobní plánovač. Kód je veřejný, data jsou za přihlášením ve Firebase.

- `store.js` je sestavený z `src/store.js`: `esbuild src/store.js --bundle --minify --format=iife --target=es2020 --define:process.env.EMU=\"\"`
- `firestore.rules` jsou pravidla přístupu k databázi.
