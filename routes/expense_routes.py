import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify, session, redirect, render_template
from backend.expenses import get_expenses, add_expense, delete_expense, get_expenses_by_category
from backend.statistics import get_statistics, aggregate_expenses
from backend.helpers import get_current_month
from config import Config

expense_bp = Blueprint("expenses", __name__)

def api_login_required():
    if "user_id" not in session:
        return jsonify({"success": False, "error": "Authentication required. Please log in."}), 401
    return None

@expense_bp.route("/expenses")
def expenses_page():
    if "user_id" not in session:
        return redirect("/login")
    return render_template("expenses.html", config=Config)

@expense_bp.route("/dashboard")
def dashboard_page():
    if "user_id" not in session:
        return redirect("/login")
    return render_template("dashboard.html")

@expense_bp.route("/api/expenses", methods=["GET"])
def get_all():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    keyword = request.args.get("keyword", "")
    category = request.args.get("category", "")
    user_id = session["user_id"]
    
    data = get_expenses(user_id, keyword, category)
    return jsonify({"success": True, "data": data, "count": len(data)})

@expense_bp.route("/api/expenses", methods=["POST"])
def add():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    try:
        data = request.get_json() or {}
        user_id = session["user_id"]
        title = data.get("title")
        amount = data.get("amount")
        category = data.get("category")
        subcategory = data.get("subcategory", "")
        account = data.get("account", "")
        payment_mode = data.get("payment_mode")
        date = data.get("date")
        notes = data.get("notes", "")
        
        new_expense = add_expense(
            user_id, title, amount, category, account,
            subcategory, payment_mode, date, notes
        )
        return jsonify({"success": True, "message": "Expense added successfully", "data": new_expense}), 201
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@expense_bp.route("/api/expenses/<int:expense_id>", methods=["DELETE"])
def delete(expense_id):
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    try:
        user_id = session["user_id"]
        success = delete_expense(user_id, expense_id)
        if success:
            return jsonify({"success": True, "message": "Expense deleted successfully"})
        else:
            return jsonify({"success": False, "error": "Expense not found or unauthorized"}), 404
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 403
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@expense_bp.route("/api/expenses/by-category", methods=["GET"])
def by_category():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    user_id = session["user_id"]
    month = request.args.get("month", get_current_month())
    
    grouped = get_expenses_by_category(user_id, month)
    return jsonify({"success": True, "data": grouped})

@expense_bp.route("/api/statistics", methods=["GET"])
def statistics():
    auth_err = api_login_required()
    if auth_err:
        return auth_err
        
    user_id = session["user_id"]
    stats = get_statistics(user_id)
    return jsonify({"success": True, "data": stats})


@expense_bp.route("/api/expenses/aggregate", methods=["GET"])
def aggregate():
    auth_err = api_login_required()
    if auth_err:
        return auth_err

    user_id = session["user_id"]
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")
    period = request.args.get("period", "daily")

    if not start_date or not end_date:
        return jsonify({"success": False, "error": "start_date and end_date are required (YYYY-MM-DD)"}), 400

    try:
        data = aggregate_expenses(user_id, start_date, end_date, period)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500