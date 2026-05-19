# Student Productivity and Burnout Tracker

Step 1 scaffold for a full-stack app with:

- `frontend/` - React + Tailwind CSS starter
- `backend/` - Flask + MongoDB starter

Current auth setup:

- `POST /api/signup` - create a user with email and hashed password
- `POST /api/login` - validate credentials and return basic user data
- `POST /api/entries` - save a daily entry for a user
- `GET /api/entries?user_id=<id>` - fetch a user's past entries
- `GET /api/burnout/latest?user_id=<id>` - fetch the latest burnout score and risk
- `GET /api/insights?user_id=<id>` - fetch recent rule-based wellbeing insights
- `GET /api/summary/weekly?user_id=<id>` - fetch weekly study, sleep, mood, and burnout trend summary
- `POST /api/tasks` - add a study planner task
- `GET /api/tasks?user_id=<id>` - fetch planner tasks
- `PUT /api/tasks/<task_id>` - mark a task completed or pending
- `GET /api/achievements?user_id=<id>` - fetch streak, points, and earned badges
- `GET /api/report/weekly?user_id=<id>` - generate and download a weekly PDF report
- Frontend login/signup UI with local session state in `localStorage`

## Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

## Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
flask --app app run --debug
```

The backend runs on `http://127.0.0.1:5000`.

Health check:

```bash
http://127.0.0.1:5000/api/health
```

Auth endpoints:

```bash
POST http://127.0.0.1:5000/api/signup
POST http://127.0.0.1:5000/api/login
POST http://127.0.0.1:5000/api/entries
GET  http://127.0.0.1:5000/api/entries?user_id=1
GET  http://127.0.0.1:5000/api/burnout/latest?user_id=1
GET  http://127.0.0.1:5000/api/insights?user_id=1
GET  http://127.0.0.1:5000/api/summary/weekly?user_id=1
POST http://127.0.0.1:5000/api/tasks
GET  http://127.0.0.1:5000/api/tasks?user_id=1
PUT  http://127.0.0.1:5000/api/tasks/1
GET  http://127.0.0.1:5000/api/achievements?user_id=1
GET  http://127.0.0.1:5000/api/report/weekly?user_id=1
```
