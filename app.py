"""CampusCloud classroom API. Use fictional records only."""
import os
import hmac
import re
from functools import lru_cache
from flask import Flask, jsonify, request
from pymongo import MongoClient, ASCENDING
from pymongo.errors import PyMongoError, DuplicateKeyError

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

@lru_cache(maxsize=1)
def collection():
    client = MongoClient(os.environ["MONGODB_URI"], serverSelectionTimeoutMS=5000)
    col = client[os.getenv("DB_NAME", "cloud_students")]["students"]
    col.create_index([("roll_number", ASCENDING)], unique=True)
    return col

@app.after_request
def cors(response):
    allowed = os.getenv("FRONTEND_ORIGIN", "").rstrip("/")
    if allowed and request.headers.get("Origin") == allowed:
        response.headers["Access-Control-Allow-Origin"] = allowed
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-Demo-Token"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS"
        response.headers["Vary"] = "Origin"
    response.headers["Cache-Control"] = "no-store"
    return response

def authorized():
    expected = os.getenv("DEMO_TOKEN", "")
    supplied = request.headers.get("X-Demo-Token", "")
    return len(expected) >= 20 and hmac.compare_digest(expected.encode(), supplied.encode())

def validate(data, editing=False):
    if not isinstance(data, dict):
        raise ValueError("Invalid request.")
    record = {}
    for field in ("name", "department"):
        value = data.get(field)
        if not isinstance(value, str) or not 1 <= len(value.strip()) <= 80:
            raise ValueError("Enter a valid " + field + ".")
        record[field] = value.strip()
    if not editing:
        roll = data.get("roll_number", "")
        if not isinstance(roll, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", roll.strip()):
            raise ValueError("Roll number must contain 1–40 letters, digits, hyphens or underscores.")
        record["roll_number"] = roll.strip().upper()
    year = data.get("year", "1")
    status = data.get("status", "Active")
    if year not in ("1", "2", "3", "4") or status not in ("Active", "Graduated", "On hold"):
        raise ValueError("Invalid year or status.")
    record.update(year=year, status=status)
    return record

@app.get("/health")
def health():
    return jsonify(status="ok")

@app.get("/api/status")
def status():
    if not authorized():
        return jsonify(error="Invalid demo token"), 401
    try:
        collection().database.client.admin.command("ping")
        return jsonify(status="connected", database="MongoDB")
    except (PyMongoError, KeyError):
        return jsonify(error="Database unavailable. Review Render and Atlas settings."), 503

@app.route("/api/students", methods=["GET", "POST"])
def students():
    if not authorized():
        return jsonify(error="Invalid demo token"), 401
    try:
        if request.method == "POST":
            record = validate(request.get_json(silent=True))
            collection().insert_one(record)
            return jsonify(message="Student added"), 201
        rows = list(collection().find({}, {"_id": 0}).sort("roll_number", 1).limit(500))
        for row in rows:
            row.setdefault("year", "1")
            row.setdefault("status", "Active")
        return jsonify(rows)
    except ValueError as exc:
        return jsonify(error=str(exc)), 400
    except DuplicateKeyError:
        return jsonify(error="Roll number already exists"), 409
    except (PyMongoError, KeyError):
        return jsonify(error="Database unavailable. Review Render and Atlas settings."), 503

@app.route("/api/students/<roll_number>", methods=["PATCH", "DELETE"])
def student(roll_number):
    if not authorized():
        return jsonify(error="Invalid demo token"), 401
    try:
        query = {"roll_number": roll_number}
        if request.method == "PATCH":
            record = validate(request.get_json(silent=True), editing=True)
            result = collection().update_one(query, {"$set": record})
            found = result.matched_count
        else:
            found = collection().delete_one(query).deleted_count
        if not found:
            return jsonify(error="Student not found"), 404
        return jsonify(message="Student updated" if request.method == "PATCH" else "Student deleted")
    except ValueError as exc:
        return jsonify(error=str(exc)), 400
    except (PyMongoError, KeyError):
        return jsonify(error="Database unavailable. Review Render and Atlas settings."), 503

if __name__ == "__main__":
    app.run()
