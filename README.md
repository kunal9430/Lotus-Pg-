# Lotus PG by Pradeep Chaudhary

Website and admin dashboard for Lotus PG, Sector 62, Noida. React (Vite), Tailwind CSS, Lucide icons. Runs entirely on GitHub Pages.

## Read this first

- **Data stays in one browser.** Residents, bills and edits are saved in `localStorage` on the device you use. Another phone or laptop will not see them unless you import a backup.
- **Visitors need `site.json`.** Until you publish it (below), visitors see the sample vacancies and rents.
- **The admin login is not server security.** All code on GitHub Pages is public, and anyone with access to your unlocked browser can read the stored records through developer tools. The password keeps casual users out; records are not encrypted. Use your own device with a screen lock.
- **A new visitor can create a password on their own browser.** They only get their own copy of sample data, never your records.

## 1. Push to GitHub

Create an empty repository on github.com, then in this folder:

```bash
git init
git add .
git commit -m "Lotus PG website"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

Use git (or GitHub Desktop). Dragging files into the GitHub web page can silently skip the hidden `.github` folder.

## 2. Enable Pages

Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**. Then open the **Actions** tab and run **Deploy to GitHub Pages** (or push again). Your site: `https://<username>.github.io/<repo-name>/`

## 3. Set the admin password

**Default:** open the site, click **Admin Login**, and create a password (10+ characters, mixed case, number, symbol). Only a salted SHA-256 hash is stored.

**Optional GitHub secret** (same password on every device):

1. Run `npm run hash-password` and type a long, unique password.
2. In **Settings → Secrets and variables → Actions**, add `VITE_ADMIN_PASS_HASH` with the printed `salt:hash` value.
3. Run the deploy workflow again.

The hash is built into the public JavaScript, so a weak password can be guessed offline. A bare 64-character SHA-256 hash also works but is weaker.

**Forgot the password (default mode):** in the browser console on your site run `localStorage.removeItem('lotus-admin-auth')`, reload, and create a new one. Your records are kept.

## 4. Publish changes to visitors

Admin → **Settings → Download site.json**, put it at `public/data/site.json` in the repository, and commit. Repeat whenever vacancies, rents, photos or notices change.

## 5. Add the Android app

Copy your APK to `public/downloads/lotus-pg-app.apk`, commit and push. The download button and QR code appear automatically. This project does **not** include an app; it has to be built separately. An app with the listed features would also need a backend, because it cannot read the browser's stored data.

## 6. Before going live

- Check the sample rents and deposits (Admin → Rooms and Settings).
- Admin → Settings → **Remove sample residents**.
- Replace the sample illustrations with real photos: put files in `public/gallery/`, then add them as `./gallery/name.jpg`.
- Confirm every listed amenity and room feature is true (`src/components/LandingPage.jsx`).
- Residents' Aadhaar and ID numbers are sensitive. Consider recording only the last 4 digits.

## Local development

Needs Node.js 22.

```bash
npm install
npm run dev
npm run build && npm run preview
```
