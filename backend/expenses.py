from backend.helpers import read_csv, append_csv, write_csv, get_next_id
from config import Config
import datetime

def get_expenses(user_id, keyword="", category=""):
    expenses = read_csv(Config.EXPENSES_CSV)
    user_id_str = str(user_id)
    
    filtered = []
    for exp in expenses:
        if exp["user_id"] != user_id_str:
            continue
            
        match = True
        if keyword:
            keyword_clean = keyword.strip().lower()
            if keyword_clean not in exp.get("title", "").lower() and keyword_clean not in exp.get("notes", "").lower():
                match = False
        if category and category != "All":
            if exp.get("category") != category:
                match = False
                
        if match:
            filtered.append(exp)
            
    filtered.sort(key=lambda x: x["date"], reverse=True)
    return filtered

def add_expense(user_id, title, amount, category, account, subcategory, payment_mode, date, notes):
    if not title or not title.strip():
        raise ValueError("Title is required and cannot be empty")
    if len(title.strip()) > 60:
        raise ValueError("Title must be 60 characters or less")
        
    try:
        amt = float(amount)
    except (TypeError, ValueError):
        raise ValueError("Amount must be a valid number")
    if amt <= 0:
        raise ValueError("Amount must be greater than zero")
        
    if category not in Config.CATEGORIES:
        raise ValueError(f"Category must be one of: {', '.join(Config.CATEGORIES)}")
        
    if payment_mode not in Config.PAYMENT_MODES:
        raise ValueError(f"Payment mode must be one of: {', '.join(Config.PAYMENT_MODES)}")
        
    try:
        datetime.datetime.strptime(date, "%Y-%m-%d")
    except (TypeError, ValueError):
        raise ValueError("Date must be in YYYY-MM-DD format")
        
    next_id = get_next_id(Config.EXPENSES_CSV)
    created_at = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    expense_row = {
        "id": str(next_id),
        "user_id": str(user_id),
        "title": title.strip(),
        "amount": f"{amt:.2f}",
        "category": category,
        "account": account.strip() if account else "",
        "subcategory": subcategory.strip() if subcategory else "",
        "payment_mode": payment_mode,
        "date": date,
        "notes": notes.strip() if notes else "",
        "created_at": created_at
    }
    
    append_csv(Config.EXPENSES_CSV, expense_row, Config.EXPENSES_HEADERS)
    return expense_row

def delete_expense(user_id, expense_id):
    expenses = read_csv(Config.EXPENSES_CSV)
    user_id_str = str(user_id)
    expense_id_str = str(expense_id)
    
    found = False
    updated_expenses = []
    for exp in expenses:
        if exp["id"] == expense_id_str:
            if exp["user_id"] == user_id_str:
                found = True
                continue
            else:
                raise ValueError("Unauthorized to delete this expense")
        updated_expenses.append(exp)
        
    if found:
        write_csv(Config.EXPENSES_CSV, updated_expenses, Config.EXPENSES_HEADERS)
        return True
    return False

def get_expenses_by_category(user_id, month=None):
    expenses = read_csv(Config.EXPENSES_CSV)
    user_id_str = str(user_id)
    
    grouped = {cat: [] for cat in Config.CATEGORIES}
    
    for exp in expenses:
        if exp["user_id"] != user_id_str:
            continue
        if month:
            if not exp["date"].startswith(month):
                continue
                
        cat = exp["category"]
        if cat in grouped:
            grouped[cat].append(exp)
        else:
            grouped[cat] = [exp]
            
    return grouped

def get_recent_expenses(user_id, limit=8):
    expenses = read_csv(Config.EXPENSES_CSV)
    user_id_str = str(user_id)
    
    user_expenses = [exp for exp in expenses if exp["user_id"] == user_id_str]
    user_expenses.sort(key=lambda x: x["created_at"], reverse=True)
    return user_expenses[:limit]