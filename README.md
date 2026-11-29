# BHARAT – Digital Heritage Preservation and Cultural Information Portal (India)

Plain HTML, CSS and JavaScript (ES modules) with Firebase (Authentication and Firestore), Leaflet and OpenStreetMap.

## What works now
- Home, Explore (search, state, district, category filters), heritage detail pages, interactive map, nearby places with radius
- Admin dashboard (`admin.html`): login, add / edit / publish / unpublish / delete places
- Visitor accounts (`account.html`): sign up, sign in, saved recent searches and viewed places (only with consent)
- 16 sample destinations with sourced text; photos from Wikimedia Commons with credit and licence

## Not built yet (team tasks)
- AI Heritage Guide chatbot and its Node backend (`js/chatbot.js`, `backend/`) – keys go in `.env`, see `.env.example`
- Photo upload in the admin dashboard (needs Firebase Storage, which may need a paid plan), `storage.rules`
- Bulk CSV/JSON import screen in the admin dashboard, festivals and category management
- Privacy page, festivals pages, more destinations and photos

## Run it on your computer (Windows)
1. Install Node.js LTS and Git.
2. Get added to the Firebase project (Firebase Console > Project settings > Users and permissions).
3. In this folder: `npm install`
4. Create your own private key: Firebase Console > Project settings > Service accounts > Generate new private key. Save it here as `serviceAccountKey.json`. **Never commit or share it.** It is in `.gitignore`.
5. Start the site: `npx serve . -l 5000` and open `http://localhost:5000`.

Do not press Ctrl+C in that terminal unless you want to stop the site. Open a second terminal for other commands.

## Useful commands
- Import the sample data: `npm run import`
- Add a Commons photo: `node scripts/add-photo.js <record-id> "<File name.jpg>" "Caption"`
  (checks the licence; use `--licence=FAL` only after confirming it on the Commons page)
- Make someone an administrator: `node scripts/set-admin.js email@example.com`

## Firebase setup notes
- `firestore.rules` must be pasted into Firebase Console > Firestore > Rules and published whenever it changes.
- The Firebase web config in `js/firebase.js` is public by design. The service account key and `.env` are private.
- Authentication > Sign-in method: Email/Password only.

## Working as a team
1. `git pull` before you start.
2. Work on your own branch where possible (for example `chatbot`), then open a Pull Request.
3. `git add .` then `git commit -m "what you changed"` then `git push`.
4. Before every commit run `git status` and check no key or `.env` file is listed.
5. Facts, coordinates and photo licences must come from a source. Mark anything unchecked as "needs verification".

## Deploy (Firebase Hosting)
`npx firebase-tools deploy --only hosting --project YOUR_PROJECT_ID`
The `firebase.json` file keeps private and script files out of the upload.
