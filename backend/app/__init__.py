from flask import Flask

from app.config import Config
from app.extensions import cors, db, jwt, migrate


def create_app(config_class: type = Config) -> Flask:
    # No static folder: `static_folder=""` used to serve this whole package
    # (every .py file, config.py included, and the model checkpoint) to
    # anyone at the site root.
    app = Flask(__name__, static_folder=None)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    # Wide open for now -- the mobile app and the admin web app both need to
    # call this from different origins during dev, and there's no cookie-based
    # session to protect (auth is bearer-token JWT). Tighten to explicit
    # origins before this ever leaves a dev machine.
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})

    from app.services.login_throttle import LoginThrottle

    app.extensions["login_throttle"] = LoginThrottle()
    from app.services.inquiry_throttle import InquiryThrottle
    app.extensions["inquiry_throttle"] = InquiryThrottle()

    # Import models after db.init_app() so every table is registered on
    # SQLAlchemy's metadata before Flask-Migrate's autogenerate looks at it.
    from app import models  # noqa: F401

    from app.routes.activity_log_route import activity_log_bp
    from app.routes.auth_route import auth_bp
    from app.routes.coffee_tree_route import coffee_tree_bp
    from app.routes.coffee_variety_route import coffee_variety_bp
    from app.routes.dashboard_route import dashboard_bp
    from app.routes.farm_route import farm_bp
    from app.routes.gis_route import location_bp
    from app.routes.harvest_route import harvest_bp
    from app.routes.health_route import health_bp
    from app.routes.inquiry_route import inquiry_bp
    from app.routes.notification_route import notification_bp
    from app.routes.photo_route import photo_bp
    from app.routes.support_ticket_route import support_ticket_bp
    from app.routes.user_route import user_bp
    from app.routes.admin_routes.auth_admin_route import admin_auth_bp
    from app.routes.admin_routes.user_management_route import admin_users_bp
    from app.routes.admin_routes.farm_management_route import admin_farms_bp
    from app.routes.admin_routes.activity_logs_route import admin_activity_logs_bp
    from app.routes.admin_routes.dashboard_route import admin_dashboard_bp

    app.register_blueprint(activity_log_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(coffee_tree_bp)
    app.register_blueprint(coffee_variety_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(farm_bp)
    app.register_blueprint(location_bp)
    app.register_blueprint(harvest_bp)
    app.register_blueprint(health_bp)
    app.register_blueprint(inquiry_bp)
    app.register_blueprint(notification_bp)
    app.register_blueprint(photo_bp)
    app.register_blueprint(support_ticket_bp)
    app.register_blueprint(user_bp)
    app.register_blueprint(admin_auth_bp)
    app.register_blueprint(admin_users_bp)
    app.register_blueprint(admin_farms_bp)
    app.register_blueprint(admin_activity_logs_bp)
    app.register_blueprint(admin_dashboard_bp)

    from app.middleware.error_handlers import register_error_handlers

    register_error_handlers(app)

    from app.middleware.account_status import register_account_status_check

    register_account_status_check(app)

    from app.cli import register_cli

    register_cli(app)

    return app
