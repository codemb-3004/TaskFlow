# Deployment guide

The project is **prepared** for deployment but has **not been deployed**. Follow these steps with your own accounts. Hosting dashboards change their labels now and then, so match by meaning if a button name differs.

Order matters: **GitHub → Atlas → Render (backend) → Vercel (frontend) → CORS**.

## 1. Push to GitHub

Create an empty repository on GitHub, then in the `taskflow` folder:

```bash
git init
git add .
git status          # confirm no .env file and no node_modules are listed
git commit -m "Add TaskFlow task management app"
git branch -M main
git remote add origin https://github.com/<your-username>/taskflow.git
git push -u origin main
```

## 2. MongoDB Atlas (database)

1. Sign up at https://www.mongodb.com/atlas and create a **Free** cluster.
2. Create a **database user** with a strong password. This is separate from your Atlas login.
3. In **Network Access**, add your current IP for local work. Render's free plan does not give you one fixed address to allow, so for a demo project add `0.0.0.0/0` (anywhere). The database is then protected by the username and password only, so make the password long and random.
4. Click **Connect → Drivers** and copy the connection string. Add the database name before the `?`:

```
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/taskflow?retryWrites=true&w=majority
```

If the password contains characters such as `@ : / ? #`, URL-encode them or choose a password with letters and numbers only.

## 3. Render (backend)

1. At https://render.com choose **New → Web Service** and connect your repository.
2. Settings:

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance type | Free |
| Health Check Path | `/api/health` |

3. Environment variables:

| Name | Value |
|---|---|
| MONGODB_URI | Your Atlas string |
| JWT_SECRET | A new random value (command below) |
| JWT_EXPIRES_IN | `7d` |
| CLIENT_URL | `http://localhost:5173` for now |

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Do not set `PORT`; Render provides it.

4. Deploy, then open `https://<your-service>.onrender.com/api/health`. You should see `{"status":"ok","database":true}`.

**Cold starts:** a free Render web service sleeps after 15 minutes without traffic and takes about a minute to wake. Before an interview, open the health URL a few minutes early.

## 4. Vercel (frontend)

1. At https://vercel.com choose **Add New → Project** and import the same repository.
2. Set **Root Directory** to `client`. Vercel detects Vite (build `npm run build`, output `dist`).
3. Add the environment variable `VITE_API_URL` = `https://<your-service>.onrender.com/api` (include `/api`).
4. Deploy.

`client/vercel.json` sends every path to `index.html`, so refreshing `/tasks` does not give a 404.

Vite copies `VITE_` variables into the code at **build time**. After changing one, redeploy. They are public, so never put secrets there.

## 5. Connect the two (CORS)

A browser blocks a website from calling an API on a different address unless the API allows it.

1. In Render, set `CLIENT_URL` to your Vercel address, for example `https://taskflow-yourname.vercel.app` (no trailing slash).
2. For several addresses, separate them with commas.
3. Save; Render redeploys.

## 6. Check the live app

Register, create a task, refresh the page, change its status, search, delete it, log out, log in again. Then add the live links to your README.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| "Cannot reach the server" | Wrong `VITE_API_URL`, backend still waking, or `CLIENT_URL` does not match your site exactly |
| CORS error in the browser console | `CLIENT_URL` is wrong. Vercel preview links differ from your main address |
| Backend log: "Could not start the server" | Read the rest of the line: missing variable, wrong Atlas password, or IP not allowed |
| 404 on refresh | Root Directory is not `client`, so `vercel.json` was not used |
| Atlas `querySrv` error on your computer | Some networks block the DNS lookup; try another network or DNS server |
