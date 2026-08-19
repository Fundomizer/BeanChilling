from flask import Flask
from app.routes.gis_route import location_bp

server = Flask(__name__, static_folder="")

server.register_blueprint(location_bp)
