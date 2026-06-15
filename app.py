import os
from datetime import datetime

from flask import Flask, jsonify, render_template, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy import Integer, Float, String, DateTime
from dotenv import load_dotenv

load_dotenv()

class Base(DeclarativeBase):
    pass

db = SQLAlchemy(model_class=Base)

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", "sqlite:///campus.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db.init_app(app)

class Point(db.Model):
    __tablename__ = "points"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False, default="other")
    occupancy: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # 0-100
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

with app.app_context():
    db.create_all()
    # Seed data if empty
    if not Point.query.first():
        seed = [
            Point(name="Main Library", lat=40.7128, lng=-74.0060, category="library", occupancy=75),
            Point(name="Student Lounge", lat=40.7135, lng=-74.0055, category="lounge", occupancy=20),
            Point(name="Quiet Study Room", lat=40.7140, lng=-74.0070, category="study", occupancy=10),
            Point(name="Engineering Building", lat=40.7145, lng=-74.0045, category="building", occupancy=50),
            Point(name="Cafe", lat=40.7130, lng=-74.0030, category="cafe", occupancy=60),
        ]
        db.session.add_all(seed)
        db.session.commit()

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/points", methods=["GET"])
def get_points():
    points = Point.query.order_by(Point.timestamp.desc()).all()
    return jsonify([
        {
            "id": p.id,
            "name": p.name,
            "lat": p.lat,
            "lng": p.lng,
            "category": p.category,
            "occupancy": p.occupancy,
            "timestamp": p.timestamp.isoformat()
        }
        for p in points
    ])

@app.route("/api/points", methods=["POST"])
def add_point():
    data = request.get_json()
    if not data or not all(k in data for k in ("name", "lat", "lng")):
        return jsonify({"error": "Missing required fields"}), 400
    point = Point(
        name=data["name"],
        lat=data["lat"],
        lng=data["lng"],
        category=data.get("category", "other"),
        occupancy=data.get("occupancy", 0)
    )
    db.session.add(point)
    db.session.commit()
    return jsonify({"id": point.id}), 201

if __name__ == "__main__":
    app.run(debug=True)
# not sure why
# trying
