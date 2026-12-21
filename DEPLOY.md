# Put Peptide Codes online (free) — step by step

You'll create three free accounts. Total time: about 20–30 minutes.
When you're done you'll have a link like **https://peptide-codes.onrender.com** to send to anyone.

| Service | What it does | Cost |
|---|---|---|
| **MongoDB Atlas** | Stores your vendors, codes, prices, pages | Free (M0) |
| **GitHub** | Holds the website's files | Free |
| **Render** | Runs the website 24/7 | Free (sleeps when idle — see the end) |

Everything is already prepared: the folder **`upload-to-github`** (inside your project folder) contains exactly the 91 files to upload — no passwords, no local database. Your content (8 vendors, 21 codes, 25 peptides, guides, pages, settings) is inside it and loads automatically the first time the live site starts.

---

## Step 1 — MongoDB Atlas (the database)

1. Go to **https://www.mongodb.com/cloud/atlas/register** and sign up.
2. Create a cluster: choose **M0 (Free)**, any provider, a region near your visitors (e.g. AWS / N. Virginia), then **Create Deployment**.
3. It asks you to create a **database user**: type a username (e.g. `peptide-app`) and click **Autogenerate Secure Password**. **Copy the password somewhere safe.** Click **Create Database User**.
4. Left menu → **Network Access** → **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**.
   *(Needed because Render's free plan has no fixed address. Your database is still protected by the username + password.)*
5. Left menu → **Database / Clusters** → **Connect** → **Drivers**. Copy the connection string. It looks like:
   `mongodb+srv://peptide-app:<db_password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`
6. Edit it:
   - replace `<db_password>` with the password from step 3
   - add **`peptidecodes`** after `.mongodb.net/` → `...mongodb.net/peptidecodes?retryWrites=true...`

Keep this finished string ready — it's your **MONGO_URI**. Treat it like a password: don't post it anywhere.

## Step 2 — GitHub (the files)

1. Go to **https://github.com/signup** and sign up (or log in).
2. Top-right **+** → **New repository**.
   - Name: `peptide-codes`
   - Choose **Private** (recommended)
   - Don't tick any "Add a README / .gitignore / license" boxes
   - **Create repository**
3. On the empty repository page, click the link **"uploading an existing file"**.
4. Open your project folder → open **`upload-to-github`** → select **everything inside it** (Ctrl+A) → drag it onto the GitHub page.
   *(Drag the contents, not the `upload-to-github` folder itself. Include the hidden-looking `.gitignore`.)*
5. Wait until all files are listed, then click **Commit changes**.

## Step 3 — Render (runs the site)

1. Go to **https://dashboard.render.com/register** and choose **Sign up with GitHub**. Allow Render to see your `peptide-codes` repository when asked.
2. Click **New +** → **Blueprint** → pick the **peptide-codes** repository → **Connect**.
   Render reads the included `render.yaml` and asks for four values:

   | Setting | What to enter |
   |---|---|
   | **MONGO_URI** | the connection string from Step 1 |
   | **ADMIN_EMAIL** | the email you'll use to log in to the admin (e.g. `wayne.enterprises.585@gmail.com`) |
   | **ADMIN_PASSWORD** | a **new, strong** password, 12+ characters (don't reuse your email password) |
   | **SITE_URL** | leave **empty** for now (only needed later for your own domain) |

3. Click **Apply** / **Deploy Blueprint**. The first build takes about **5–8 minutes**. Watch the **Logs** tab; it's ready when you see lines like:
   ```
   [snapshot] imported site content: 1 settings, 8 brands, 21 coupons, 25 peptides, 3 posts, 4 pages
   [seed] Admin account created for you@example.com
   [pages] wrote 55 HTML files to client/dist-pages
   ```
4. Your address is shown at the top of the service page, e.g. **https://peptide-codes.onrender.com** (Render may add a few letters if the name is taken).

**Send that link to your cousin. Done!** 🎉

---

## After it's live

- **Admin:** go to `https://<your-address>/admin` and log in with the ADMIN_EMAIL / ADMIN_PASSWORD from Step 3.
- **The live site and the site on your computer are now separate.** Edits you make in the live admin (vendors, codes, pages) stay on the live site. Make content changes there from now on.
- **Free plan sleeps:** after ~15 minutes without visitors, Render's free plan pauses the site; the next visit takes about **50 seconds** to wake it. To keep it always fast, switch the service to Render's **Starter** plan (~$7/month) in its Settings.
- **Images:** on the free plan, images uploaded through the admin are erased whenever the site restarts or redeploys. Paste image **URLs** (like the vendor logos use now) instead of uploading files.
- **Code changes later:** when I change the site's code for you, upload the changed files to the same GitHub repository (**Add file → Upload files**). Render rebuilds and redeploys automatically in a few minutes. Your live content in Atlas is not touched.
- **Your own domain (optional):** buy a domain (e.g. Namecheap, Cloudflare), then in Render → your service → **Settings → Custom Domains** → add it and follow the DNS instructions. Afterwards set **SITE_URL** to `https://yourdomain.com` in Render → **Environment** so Google and the sitemap use it.

## If something goes wrong

| What you see | Fix |
|---|---|
| Build log: `MONGO_URI is required in production` | MONGO_URI is empty — add it in Render → Environment, then **Manual Deploy**. |
| Log: `MongoServerError: bad auth` | Wrong database password in MONGO_URI (Step 1.6). |
| Log: timeout / `Could not connect to any servers` | Atlas **Network Access** doesn't allow `0.0.0.0/0` (Step 1.4). |
| Log: `No admin created: set ADMIN_EMAIL and a strong ADMIN_PASSWORD` | Set both (password 12+ characters) in Render → Environment, then redeploy. |
| Site shows demo vendors instead of yours | The `server/data-export` folder wasn't uploaded — upload it to GitHub, empty the database in Atlas (Browse Collections → delete the `peptidecodes` database), and redeploy. |
