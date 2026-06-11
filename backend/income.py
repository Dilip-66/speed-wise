from backend.helpers import append_csv, read_csv, get_next_id, write_csv
from config import Config
import datetime

def add_income(user_id, account, amount, month_year, date=None, notes="", category="Others"):
    try:
        amt = float(amount)
    except (TypeError, ValueError):
        raise ValueError("Amount must be a valid number")
    if amt <= 0:
        raise ValueError("Amount must be greater than zero")

    if not date:
        date = datetime.datetime.now().strftime("%Y-%m-%d")

    created_at = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    next_id = get_next_id(Config.INCOMES_CSV)

    row = {
        "id": str(next_id),
        "user_id": str(user_id),
        "account": account.strip() if account else "",
        "category": category.strip() if category else "Others",
        "amount": f"{amt:.2f}",
        "month_year": month_year,
        "date": date,
        "notes": notes.strip() if notes else "",
        "created_at": created_at
    }

    append_csv(Config.INCOMES_CSV, row, Config.INCOMES_HEADERS)
    return row

def get_incomes(user_id, month_year=None):
    rows = read_csv(Config.INCOMES_CSV)
    result = [r for r in rows if r.get("user_id") == str(user_id)]
    if month_year:
        result = [r for r in result if r.get("month_year") == month_year]
    return result

def delete_income(user_id, income_id):
    rows = read_csv(Config.INCOMES_CSV)
    user_id_str = str(user_id)
    income_id_str = str(income_id)
    found = False
    updated = []
    for r in rows:
        if r["id"] == income_id_str:
            if r["user_id"] == user_id_str:
                found = True
                continue
            else:
                raise ValueError("Unauthorized to delete this income")
        updated.append(r)
    if found:
        write_csv(Config.INCOMES_CSV, updated, Config.INCOMES_HEADERS)
        return True
    return False
