# EMR Simulator

A full-stack Electronic Medical Record (EMR) training system built with Express, SQLite, and session authentication. This simulator provides a realistic clinical documentation environment for training purposes.

## Features

- **Patient Management**: View, search, and manage patient records with detailed demographics
- **Clinical Documentation**:
  - Medications with dosage and instructions
  - Lab results and imaging studies
  - Orders (labs, imaging, consults, studies)
  - Consultations with specialty tracking
  - Problem list with status tracking and annotations
  - Physician notes with comprehensive clinical sections
  - Nursing notes with vital signs
  - Allergy tracking with drug allergy alerts
- **Status Management**: Click-to-change status for patients, orders, consultations, studies, and problems via dropdown menus
- **AI Features**: AI case generation and streaming AI patient interview (Gemini)
- **Authentication**: Session-based login with bcryptjs password hashing and a server-side patient password gate
- **Responsive Design**: Clean, modern UI with Tabler icons; mobile-friendly down to 390px

## Prerequisites

- Node.js 22 (see `.nvmrc`)
- npm (comes with Node.js)

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Jack-W-Fan/EMR-Simulator
   cd EMR-Simulator
   ```

2. **Install dependencies** (backend and frontend)
   ```bash
   npm install
   cd frontend && npm install && cd ..
   ```

3. **Create environment file**
   Create a `.env` file in the root directory:
   ```
   SESSION_SECRET=your-secret-key-here
   PORT=3000
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-3.5-flash
   ```
   - `SESSION_SECRET` — secret used to sign session cookies (required in production).
   - `GEMINI_API_KEY` — used by the AI case generator and AI interview features.
   - `GEMINI_MODEL` — optional; defaults to `gemini-3.5-flash`.
   - `EMR_DB_PATH` — optional; location of the SQLite file (defaults to `emr.db` in the project root).

## Running the Application

1. **Build the frontend** (Express serves `frontend/dist`)
   ```bash
   cd frontend && npm run build && cd ..
   ```

2. **Start the server**
   ```bash
   npm start
   ```

3. **Access the application**
   Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

4. **Default login**
   - Email: `Admin@gmail.com`
   - Password: `SecureP@ssw0rd!`

For frontend development with hot reload, run `cd frontend && npm run dev` (Vite dev server proxies `/api` to the Express server on :3000).

## Testing

**Backend** — `node:test` suite running against a throwaway temporary database (never the real `emr.db`):

```bash
npm test
```

Covers authentication, the patient access gate, CRUD round-trips for every clinical resource, the EHR file parser, case generation, and the streaming AI interview endpoint.

**Frontend** — Vitest component tests:

```bash
cd frontend && npx vitest run
```

## Project Structure

```
EMR-Simulator/
├── frontend/                # Vite + React 18 + TypeScript frontend (built to frontend/dist)
│   ├── src/
│   │   ├── components/      # Page and panel components (Schedule, PatientChart, panels, ui)
│   │   ├── hooks/           # useAuth, usePatient, useNoteDraft
│   │   ├── lib/             # esc.ts (escaping), report.ts (docx generation)
│   │   ├── styles/          # style.css (landing), emr.css (EMR route chunk)
│   │   ├── App.tsx          # HashRouter routes (/#/emr, /#/wellness-grove)
│   │   └── api.ts           # API client
│   └── package.json
├── routes/
│   ├── auth.js              # Auth routes (login, register, me, user)
│   ├── ehr-upload.js        # EHR document upload/parsing
│   └── patients/            # Patient routes, split by resource
│       ├── index.js         # Core patient routes + router mounting
│       ├── shared.js        # Shared helpers (auth, locking, clinical data)
│       ├── medications.js   # Medications
│       ├── orders.js        # Orders
│       ├── problems.js      # Problem list
│       ├── consultations.js # Consultations
│       ├── studies.js       # Diagnostic studies
│       ├── notes.js         # Physician notes
│       ├── nursing.js       # Nursing notes
│       ├── imaging.js       # Medical imaging
│       ├── allergies.js     # Allergy tracking
│       ├── interview.js     # AI interview (SSE)
│       ├── generateCase.js  # AI case generation
│       └── access.js        # Patient access/lock/password
├── lib/
│   └── labNames.js          # Lab name normalization
├── test/                    # node:test suite
├── database.js              # SQLite (node:sqlite DatabaseSync) initialization and persistence
├── server.js                # Express server setup
├── .github/workflows/
│   └── ci-deploy.yml        # CI (tests) + CD (SSH deploy to Bluehost with pm2)
├── package.json
└── README.md
```

## Technologies Used

- **Backend**: Node.js 22, Express.js
- **Database**: SQLite via the built-in `node:sqlite` module (no native compilation needed)
- **Authentication**: express-session with bcryptjs password hashing
- **Frontend**: React 18, TypeScript, Vite, react-router (HashRouter)
- **AI**: Google Gemini (`@google/genai`) for case generation and the interview
- **Icons**: Tabler Icons

## Database Schema

The application uses SQLite with the following tables:
- `users` - Account holders
- `patients` - Patient demographics and appointment info
- `medications` - Patient medications
- `orders` - Lab, imaging, consult, and study orders
- `consultations` - Consultation requests and results
- `studies` - Diagnostic studies and results
- `problems` - Patient problem list with status and annotations
- `physician_notes` - Comprehensive clinical documentation
- `nursing_notes` - Nursing documentation with vital signs
- `allergies` - Patient allergy tracking
- `imaging` - Medical imaging attachments

Indexes are created on `patient_mr` columns and `users.email` for fast lookups.

## API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/logout` - User logout

