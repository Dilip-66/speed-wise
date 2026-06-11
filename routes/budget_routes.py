import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify, session, redirect, render_template
from backend.budgets import get_budgets, set_budget, get_budget_alerts
from backend.statistics import get_category_totals
from backend.helpers import get_current_month
from backend.income import add_income, get_incomes
from config import Config

budget_bp = Blueprint("budgets", __name__)

def api_login_required():
    if "user_id" not in session:
        return jsonify({"success": False, "error": "Authentication required. Please log in."}), 401
    return None

@budget_bp.route("/budgets")
def budgets_page():
    if "user_id" not in session:
        return redirect("/login")
    return render_template("budgets.html", config=Config)

@budget_bp.route("/api/budgets", methods=["GET"])
def get_all():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    user_id = session["user_id"]
    month_year = request.args.get("month_year", get_current_month())
    data = get_budgets(user_id, month_year)
    return jsonify({"success": True, "data": data})

@budget_bp.route("/api/budgets", methods=["POST"])
def set():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    try:
        data = request.get_json() or {}
        user_id = session["user_id"]
        category = data.get("category")
        limit_amount = data.get("limit_amount")
        month_year = data.get("month_year", get_current_month())
        
        result = set_budget(user_id, category, limit_amount, month_year)
        return jsonify({"success": True, "message": "Budget limit set successfully", "data": result})
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@budget_bp.route("/api/budgets/alerts", methods=["GET"])
def alerts():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    user_id = session["user_id"]
    month_year = request.args.get("month_year", get_current_month())
    
    category_totals = get_category_totals(user_id, month_year)
    alerts_list = get_budget_alerts(user_id, category_totals, month_year)
    return jsonify({"success": True, "data": alerts_list})


@budget_bp.route("/api/incomes", methods=["GET"])
def list_incomes():
    auth_err = api_login_required()
    if auth_err:
        return auth_err

    user_id = session["user_id"]
    month_year = request.args.get("month_year", get_current_month())
    data = get_incomes(user_id, month_year)
    return jsonify({"success": True, "data": data})


@budget_bp.route("/api/incomes", methods=["POST"])
def create_income():
    auth_err = api_login_required()
    if auth_err:
        return auth_err

    try:
        data = request.get_json() or {}
        user_id = session["user_id"]
        account = data.get("account", "Primary")
        amount = data.get("amount")
        month_year = data.get("month_year")
        date = data.get("date")
        notes = data.get("notes", "")
        category = data.get("category", "Others")

        if not month_year:
            from backend.helpers import get_current_month
            month_year = get_current_month()

        new_income = add_income(user_id, account, amount, month_year, date, notes, category)
        return jsonify({"success": True, "message": "Income added successfully", "data": new_income}), 201
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@budget_bp.route("/api/incomes/<int:income_id>", methods=["DELETE"])
def delete_income_route(income_id):
    auth_err = api_login_required()
    if auth_err:
        return auth_err
    try:
        user_id = session["user_id"]
        from backend.income import delete_income
        success = delete_income(user_id, income_id)
        if success:
            return jsonify({"success": True, "message": "Income deleted"})
        return jsonify({"success": False, "error": "Income not found"}), 404
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 403
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500