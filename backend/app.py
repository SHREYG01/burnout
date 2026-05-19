import os
from datetime import date, datetime
from io import BytesIO

from bson import ObjectId
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import DuplicateKeyError
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from werkzeug.security import check_password_hash, generate_password_hash


MONGO_URI = os.environ.get("MONGODB_URI", "mongodb://localhost:27017/")
MONGO_DB_NAME = os.environ.get("MONGODB_DB_NAME", "burnout_tracker")


def create_mongo_client() -> MongoClient:
    return MongoClient(MONGO_URI)


def init_database(database) -> None:
    database.users.create_index([("email", ASCENDING)], unique=True)
    database.daily_entries.create_index([("user_id", ASCENDING), ("entry_date", DESCENDING)])
    database.study_tasks.create_index([("user_id", ASCENDING), ("completed", ASCENDING), ("deadline", ASCENDING)])


def calculate_burnout_score(study_hours: float, sleep_hours: float, mood: int) -> dict:
    study_factor = min(max(study_hours, 0), 12) / 12 * 45
    sleep_penalty = max(0, 8 - sleep_hours)
    sleep_factor = min(sleep_penalty, 8) / 8 * 35
    mood_penalty = 10 - max(1, min(mood, 10))
    mood_factor = mood_penalty / 9 * 20

    score = round(min(100, study_factor + sleep_factor + mood_factor))

    if score >= 70:
        risk_level = "High"
    elif score >= 40:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    return {"score": score, "risk_level": risk_level}


def serialize_entry(document: dict) -> dict:
    burnout = calculate_burnout_score(
        document["study_hours"],
        document["sleep_hours"],
        document["mood"],
    )

    return {
        "id": str(document["_id"]),
        "user_id": document["user_id"],
        "date": document["entry_date"],
        "study_hours": document["study_hours"],
        "sleep_hours": document["sleep_hours"],
        "mood": document["mood"],
        "burnout_score": burnout["score"],
        "risk_level": burnout["risk_level"],
    }


def serialize_task(document: dict) -> dict:
    return {
        "id": str(document["_id"]),
        "user_id": document["user_id"],
        "title": document["title"],
        "deadline": document["deadline"],
        "completed": bool(document.get("completed", False)),
    }


def parse_entry_date(value: str) -> date | None:
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def generate_insights(rows: list[dict]) -> list[dict]:
    insights = []

    if not rows:
        return [
            {
                "title": "Start logging daily entries",
                "message": "Add a few study, sleep, and mood check-ins to unlock personalized insights.",
                "level": "good",
            }
        ]

    recent_rows = rows[:7]

    low_sleep_days = sum(1 for row in recent_rows if row["sleep_hours"] < 5)
    if low_sleep_days >= 2:
        insights.append(
            {
                "title": "Low sleep detected",
                "message": "You slept under 5 hours on multiple recent days, which can increase burnout risk.",
                "level": "high",
            }
        )

    high_study_streak = 0
    current_streak = 0
    for row in recent_rows:
        if row["study_hours"] > 8:
            current_streak += 1
            high_study_streak = max(high_study_streak, current_streak)
        else:
            current_streak = 0

    if high_study_streak >= 3:
        insights.append(
            {
                "title": "High workload pattern",
                "message": "Study hours stayed above 8 for several days in a row. Consider breaks or lighter sessions.",
                "level": "warning",
            }
        )

    mood_series = [row["mood"] for row in reversed(recent_rows)]
    if len(mood_series) >= 3 and mood_series[-1] < mood_series[0]:
        declining_steps = sum(
            1 for previous, current in zip(mood_series, mood_series[1:]) if current < previous
        )
        if declining_steps >= 2:
            insights.append(
                {
                    "title": "Mood trend is declining",
                    "message": "Your mood has trended downward across recent entries. A lighter workload or extra rest may help.",
                    "level": "warning",
                }
            )

    average_sleep = sum(row["sleep_hours"] for row in recent_rows) / len(recent_rows)
    average_mood = sum(row["mood"] for row in recent_rows) / len(recent_rows)

    if average_sleep >= 7 and average_mood >= 7 and not insights:
        insights.append(
            {
                "title": "Healthy balance detected",
                "message": "Recent sleep and mood patterns look steady. Keep protecting your rest and study rhythm.",
                "level": "good",
            }
        )

    if not insights:
        insights.append(
            {
                "title": "Routine looks fairly stable",
                "message": "No major burnout alerts were found in the last several entries, but keep watching sleep and mood.",
                "level": "good",
            }
        )

    return insights


