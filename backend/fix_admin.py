from app import create_app
from extensions import db
from models import User, BankAccount
import random, string

app = create_app()
with app.app_context():
    admin = User.query.filter_by(email="admin@fraudportal.com").first()
    if not admin:
        admin = User(username="admin", email="admin@fraudportal.com",
                     full_name="System Admin", role="admin")
        db.session.add(admin)
        db.session.flush()
        print("Admin user created")
    admin.set_password("Admin@1234")
    db.session.commit()
    print("Password set OK")

    acc = BankAccount.query.filter_by(user_id=admin.id).first()
    if not acc:
        acc_num = "4" + "".join(random.choices(string.digits, k=15))
        acc = BankAccount(user_id=admin.id, account_number=acc_num,
                          bank_name="Chase Bank", account_type="credit",
                          balance=50000.0, typical_location="New York, US")
        db.session.add(acc)
        db.session.commit()
        print("Bank account created")
    else:
        print("Bank account exists:", acc.id)

    print("Done. Login: admin@fraudportal.com / Admin@1234")
