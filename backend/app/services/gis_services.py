from flask import jsonify

# This is simply a placeholder
def calc_location():
    print("Calculating location")
    return jsonify({"message":"Location is at the following Latitude and Longitude"})