def build_weekly_summary(rows: list[dict]) -> dict:
    if not rows:
        return {
            "total_study_hours": 0,
            "average_sleep_hours": 0,
            "average_mood": 0,
            "burnout_trend": "No data",
            "days_count": 0,
        }

    recent_rows = rows[:7]
    total_study_hours = round(sum(row["study_hours"] for row in recent_rows), 1)
    average_sleep_hours = round(
        sum(row["sleep_hours"] for row in recent_rows) / len(recent_rows), 1
    )
    average_mood = round(sum(row["mood"] for row in recent_rows) / len(recent_rows), 1)

    burnout_scores = [
        calculate_burnout_score(row["study_hours"], row["sleep_hours"], row["mood"])["score"]
        for row in reversed(recent_rows)
    ]

    if len(burnout_scores) < 2:
        burnout_trend = "Stable"
    else:
        score_change = burnout_scores[-1] - burnout_scores[0]
        if score_change >= 10:
            burnout_trend = "Increasing"
        elif score_change <= -10:
            burnout_trend = "Improving"
        else:
            burnout_trend = "Stable"

    return {
        "total_study_hours": total_study_hours,
        "average_sleep_hours": average_sleep_hours,
        "average_mood": average_mood,
        "burnout_trend": burnout_trend,
        "days_count": len(recent_rows),
    }


def build_gamification(rows: list[dict]) -> dict:
    if not rows:
        return {"streak": 0, "total_points": 0, "badges": []}

    sorted_dates = []
    seen_dates = set()

    for row in rows:
        parsed = parse_entry_date(row["entry_date"])
        if parsed and parsed not in seen_dates:
            seen_dates.add(parsed)
            sorted_dates.append(parsed)

    sorted_dates.sort(reverse=True)

    current_streak = 0
    if sorted_dates:
        latest_date = sorted_dates[0]
        gap_from_today = (date.today() - latest_date).days

        if gap_from_today <= 1:
            current_streak = 1
            previous_date = latest_date
            for entry_date in sorted_dates[1:]:
                if (previous_date - entry_date).days == 1:
                    current_streak += 1
                    previous_date = entry_date
                else:
                    break

    max_streak = 0
    temp_streak = 0
    previous_date = None
    for entry_date in sorted(sorted_dates):
        if previous_date and (entry_date - previous_date).days == 1:
            temp_streak += 1
        else:
            temp_streak = 1
        previous_date = entry_date
        max_streak = max(max_streak, temp_streak)

    entry_points = len(rows) * 10
    streak_bonus = (max_streak // 5) * 50
    total_points = entry_points + streak_bonus

    badges = []
    if len(rows) >= 1:
        badges.append({"name": "Starter", "icon": "🌱", "description": "Logged your first daily entry."})
    if max_streak >= 3:
        badges.append({"name": "Consistent", "icon": "🔥", "description": "Reached a 3-day streak."})
    if max_streak >= 5:
        badges.append({"name": "Focused", "icon": "🎯", "description": "Reached a 5-day streak."})
    if max_streak >= 10:
        badges.append(
            {
                "name": "Discipline Master",
                "icon": "🏅",
                "description": "Reached a 10-day streak.",
            }
        )

    return {"streak": current_streak, "total_points": total_points, "badges": badges}


def generate_weekly_report_pdf(summary: dict, user_label: str) -> BytesIO:
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    pdf.setTitle("Weekly Productivity and Burnout Report")
    pdf.setFillColor(colors.HexColor("#0f172a"))
    pdf.rect(0, 0, width, height, stroke=0, fill=1)

    pdf.setFillColor(colors.HexColor("#22c55e"))
    pdf.rect(40, height - 110, width - 80, 70, stroke=0, fill=1)

    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 22)
    pdf.drawString(56, height - 70, "Weekly Productivity Report")
    pdf.setFont("Helvetica", 11)
    pdf.drawString(56, height - 90, f"Student Productivity and Burnout Tracker | {user_label}")

    pdf.setFillColor(colors.HexColor("#e2e8f0"))
    pdf.setFont("Helvetica-Bold", 15)
    pdf.drawString(56, height - 150, "Summary")

    pdf.setFont("Helvetica", 12)
    summary_lines = [
        f"Total study hours: {summary['total_study_hours']}",
        f"Average sleep: {summary['average_sleep_hours']} hours",
        f"Average mood: {summary['average_mood']}/10",
        f"Burnout trend: {summary['burnout_trend']}",
        f"Entries counted: {summary['days_count']}",
    ]

    current_y = height - 185
    for line in summary_lines:
        pdf.drawString(60, current_y, line)
        current_y -= 24

    pdf.setFont("Helvetica-Bold", 15)
    pdf.drawString(56, current_y - 10, "Interpretation")

    pdf.setFont("Helvetica", 12)
    interpretation = (
        "This report summarizes the most recent week of study, rest, and mood patterns "
        "to help identify healthy momentum or early burnout signals."
    )
    text_object = pdf.beginText(60, current_y - 40)
    text_object.setFillColor(colors.HexColor("#cbd5e1"))
    text_object.setLeading(18)
    for line in interpretation.split(". "):
        cleaned = line.strip()
        if cleaned:
            suffix = "" if cleaned.endswith(".") else "."
            text_object.textLine(cleaned + suffix)
    pdf.drawText(text_object)

    pdf.setFillColor(colors.HexColor("#94a3b8"))
    pdf.setFont("Helvetica-Oblique", 10)
    pdf.drawString(56, 46, "Generated automatically by the Student Productivity and Burnout Tracker.")

    pdf.showPage()
    pdf.save()
    buffer.seek(0)
    return buffer


