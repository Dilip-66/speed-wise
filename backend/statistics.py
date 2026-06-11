from backend.expenses import get_expenses
from backend.helpers import get_current_month
from config import Config
import collections

def get_statistics(user_id):
    expenses = get_expenses(user_id)
    total_records = len(expenses)
    
    if total_records == 0:
        return {
            "total_expenses": 0.0,
            "total_records": 0,
            "highest_expense": None,
            "lowest_expense": None,
            "average_expense": 0.0,
            "most_used_category": "N/A",
            "this_month_total": 0.0,
            "this_month_count": 0
        }
        
    total_expenses = sum(float(exp["amount"]) for exp in expenses)
    average_expense = total_expenses / total_records
    
    highest_expense = max(expenses, key=lambda x: float(x["amount"]))
    lowest_expense = min(expenses, key=lambda x: float(x["amount"]))
    
    categories = [exp["category"] for exp in expenses]
    counter = collections.Counter(categories)
    most_used_category = counter.most_common(1)[0][0] if counter else "N/A"
    
    curr_month = get_current_month()
    this_month_expenses = [exp for exp in expenses if exp["date"].startswith(curr_month)]
    this_month_total = sum(float(exp["amount"]) for exp in this_month_expenses)
    this_month_count = len(this_month_expenses)
    
    return {
        "total_expenses": round(total_expenses, 2),
        "total_records": total_records,
        "highest_expense": highest_expense,
        "lowest_expense": lowest_expense,
        "average_expense": round(average_expense, 2),
        "most_used_category": most_used_category,
        "this_month_total": round(this_month_total, 2),
        "this_month_count": this_month_count
    }

def get_category_totals(user_id, month=None):
    expenses = get_expenses(user_id)
    
    category_totals = {cat: 0.0 for cat in Config.CATEGORIES}
    
    for exp in expenses:
        if month and not exp["date"].startswith(month):
            continue
        cat = exp["category"]
        if cat in category_totals:
            category_totals[cat] += float(exp["amount"])
            
    return {k: round(v, 2) for k, v in category_totals.items()}

def get_daily_spending(user_id, month):
    expenses = get_expenses(user_id)
    
    daily = {}
    for exp in expenses:
        if not exp["date"].startswith(month):
            continue
        date = exp["date"]
        daily[date] = daily.get(date, 0.0) + float(exp["amount"])
        
    sorted_daily = [{"date": k, "amount": round(v, 2)} for k, v in sorted(daily.items())]
    return sorted_daily

def get_expenses_in_range(user_id, start_date, end_date):
    """Return list of expenses for user between start_date and end_date inclusive.
    Dates should be 'YYYY-MM-DD'."""
    expenses = get_expenses(user_id)
    try:
        sd = __import__('datetime').datetime.strptime(start_date, "%Y-%m-%d").date()
        ed = __import__('datetime').datetime.strptime(end_date, "%Y-%m-%d").date()
    except Exception:
        return []

    result = []
    for exp in expenses:
        try:
            d = __import__('datetime').datetime.strptime(exp.get('date', ''), "%Y-%m-%d").date()
        except Exception:
            continue
        if sd <= d <= ed:
            result.append(exp)
    result.sort(key=lambda x: x['date'])
    return result

def aggregate_expenses(user_id, start_date, end_date, period='daily'):
    """Aggregate expenses between two dates by 'daily', 'monthly', or 'yearly'."""
    rows = get_expenses_in_range(user_id, start_date, end_date)
    agg = {}
    for r in rows:
        d = r.get('date')
        if not d:
            continue
        if period == 'daily':
            key = d
        elif period == 'monthly':
            key = d[:7]
        elif period == 'yearly':
            key = d[:4]
        else:
            key = d

        agg[key] = agg.get(key, 0.0) + float(r.get('amount', 0))

    result = [{"period": k, "amount": round(v, 2)} for k, v in sorted(agg.items())]
    return result

def get_budget_usage(user_id, budgets, month=None):
    if month is None:
        month = get_current_month()
        
    cat_totals = get_category_totals(user_id, month)
    
    usage_list = []
    for b in budgets:
        cat = b["category"]
        limit = float(b["limit_amount"])
        spent = cat_totals.get(cat, 0.0)
        
        percentage = (spent / limit) * 100 if limit > 0 else 0
        
        status = "safe"
        if percentage > 90:
            status = "danger"
        elif percentage >= 75:
            status = "warning"
            
        usage_list.append({
            "id": b["id"],
            "category": cat,
            "limit": limit,
            "spent": spent,
            "percentage": round(percentage, 1),
            "status": status
        })
        
    return usage_list