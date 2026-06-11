import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import csv
from backend.helpers import read_csv, write_csv, append_csv, get_next_id
from config import Config

def get_budgets(user_id, month_year=None):
    rows = read_csv(Config.BUDGETS_CSV)
    result = [r for r in rows if r["user_id"] == str(user_id)]
    if month_year:
        result = [r for r in result if r["month_year"] == month_year]
    return result

def set_budget(user_id, category, limit_amount, month_year):
    rows = read_csv(Config.BUDGETS_CSV)
    updated = False
    for row in rows:
        if (row["user_id"] == str(user_id) and 
            row["category"] == category and 
            row["month_year"] == month_year):
            row["limit_amount"] = str(limit_amount)
            updated = True
            break
    if updated:
        write_csv(Config.BUDGETS_CSV, rows, Config.BUDGETS_HEADERS)
        return row
    else:
        new_row = {
            "id": get_next_id(Config.BUDGETS_CSV),
            "user_id": str(user_id),
            "category": category,
            "limit_amount": str(limit_amount),
            "month_year": month_year
        }
        append_csv(Config.BUDGETS_CSV, new_row, Config.BUDGETS_HEADERS)
        return new_row

def get_budget_alerts(user_id, category_totals, month_year):
    budgets = get_budgets(user_id, month_year)
    alerts = []
    for budget in budgets:
        category = budget["category"]
        limit = float(budget["limit_amount"])
        spent = float(category_totals.get(category, 0))
        if limit > 0:
            percentage = (spent / limit) * 100
            if percentage >= 100:
                alerts.append({
                    "type": "danger",
                    "category": category,
                    "percentage": round(percentage, 1),
                    "message": f"You have exceeded your {category} budget!"
                })
            elif percentage >= 90:
                alerts.append({
                    "type": "warning",
                    "category": category,
                    "percentage": round(percentage, 1),
                    "message": f"You are close to your {category} budget limit!"
                })
    return alerts