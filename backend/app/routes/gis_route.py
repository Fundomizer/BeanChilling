from flask import Blueprint, jsonify
from app.services.gis_services import calc_location

location_bp = Blueprint("location", __name__)

@location_bp.route("/location", methods=["GET"])
def get_location():
    return calc_location()