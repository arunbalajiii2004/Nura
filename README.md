# Nura

Nura is a private journal and a personality quiz in one app. You write journal entries (with a mood and a photo), take an adaptive Big-Five quiz, and submit the result that feels most like you. Submitted results place you in a "faction" you can see in the community, and an Insights page shows how your results and moods change over time. An admin dashboard shows aggregate statistics and submitted results, but never journal content.

## How it fits together

| Part | Folder | What it is | Port |
|---|---|---|---|
| Client | `client/` | React app (Vite). The website you open in the browser. | 5173 |
| Server | `server/` | Express + MongoDB. Accounts, journals, photos, quiz attempts, community, admin. | 5000 |
| Model service | `model-service/` | FastAPI + ONNX. The trained Big-Five model that picks questions and scores answers. | 8000 |

The browser only talks to the client. The client forwards `/api` calls to the server, and the server calls the model service. Nothing else should be able to reach the model service, so it listens on `127.0.0.1` only.

## Requirements

- **Node.js 18 or newer** (20 LTS recommended). Check with `node -v`.
- **Python 3.10 or newer**. Check with `python --version`. If `pip` cannot install `onnxruntime`, use Python 3.11 or 3.12.
- **MongoDB Community Server 6 or newer**, running locally on the default port 27017 (or a MongoDB Atlas connection string).

## First-time setup

Do this once. Commands are shown for Windows PowerShell, with the macOS/Linux difference noted where there is one. Start from the folder that contains `client`, `server` and `model-service`.

### 1. Make sure MongoDB is running

- **Windows:** if you installed it as a service, it is already running.
- **macOS:** `brew services start mongodb-community`
- **Linux:** `sudo systemctl start mongod`

You can check by running `mongosh`. If it connects, MongoDB is up. Type `exit` to leave. The `nura` database is created automatically on first use.

### 2. Set up the server

```
cd server
copy .env.example .env
```

On macOS/Linux use `cp .env.example .env`.

Generate two random secrets, one for `JWT_SECRET` and one for `NURA_SERVICE_KEY`. Run this command twice and copy each output:

```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Open `server/.env` in a text editor and fill in:

```
JWT_SECRET=<first secret>
NURA_SERVICE_KEY=<second secret>
ADMIN_PASSWORD=<a password for the admin account>
```

There must be no spaces around the `=`. If `ADMIN_PASSWORD` is left empty, no admin account is created. Then install the packages:

```
npm install
```

### 3. Set up the model service

```
cd ..\model-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

On macOS/Linux:

```
cd ../model-service
python3 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
```

Open `model-service/.env` and set `NURA_SERVICE_KEY` to **exactly the same value** you put in `server/.env`. Leave `DB_PATH` as it is.

The trained model files are already in `model-service/models/` (`ensemble.onnx`, `artifacts_v2.json`). The service will not start without them.

### 4. Set up the client

```
cd ..\client
npm install
```

Setup is done. Continue with "Every run" below. On the first start the server prints `Admin account created for admin@nura.local`.

## Every run

Open three terminals, one for each part, and make sure MongoDB is running. Start them in this order and leave all three open while you use the app.

**Terminal 1: server**

```
cd server
npm run dev
```

Wait for `Nura API listening on http://localhost:5000`.

**Terminal 2: model service**

Windows PowerShell:

```
cd model-service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --env-file .env --host 127.0.0.1 --port 8000
```

macOS/Linux:

```
cd model-service
./.venv/bin/python -m uvicorn app.main:app --env-file .env --host 127.0.0.1 --port 8000
```

Wait for `Uvicorn running on http://127.0.0.1:8000`. A warning about "the default admin password" is harmless. It belongs to an older standalone admin of the model service, which Nura never uses.

**Terminal 3: client**

```
cd client
npm run dev
```

Open the address it prints, usually **http://localhost:5173**.

To stop, press Ctrl+C in each terminal.

