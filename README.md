# Janaza Ambulance Fund – Donation Tracker

A live donation tracker website. It is plain HTML, CSS and JavaScript, so it can be hosted free on **GitHub Pages**. It uses **Firebase** (free plan) for live data and admin login.

- Public page in English, Tamil and Sinhala: progress bar, bank details, contacts (call or WhatsApp the payment slip), recent donations, WhatsApp share
- Admin panel (`admin.html`): add, edit and delete donations, CSV download for Excel, manage admins, set the target, re-count the total
- **Demo mode** works with no setup. Until Firebase is connected, data is saved only in your own browser.

## Files

```
index.html        public page
admin.html        admin panel
css/style.css     design
js/config.js      ← EDIT THIS: society name, bank, contacts, Firebase keys
js/i18n.js        English / Tamil / Sinhala text
js/store.js       data layer (Firebase or demo)
js/public.js      public page logic
js/admin.js       admin logic
firestore.rules   database security rules (paste into Firebase)
logo.png          (add your own logo. Optional)
```

---

## Step 1 – Edit your details

Open `js/config.js` and fill in the society name, bank details and contact phone numbers (digits only with 94, e.g. `94771234567`).
Also update the `<title>` and `og:` lines at the top of `index.html`. These control the preview shown when the link is shared on WhatsApp.

## Step 2 – Set up Firebase (free)

1. Go to <https://console.firebase.google.com>, then **Add project** (Google Analytics is not needed).
2. **Build → Authentication → Get started → Email/Password → Enable**.
3. **Build → Firestore Database → Create database**. Choose **production mode** and location `asia-south1` (Mumbai, closest to Sri Lanka).
4. In Firestore, open the **Rules** tab, delete everything, paste the contents of `firestore.rules`, then click **Publish**.
5. **Project settings (gear icon) → Your apps → Web `</>`**. Register the app, copy the `firebaseConfig` values into `js/config.js` → `firebase: { ... }`.
6. **Create the first admin.** In Firestore, go to **Data**, click **Start collection**, and enter:
   - Collection ID: `admins`
   - Document ID: **your email in lowercase** (e.g. `treasurer@gmail.com`)
   - Field: `name` (string), with your name as the value. Click **Save**.
7. Open `admin.html`, click **“First time? Create account”**, and sign up with that same email.

> The Firebase `apiKey` is designed to be public. Security comes from the Firestore rules: only emails in `admins` can write.

## Step 3 – Host on GitHub Pages

1. Create a free account at <https://github.com>, then **New repository** (e.g. `janaza-fund`), **Public**.
2. **Add file → Upload files**. Drag in all the files and folders (keep the `css` and `js` folders), then click **Commit**.
3. **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. After about 1 minute your site is live at `https://YOUR-USERNAME.github.io/janaza-fund/`.
5. Back in Firebase, go to **Authentication → Settings → Authorized domains → Add domain** and add `YOUR-USERNAME.github.io`.

To update later, upload the changed file again on GitHub. The site refreshes within about 1 minute.

## Test on your computer first (optional)

The JavaScript modules need a small local server. Double-clicking the file won't work.

```
cd janaza-fund
python -m http.server 8000
```
Open <http://localhost:8000>.

## Adding more admins

An admin opens **Admins tab → Add admin** and enters the email. That person then opens `admin.html`, clicks **“First time? Create account”**, and uses the same email.

## Notes

- Donor names are **public** on the website. Leave the name empty for anonymous donors.
- If the total ever looks wrong, use **Settings → Re-count total**.
- Free Firebase limits (50,000 reads/day) are far more than a mosque fund needs.
