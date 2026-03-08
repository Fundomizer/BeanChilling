from flask import Flask
from routes.gis_route import location_bp

app = Flask(__name__, static_folder="")

app.register_blueprint(location_bp)
