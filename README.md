# BeanChilling (Capstone Project)

A coffee tree profiling app for farmers. Farm owners map their farms, register each coffee tree with a photo and its GPS location, tag trees with QR codes, log harvests, and identify a tree's coffee variety (Arabica or Robusta) from a photo of its leaf. Guests can browse farms and scan a tree's QR code to see its profile. Administrators manage users and farms and monitor the system from a separate web panel.

The project has three parts: 

| Part | Folder | Built with |
| --- | --- | --- |
| Mobile app (Android) | [`frontend/`](frontend/) | React Native, TypeScript, MapLibre |
| Backend API | [`backend/`](backend/) | Python, Flask, SQLAlchemy, MySQL |
| Admin panel (web) | [`admin/`](admin/) | React, Vite, Tailwind CSS, Untitled UI |

Supporting folders: [`ai/`](ai/) holds the leaf classifier's training work, [`loadtest/`](loadtest/) the load test, and [`docs/`](docs/) the illustrated setup guide.

---

## Getting the app

Ready-to-install Android builds (APK) are on the [Releases page](https://github.com/Fundomizer/BeanChilling/releases). The release builds connect to the team's home server, so nothing else needs to be set up to use them.

## Running it locally

Each part has its own setup guide with the full steps:

- **Backend:** [backend/README.md](backend/README.md). Python virtual environment, MySQL database, running the server.
- **Mobile app:** [frontend/README.md](frontend/README.md). Android SDK, `.env` settings, running on a phone or emulator.
- **Admin panel:** [admin/README.md](admin/README.md). Running it locally and redeploying the hosted panel.
- **Step by step with screenshots:** [docs/Setup.md](docs/Setup.md). Admin panel, backend and database.

### Quick start

You need Python 3, Node.js, MySQL (WAMP on Windows works) and, for the mobile app, the Android SDK.

1. **Database.** Create an empty MySQL database named `beanchilling`.
2. **Backend** (in `backend/`):

   ```bash
   python -m venv .env
   .\.env\Scripts\activate
   pip install -r requirements.txt
   copy .env.example .env.local
   flask --app run:server db upgrade
   python run.py
   ```

   The virtual environment uses the folder name `.env`, so the backend's settings go in `.env.local` instead. The server listens on `http://localhost:5000`.

3. **Mobile app** (in `frontend/`, with an emulator running or a phone connected):

   ```bash
   npm install
   copy .env.example .env
   npm run start-rc
   ```

   Then, in a second terminal, run `npm run android`. Use `start-rc` (Metro with a cleared cache) whenever `.env` changes, because its values are built into the app.

4. **Admin panel** (in `admin/`):

   ```bash
   npm install
   npm run dev
   ```

On macOS or Linux, use `source .env/bin/activate` and `cp` instead of `.\.env\Scripts\activate` and `copy`.

### Not included in a fresh clone

- **The leaf classifier model.** The model files (`.pt`, `.onnx`) are not in git. Without them the app still works, but leaf identification returns an error. See [backend/app/ml_models/README.md](backend/app/ml_models/README.md) for where they go.
- **Photo storage.** Tree and leaf photos are stored in Dropbox. Fill in the `DROPBOX_*` values in `backend/.env.local` to enable uploads. Without them the server runs without photo storage.
- **Map key.** The map needs a MapTiler key (`MAPTILER_KEY` in `frontend/.env`).

### Default admin account

A fresh database comes with one admin account, created by the migration `backend/migrations/versions/b0084fd4a53e_insert_default_admin_user.py`. Its email and password are listed in [admin/README.md](admin/README.md). Change them on any server other than your own machine.

## Testing

| What | Where | Command |
| --- | --- | --- |
| Backend unit and integration tests | `backend/` | `pytest` |
| Mobile app unit tests | `frontend/` | `npm test` |
| Mobile app UI tests (Maestro) | `frontend/.maestro/` | `.\run.ps1`, see [its README](frontend/.maestro/README.md) |
| Backend endpoint checks (`.http` files) | `admin/tests/` | see [its README](admin/tests/README.md) |
| Load test | `loadtest/` | see [its README](loadtest/README.md) |

## Home server

The release builds and the hosted admin panel (https://beanchilling-admin.pages.dev) talk to a backend on the team's home server, reached through a Cloudflare tunnel. The tunnel's address changes when it restarts, so the server publishes its current address to a GitHub Gist on every start (`backend/scripts/publish_tunnel_url.py`), and the app and the admin panel look it up there (`TUNNEL_DISCOVERY_URL` in their `.env` files).

To test a debug build on a phone over Wi-Fi against your own laptop, start the backend with `python serve.py` instead of `run.py`.

---

## Project structure

### Mobile app

```
frontend/
├── android/            # Native Android project (edit only if needed)
├── ios/                # Native iOS project (not used for releases)
├── .maestro/           # Maestro UI tests
├── __tests__/          # Jest unit tests
├── src/
│   ├── components/     # Reusable UI components
│   ├── screens/        # Screens, grouped by area (auth, farm, guest, home)
│   ├── navigation/     # Navigators and route config
│   ├── hooks/          # Custom hooks (useAuth, etc.)
│   ├── services/       # API calls, one folder per resource, plus apiClient.ts and server discovery
│   ├── store/          # State management
│   ├── styles/         # Shared style tokens and themes
│   ├── types/          # Shared TypeScript types
│   ├── utils/          # Pure helper functions
│   ├── constants/      # App-wide constants
│   └── assets/         # Images, fonts, icons
├── App.tsx             # Entry point: navigation and global providers
├── index.js
└── .env.example        # Template for .env
```

### Backend

```
backend/
├── app/
│   ├── routes/         # Flask blueprints, one file per resource; admin_routes/ for the admin panel
│   ├── services/       # Business logic called by routes (GIS, QR, harvests, variety classifier)
│   ├── models/         # SQLAlchemy models (database tables)
│   ├── schemas/        # Request and response validation
│   ├── middleware/     # Auth and error handlers
│   ├── exceptions/     # Custom exception types
│   ├── utils/          # Helper functions
│   ├── ml_models/      # Deployed classifier model files (not in git)
│   ├── config.py       # App config, loaded from environment variables
│   └── cli.py          # Extra flask commands
├── migrations/         # Database migrations (Flask-Migrate / Alembic)
├── scripts/            # Server helper scripts (tunnel address, exports, seeding)
├── tests/              # pytest tests
├── requirements.txt
├── .env.example        # Template for .env.local
├── run.py              # Development server (localhost, debugger on)
└── serve.py            # Server for phones on the network and the home server (waitress)
```

### Admin panel

```
admin/
├── src/
│   ├── components/     # Reusable UI components (Untitled UI ones in components/untitled-ui/)
│   ├── pages/          # Route-level views (auth, overview, management, monitoring, system)
│   ├── layouts/        # Page layouts
│   ├── routes/         # Route definitions and guards
│   ├── providers/      # Context providers (routing, theme)
│   ├── services/       # API calls to the Flask backend
│   ├── config/         # App configuration
│   ├── constants/
│   ├── hooks/
│   ├── styles/         # Shared styles and theme CSS
│   ├── types/          # Shared TypeScript types
│   ├── utils/          # Pure helper functions
│   ├── assets/
│   ├── App.tsx
│   └── main.tsx        # Vite entry point
├── tests/              # .http files for checking backend endpoints
├── public/             # Static files served as-is
├── index.html          # Vite HTML entry point
├── vite.config.ts
└── .env.example
```

---

## Conventions

Indent with **4 spaces**, not tabs.

### Backend (Python / Flask)

Follow [PEP 8](https://peps.python.org/pep-0008/). Quick guide:

| Item | Convention | Example |
| --- | --- | --- |
| Functions and variables | `snake_case` | `def get_tree_profile():` |
| Classes (models, schemas) | `PascalCase` | `class TreeProfile:` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_UPLOAD_SIZE_MB = 10` |
| Files, modules, packages, folders | `snake_case` | `tree_routes.py`, `user_service.py` |
| Flask blueprints | `snake_case` ending in `_bp` | `tree_bp = Blueprint("tree_bp", __name__)` |
| API routes | `kebab-case`, plural nouns | `/api/coffee-trees`, `/api/farm-owners` |

### Frontend (mobile app and admin panel)

| Item | Convention | Example |
| --- | --- | --- |
| Component files | `PascalCase.tsx` | `TreeCard.tsx`, `LoginScreen.tsx` |
| Component functions | `PascalCase` | `function TreeCard() {}` |
| Types and interfaces | `PascalCase` | `interface TreeProfile {}`, `type UserRole` |
| Other functions | `camelCase` | `function formatDate() {}` |
| Hooks | `camelCase` starting with `use` | `useAuth()`, `useTreeProfile()` |
| Variables | `camelCase` | `const treeCount = 5` |
| Constants | `UPPER_SNAKE_CASE` | `const MAX_TREES_PER_FARM = 500` |
| Other files (services, utils, hooks) | `camelCase.ts` | `apiClient.ts`, `useAuth.ts` |
| Style files | match the component | `TreeCard.styles.ts` |
| Folders | `camelCase` or `lowercase` | `components/`, `navigation/` |

**Rule of thumb:** if it renders JSX or is a type, it's PascalCase. Everything else is camelCase.

React Native uses a component-based architecture: build screens out of small, reusable components.

### Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add QR code scanning for tree profiles
fix: handle null GPS coordinates on tree save
chore: bump react-native-maps to 1.10
docs: update backend setup instructions
```

### Branches

Name branches `prefix/short-description`, for example `feature/tree-qr-scan` or `bugfix/gps-null-crash`.

| Prefix | Use for |
| --- | --- |
| `feature` | New functionality |
| `bugfix` | Fixing a bug |
| `hotfix` | Urgent bug fix |
| `chore` | Tasks that don't change behaviour |
| `docs` | Documentation changes |
| `refactor` | Restructuring code, files and folders |
| `test` | Adding or fixing tests |
| `style` | Formatting and linting, no code changes |
