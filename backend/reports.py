from backend.expenses import get_expenses
from backend.statistics import get_category_totals, get_daily_spending
from config import Config
import datetime

def get_monthly_report(user_id, month):
    expenses = get_expenses(user_id)
    month_expenses = [exp for exp in expenses if exp["date"].startswith(month)]
    
    report_rows = []
    total_spent = 0.0
    total_transactions = 0
    
    for cat in Config.CATEGORIES:
        cat_expenses = [exp for exp in month_expenses if exp["category"] == cat]
        
        cat_spent = sum(float(exp["amount"]) for exp in cat_expenses)
        cat_count = len(cat_expenses)
        cat_avg = cat_spent / cat_count if cat_count > 0 else 0.0
        
        total_spent += cat_spent
        total_transactions += cat_count
        
        report_rows.append({
            "category": cat,
            "total_spent": round(cat_spent, 2),
            "transaction_count": cat_count,
            "average_per_transaction": round(cat_avg, 2)
        })
        
    overall_average = total_spent / total_transactions if total_transactions > 0 else 0.0
    
    totals_row = {
        "category": "TOTAL",
        "total_spent": round(total_spent, 2),
        "transaction_count": total_transactions,
        "average_per_transaction": round(overall_average, 2)
    }
    
    return {
        "categories": report_rows,
        "summary": totals_row
    }

def get_month_comparison(user_id):
    expenses = get_expenses(user_id)
    
    months = []
    today = datetime.date.today()
    
    for i in range(5, -1, -1):
        m_offset = today.month - i
        y_offset = today.year
        while m_offset <= 0:
            m_offset += 12
            y_offset -= 1
        months.append(f"{y_offset}-{m_offset:02d}")
        
    comparison = []
    for m in months:
        m_total = sum(float(exp["amount"]) for exp in expenses if exp["date"].startswith(m))
        comparison.append({
            "month": m,
            "total": round(m_total, 2)
        })
        
    return comparison