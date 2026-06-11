import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, redirect
from flask_cors import CORS
from config import Config
from backend.helpers import init_all_csvs
from routes.auth_routes import auth_bp
from routes.expense_routes import expense_bp
from routes.budget_routes import budget_bp
from routes.report_routes import report_bp

app = Flask(__name__)
app.secret_key = Config.SECRET_KEY
CORS(app)

app.register_blueprint(auth_bp)
app.register_blueprint(expense_bp)
app.register_blueprint(budget_bp)
app.register_blueprint(report_bp)

@app.route("/")
def index():
    return redirect("/dashboard")

if __name__ == "__main__":
    init_all_csvs()
    print("[Server] SpendWise running at http://127.0.0.1:8080")
    app.run(host="0.0.0.0", port=8080, debug=False)