## Using the app

1. Click **Get started** and create an account.
2. Open **Quiz**, answer the questions, and finish. On the result page, click **This describes me** to submit it. You can take the quiz as often as you like and submit as many results as you want. Your latest submission decides your faction.
3. Open **Journal** to write entries with a mood and an optional photo.
4. Open **Community** to browse factions and member profiles. Edit your own profile, and choose whether you are listed, in **Settings**.
5. Open **Insights** to see your trait profile, how your results changed, and your mood over time.
6. In **Settings** you can download all your data as a zip, or delete your account and everything attached to it.

**Admin:** sign in with `ADMIN_EMAIL` (default `admin@nura.local`) and the `ADMIN_PASSWORD` from `server/.env`. An **Admin** link appears in the navbar with an overview, a member list with profile moderation, and a table of submitted results with timestamps.

## Configuration

`server/.env`

| Variable | Purpose |
|---|---|
| `PORT` | Server port. Default 5000. |
| `MONGO_URI` | MongoDB connection string. Default `mongodb://127.0.0.1:27017/nura`. |
| `JWT_SECRET` | Required. Long random string that signs login cookies. |
| `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | The admin account, created on first start only if it does not exist. |
| `MODEL_URL` | Where the model service listens. Default `http://127.0.0.1:8000`. |
| `NURA_SERVICE_KEY` | Shared secret between the server and the model service. Must match `model-service/.env`. |

`model-service/.env`

| Variable | Purpose |
|---|---|
| `NURA_SERVICE_KEY` | Must equal the value in `server/.env`. |
| `DB_PATH` | Path of the model service's own small SQLite file. Leave as is. |

## Troubleshooting

- **`JWT_SECRET is missing`**: the file must be named exactly `.env` and sit inside `server/`.
- **Server cannot connect to MongoDB (port 27017)**: MongoDB is not running. Start it, then restart the server.
- **Quiz says the quiz service is not available**: the model service (Terminal 2) is not running, or `MODEL_URL` is wrong.
- **Quiz says the quiz service returned an error, and the server terminal mentions `NURA_SERVICE_KEY`**: the two `.env` files have different values. Make them identical and restart both.
- **Port already in use**: something else is using 5000, 8000 or 5173. On macOS, AirPlay often takes 5000. Set `PORT=5001` in `server/.env` and change the `/api` target in `client/vite.config.js` to `http://localhost:5001`.
- **No Admin link after signing in**: the admin account is only created when `ADMIN_PASSWORD` was set the first time the server started. If the account already exists, changing `.env` does nothing. To reset it, open `mongosh` and run these one at a time:
  ```
  use nura
  db.users.deleteOne({ email: "admin@nura.local" })
  exit
  ```
  Then set `ADMIN_PASSWORD` in `server/.env` and restart the server.
- **PowerShell blocks `Activate.ps1`**: you do not need to activate the virtual environment. The commands above call the venv's Python directly.
- **Old styles after an update**: hard-refresh the browser with Ctrl+Shift+R.
- **Photos missing after moving the project**: uploads live in `server/uploads/`, which is not part of the source. Copy that folder with the project if you want to keep photos.

## Privacy and security notes

- Passwords are hashed with bcrypt. Login uses an httpOnly cookie, and login and signup are rate limited.
- Journal entries and photos can only be read by their author. The admin routes never read journal data, and photos are served only through owner-checked routes, never as public files.
- Other members see only a username, picture, bio and faction. Scores, quiz history and journals stay private. Members can choose not to be listed.
- Uploaded images are checked by their actual file contents, not their names, and are limited in size.
- Nura is for self-reflection. It is not a medical or clinical assessment and does not replace professional support.

This setup is meant for local development. To deploy it, run the server with `NODE_ENV=production` (which makes the login cookie HTTPS-only), serve the built client (`npm run build` in `client/`) behind HTTPS, and keep the model service on `127.0.0.1`.