def parse_object_id(value: str) -> ObjectId | None:
    try:
        return ObjectId(value)
    except Exception:
        return None


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app)

    mongo_client = create_mongo_client()
    mongo_db = mongo_client[MONGO_DB_NAME]
    init_database(mongo_db)

    app.config["MONGO_CLIENT"] = mongo_client
    app.config["MONGO_DB"] = mongo_db

    @app.after_request
    def add_cors_headers(response):
        response.headers["Access-Control-Allow-Origin"] = "http://localhost:5173"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, OPTIONS"
        return response

    @app.route("/", methods=["GET"])
    def home():
        return {"message": "Student Productivity and Burnout Tracker backend is running."}

    @app.route("/api/health", methods=["GET"])
    def health_check():
        database_status = "connected"
        try:
            mongo_client.admin.command("ping")
        except Exception:
            database_status = "error"

        return jsonify({"status": "ok", "service": "flask-backend", "database": database_status})

    @app.route("/api/signup", methods=["POST", "OPTIONS"])
    def signup():
        if request.method == "OPTIONS":
            return ("", 204)

        payload = request.get_json(silent=True) or {}
        email = (payload.get("email") or "").strip().lower()
        password = payload.get("password") or ""

        if not email or not password:
            return jsonify({"message": "Email and password are required."}), 400

        try:
            result = mongo_db.users.insert_one(
                {
                    "email": email,
                    "password_hash": generate_password_hash(password),
                    "created_at": datetime.utcnow(),
                }
            )
        except DuplicateKeyError:
            return jsonify({"message": "An account with this email already exists."}), 409

        return jsonify({"message": "Signup successful.", "user": {"id": str(result.inserted_id), "email": email}}), 201

    @app.route("/api/login", methods=["POST", "OPTIONS"])
    def login():
        if request.method == "OPTIONS":
            return ("", 204)

        payload = request.get_json(silent=True) or {}
        email = (payload.get("email") or "").strip().lower()
        password = payload.get("password") or ""

        if not email or not password:
            return jsonify({"message": "Email and password are required."}), 400

        user = mongo_db.users.find_one({"email": email})
        if user is None or not check_password_hash(user["password_hash"], password):
            return jsonify({"message": "Invalid email or password."}), 401

        return jsonify({"message": "Login successful.", "user": {"id": str(user["_id"]), "email": user["email"]}})

    @app.route("/api/entries", methods=["GET", "POST", "OPTIONS"])
    def entries():
        if request.method == "OPTIONS":
            return ("", 204)

        if request.method == "GET":
            user_id = (request.args.get("user_id") or "").strip()
            if not user_id:
                return jsonify({"message": "A valid user_id is required."}), 400

            rows = list(
                mongo_db.daily_entries.find({"user_id": user_id}).sort(
                    [("entry_date", DESCENDING), ("created_at", DESCENDING)]
                )
            )
            return jsonify({"entries": [serialize_entry(row) for row in rows]})

        payload = request.get_json(silent=True) or {}
        user_id = (payload.get("user_id") or "").strip()
        entry_date = (payload.get("date") or "").strip()

        try:
            study_hours = float(payload.get("study_hours"))
            sleep_hours = float(payload.get("sleep_hours"))
            mood = int(payload.get("mood"))
        except (TypeError, ValueError):
            return jsonify({"message": "Entry values must be valid numbers."}), 400

        if not user_id or not entry_date:
            return jsonify({"message": "User ID and date are required."}), 400
        if study_hours < 0 or sleep_hours < 0 or mood < 1 or mood > 10:
            return jsonify({"message": "Please enter realistic values for the daily entry."}), 400

        user = mongo_db.users.find_one({"_id": parse_object_id(user_id)})
        if user is None:
            return jsonify({"message": "User not found."}), 404

        created_entry = {
            "user_id": user_id,
            "entry_date": entry_date,
            "study_hours": study_hours,
            "sleep_hours": sleep_hours,
            "mood": mood,
            "created_at": datetime.utcnow(),
        }
        result = mongo_db.daily_entries.insert_one(created_entry)
        created_entry["_id"] = result.inserted_id

        return jsonify({"message": "Daily entry saved.", "entry": serialize_entry(created_entry)}), 201

    @app.route("/api/burnout/latest", methods=["GET", "OPTIONS"])
    def latest_burnout():
        if request.method == "OPTIONS":
            return ("", 204)

        user_id = (request.args.get("user_id") or "").strip()
        if not user_id:
            return jsonify({"message": "A valid user_id is required."}), 400

        latest_entry = mongo_db.daily_entries.find_one(
            {"user_id": user_id},
            sort=[("entry_date", DESCENDING), ("created_at", DESCENDING)],
        )
        if latest_entry is None:
            return jsonify({"burnout": None, "message": "No entries found for this user yet."})

        burnout = calculate_burnout_score(
            latest_entry["study_hours"],
            latest_entry["sleep_hours"],
            latest_entry["mood"],
        )

        return jsonify(
            {
                "burnout": {
                    "score": burnout["score"],
                    "risk_level": burnout["risk_level"],
                    "based_on_date": latest_entry["entry_date"],
                    "study_hours": latest_entry["study_hours"],
                    "sleep_hours": latest_entry["sleep_hours"],
                    "mood": latest_entry["mood"],
                }
            }
        )

    @app.route("/api/insights", methods=["GET", "OPTIONS"])
    def insights():
        if request.method == "OPTIONS":
            return ("", 204)

        user_id = (request.args.get("user_id") or "").strip()
        if not user_id:
            return jsonify({"message": "A valid user_id is required."}), 400

        rows = list(
            mongo_db.daily_entries.find({"user_id": user_id})
            .sort([("entry_date", DESCENDING), ("created_at", DESCENDING)])
            .limit(7)
        )
        return jsonify({"insights": generate_insights(rows)})

    @app.route("/api/summary/weekly", methods=["GET", "OPTIONS"])
    def weekly_summary():
        if request.method == "OPTIONS":
            return ("", 204)

        user_id = (request.args.get("user_id") or "").strip()
        if not user_id:
            return jsonify({"message": "A valid user_id is required."}), 400

        rows = list(
            mongo_db.daily_entries.find({"user_id": user_id})
            .sort([("entry_date", DESCENDING), ("created_at", DESCENDING)])
            .limit(7)
        )
        return jsonify({"summary": build_weekly_summary(rows)})

    @app.route("/api/tasks", methods=["GET", "POST", "OPTIONS"])
    def tasks():
        if request.method == "OPTIONS":
            return ("", 204)

        if request.method == "GET":
            user_id = (request.args.get("user_id") or "").strip()
            if not user_id:
                return jsonify({"message": "A valid user_id is required."}), 400

            rows = list(
                mongo_db.study_tasks.find({"user_id": user_id}).sort(
                    [("completed", ASCENDING), ("deadline", ASCENDING), ("created_at", DESCENDING)]
                )
            )
            return jsonify({"tasks": [serialize_task(row) for row in rows]})

        payload = request.get_json(silent=True) or {}
        user_id = (payload.get("user_id") or "").strip()
        title = (payload.get("title") or "").strip()
        deadline = (payload.get("deadline") or "").strip()

        if not user_id or not title or not deadline:
            return jsonify({"message": "User ID, task title, and deadline are required."}), 400

        user = mongo_db.users.find_one({"_id": parse_object_id(user_id)})
        if user is None:
            return jsonify({"message": "User not found."}), 404

        created_task = {
            "user_id": user_id,
            "title": title,
            "deadline": deadline,
            "completed": False,
            "created_at": datetime.utcnow(),
        }
        result = mongo_db.study_tasks.insert_one(created_task)
        created_task["_id"] = result.inserted_id

        return jsonify({"message": "Task added.", "task": serialize_task(created_task)}), 201

    @app.route("/api/tasks/<task_id>", methods=["PUT", "OPTIONS"])
    def update_task(task_id: str):
        if request.method == "OPTIONS":
            return ("", 204)

        payload = request.get_json(silent=True) or {}
        completed = payload.get("completed")
        if completed is None:
            return jsonify({"message": "Completed status is required."}), 400

        object_id = parse_object_id(task_id)
        if object_id is None:
            return jsonify({"message": "Task not found."}), 404

        mongo_db.study_tasks.update_one({"_id": object_id}, {"$set": {"completed": bool(completed)}})
        updated_task = mongo_db.study_tasks.find_one({"_id": object_id})
        if updated_task is None:
            return jsonify({"message": "Task not found."}), 404

        return jsonify({"message": "Task updated.", "task": serialize_task(updated_task)})

    @app.route("/api/tasks/complete", methods=["POST", "OPTIONS"])
    def complete_task():
        if request.method == "OPTIONS":
            return ("", 204)

        payload = request.get_json(silent=True) or {}
        object_id = parse_object_id(payload.get("task_id"))
        if object_id is None:
            return jsonify({"message": "A valid task_id is required."}), 400

        mongo_db.study_tasks.update_one({"_id": object_id}, {"$set": {"completed": True}})
        completed_task = mongo_db.study_tasks.find_one({"_id": object_id})
        if completed_task is None:
            return jsonify({"message": "Task not found."}), 404

        return jsonify({"status": "ok", "task": serialize_task(completed_task)})

    @app.route("/api/achievements", methods=["GET", "OPTIONS"])
    def achievements():
        if request.method == "OPTIONS":
            return ("", 204)

        user_id = (request.args.get("user_id") or "").strip()
        if not user_id:
            return jsonify({"message": "A valid user_id is required."}), 400

        rows = list(
            mongo_db.daily_entries.find({"user_id": user_id}, {"entry_date": 1}).sort(
                [("entry_date", DESCENDING), ("created_at", DESCENDING)]
            )
        )
        return jsonify({"achievements": build_gamification(rows)})

    @app.route("/api/report/weekly", methods=["GET", "OPTIONS"])
    def weekly_report():
        if request.method == "OPTIONS":
            return ("", 204)

        user_id = (request.args.get("user_id") or "").strip()
        if not user_id:
            return jsonify({"message": "A valid user_id is required."}), 400

        user = mongo_db.users.find_one({"_id": parse_object_id(user_id)})
        if user is None:
            return jsonify({"message": "User not found."}), 404

        rows = list(
            mongo_db.daily_entries.find({"user_id": user_id})
            .sort([("entry_date", DESCENDING), ("created_at", DESCENDING)])
            .limit(7)
        )
        summary = build_weekly_summary(rows)
        pdf_buffer = generate_weekly_report_pdf(summary, user["email"])

        return send_file(
            pdf_buffer,
            mimetype="application/pdf",
            as_attachment=True,
            download_name="weekly-productivity-report.pdf",
        )

    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True)