### Patients
- `GET /api/patients` - Get all patients
- `GET /api/patients/:mr` - Get patient clinical data
- `PUT /api/patients/:mr` - Update patient info
- `DELETE /api/patients/:mr` - Delete patient
- `PUT /api/patients/:mr/status` - Update patient status

### Medications
- `GET /api/patients/:mr/medications` - Get patient medications
- `POST /api/patients/:mr/medications` - Add medication
- `DELETE /api/patients/:mr/medications/:id` - Delete medication

### Orders
- `GET /api/patients/:mr/orders` - Get patient orders
- `POST /api/patients/:mr/orders` - Add order
- `DELETE /api/patients/:mr/orders/:id` - Delete order
- `PUT /api/patients/:mr/orders/:id/status` - Update order status

### Consultations
- `GET /api/patients/:mr/consultations` - Get consultations
- `POST /api/patients/:mr/consultations` - Add consultation
- `DELETE /api/patients/:mr/consultations/:id` - Delete consultation
- `PUT /api/patients/:mr/consultations/:id/status` - Update consultation status

### Studies
- `GET /api/patients/:mr/studies` - Get studies
- `POST /api/patients/:mr/studies` - Add study
- `DELETE /api/patients/:mr/studies/:id` - Delete study
- `PUT /api/patients/:mr/studies/:id/status` - Update study status

### Problems
- `GET /api/patients/:mr/problems` - Get problems
- `POST /api/patients/:mr/problems` - Add problem
- `DELETE /api/patients/:mr/problems/:id` - Delete problem
- `PUT /api/patients/:mr/problems/:id/status` - Update problem status

### Physician Notes
- `GET /api/patients/:mr/physician-notes` - Get physician notes
- `POST /api/patients/:mr/physician-notes` - Add physician note
- `DELETE /api/patients/:mr/physician-notes/:id` - Delete physician note

### Nursing Notes
- `GET /api/patients/:mr/nursing-notes` - Get nursing notes
- `POST /api/patients/:mr/nursing-notes` - Add nursing note
- `DELETE /api/patients/:mr/nursing-notes/:id` - Delete nursing note

### Allergies
- `GET /api/patients/:mr/allergies` - Get allergies
- `POST /api/patients/:mr/allergies` - Add allergy
- `DELETE /api/patients/:mr/allergies/:id` - Delete allergy

### Imaging
- `GET /api/patients/:mr/imaging` - Get imaging
- `POST /api/patients/:mr/imaging` - Add imaging
- `DELETE /api/patients/:mr/imaging/:id` - Delete imaging

### Resetting the Database

To reset the database (delete all data):
1. Stop the server
2. Delete the `.db` file in the project root
3. Restart the server (database will be recreated)

## Deployment (Bluehost VPS + GitHub Actions)

The `CI & Deploy` workflow (`.github/workflows/ci-deploy.yml`) runs on pushes to `main`/`develop` and pull requests to `main`:

1. **Test & build** — backend `node:test` suite + frontend Vitest + `vite build`
2. **Deploy** (only on `main`) — SSHes into the VPS, runs `git pull`, `npm ci`, rebuilds the frontend, backs up `emr.db`, and restarts the pm2 process named `emr`

**One-time setup:**
- VPS: Node.js 22, the repo checked out at `BH_REPO_PATH` tracking `origin/main`, and a pm2 process named `emr` running `node server.js`
- GitHub repository secrets: `BH_HOST`, `BH_USER`, `BH_KEY` (private SSH key, no passphrase), `BH_REPO_PATH`
- VPS `.env`: at minimum a real `SESSION_SECRET`, `GEMINI_API_KEY`, and `PORT`

## License

This project is for educational and training purposes.

## Support

For issues or questions, please open an issue on GitHub.
