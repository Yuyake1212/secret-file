# SECRET FILE — V1 prototype

A dark, classified-case themed multiplayer mystery game prototype.

## Files
- `index.html`, `style.css`: UI
- `js/firebase.js`: Firebase web app config placeholder
- `js/app.js`: Email/password authentication, profile sync, lobby, basic case flow
- `firestore.rules`: starter Firestore security rules

## Setup
1. Create a Firebase project.
2. Enable Authentication > Email/Password.
3. Create Firestore Database.
4. Paste your Firebase Web App config into `js/firebase.js`.
5. Publish `firestore.rules` in Firestore > Rules.
6. Upload the files to the GitHub Pages repository root.
7. In Firebase Authentication > Settings > Authorized domains, ensure your GitHub Pages hostname is authorized.

## Important prototype limitations
- This is a V1 playtest scaffold, not a production-secure social deduction game.
- The room host currently distributes the private cards, so the host can see all roles and acts as a moderator rather than a normal player. Start requires at least three other players.
- The current result/XP award is a prototype rule. Profile statistics are client-written and can be manipulated; do not use them for competitive rankings.
- The host currently advances phases and ends the game. Reconnection, room expiry, duplicate joins, simultaneous operations, anti-cheat, and robust game-state validation still need work.
- For fair hidden-role assignment without a trusted player seeing roles, add trusted server-side logic (for example, a callable Cloud Function) before treating the game as competitive. Review the billing requirements before deploying server-side functions.

## Firebase notes
The Firebase web config is not a service-account secret, but Firestore Security Rules are essential. Never commit service-account JSON, private keys, passwords, or admin credentials to GitHub.
