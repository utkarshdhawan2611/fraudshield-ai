import os
from flask import Flask
from config import config
from extensions import db, jwt, socketio, cors
from routes.auth import auth_bp
from routes.transactions import tx_bp
from routes.fraud import fraud_bp
from routes.complaints import complaints_bp
from routes.admin import admin_bp
from routes.seed import seed_bp
from routes.cards import cards_bp
from routes.bulk_seed import bulk_bp
from routes.webhook import webhook_bp
from routes.sms_parser import sms_bp
from routes.behavior import behavior_bp
from routes.merchant_reports import merchant_bp

def create_app(config_name=None):
    config_name = config_name or os.getenv("FLASK_ENV", "development")
    app = Flask(__name__)
    app.config.from_object(config.get(config_name, config["default"]))

    # Init extensions
    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})
    socketio.init_app(app)

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(tx_bp)
    app.register_blueprint(fraud_bp)
    app.register_blueprint(complaints_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(seed_bp)
    app.register_blueprint(cards_bp)
    app.register_blueprint(bulk_bp)
    app.register_blueprint(webhook_bp)
    app.register_blueprint(sms_bp)
    app.register_blueprint(behavior_bp)
    app.register_blueprint(merchant_bp)

    # WebSocket events
    from flask_socketio import join_room
    @socketio.on("join")
    def on_join(data):
        room = f"user_{data.get('user_id')}"
        join_room(room)

    # Create tables and seed admin
    with app.app_context():
        db.create_all()
        _seed_admin()
        # Pre-load ML model
        from ml.fraud_model import load_model
        load_model()

    return app

def _seed_admin():
    from models import User, BankAccount
    import random, string
    try:
        existing = User.query.filter_by(email="admin@fraudportal.com").first()
        if not existing:
            admin = User(username="admin", email="admin@fraudportal.com",
                         full_name="System Admin", role="admin")
            admin.set_password("Admin@1234")
            db.session.add(admin)
            db.session.flush()
            acc_num = "4" + "".join(random.choices(string.digits, k=15))
            account = BankAccount(
                user_id=admin.id, account_number=acc_num,
                bank_name="State Bank of India", account_type="credit",
                balance=500000.00, currency="INR", typical_location="Mumbai, MH",
            )
            db.session.add(account)
            db.session.commit()
        else:
            # Always reset password on startup to ensure it works
            existing.set_password("Admin@1234")
            db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Admin seed error: {e}")

if __name__ == "__main__":
    app = create_app()
    from services.scheduler_service import start_scheduler
    start_scheduler(app)
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)
