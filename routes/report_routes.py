import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from flask import Blueprint, request, jsonify, session, redirect, render_template
from backend.reports import get_monthly_report, get_month_comparison
from backend.statistics import get_daily_spending
from backend.helpers import get_current_month

report_bp = Blueprint("reports", __name__)

def login_required():
    if "user_id" not in session:
        return jsonify({"success": False, "error": "Login required"}), 401
    return None

@report_bp.route("/reports")
def reports_page():
    if "user_id" not in session:
        return redirect("/login")
    return render_template("reports.html")

@report_bp.route("/api/reports/monthly", methods=["GET"])
def monthly():
    err = login_required()
    if err: return err
    month = request.args.get("month", get_current_month())
    data = get_monthly_report(session["user_id"], month)
    return jsonify({"success": True, "data": data})

@report_bp.route("/api/reports/daily", methods=["GET"])
def daily():
    err = login_required()
    if err: return err
    month = request.args.get("month", get_current_month())
    data = get_daily_spending(session["user_id"], month)
    return jsonify({"success": True, "data": data})

@report_bp.route("/api/reports/comparison", methods=["GET"])
def comparison():
    err = login_required()
    if err: return err
    data = get_month_comparison(session["user_id"])
    return jsonify({"success": True, "data": data})