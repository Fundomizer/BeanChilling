"""Shared Flask extension instances.

Kept in their own module (instead of instantiated inside app/__init__.py)
so models, routes, and services can `from app.extensions import db` without
that import triggering the app factory and causing a circular import.
"""
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()
