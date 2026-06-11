import csv, os, hashlib, datetime
from config import Config

def init_all_csvs():
    if not os.path.exists(Config.DATA_DIR):
        os.makedirs(Config.DATA_DIR)
        
    files_to_init = [
        (Config.USERS_CSV, Config.USERS_HEADERS),
        (Config.EXPENSES_CSV, Config.EXPENSES_HEADERS),
        (Config.BUDGETS_CSV, Config.BUDGETS_HEADERS)
    ]
    
    for filepath, headers in files_to_init:
        if not os.path.exists(filepath):
            with open(filepath, mode='w', newline='', encoding='utf-8') as f:
                writer = csv.DictWriter(f, fieldnames=headers)
                writer.writeheader()
    # Ensure incomes CSV exists if configured
    try:
        inc_path = Config.INCOMES_CSV
        inc_headers = Config.INCOMES_HEADERS
        if not os.path.exists(inc_path):
            with open(inc_path, mode='w', newline='', encoding='utf-8') as f:
                writer = csv.DictWriter(f, fieldnames=inc_headers)
                writer.writeheader()
    except AttributeError:
        pass

def read_csv(filepath):
    if not os.path.exists(filepath):
        return []
    try:
        with open(filepath, mode='r', newline='', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            return list(reader)
    except FileNotFoundError:
        return []
    except Exception as e:
        print(f"Error reading CSV {filepath}: {e}")
        return []

def write_csv(filepath, rows, headers):
    try:
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        with open(filepath, mode='w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=headers)
            writer.writeheader()
            writer.writerows(rows)
    except Exception as e:
        print(f"Error writing CSV {filepath}: {e}")

def append_csv(filepath, row, headers):
    try:
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        with open(filepath, mode='a', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=headers)
            writer.writerow(row)
    except Exception as e:
        print(f"Error appending to CSV {filepath}: {e}")

def get_next_id(filepath):
    rows = read_csv(filepath)
    if not rows:
        return 1
    ids = []
    for r in rows:
        try:
            ids.append(int(r["id"]))
        except (ValueError, TypeError):
            pass
    return max(ids) + 1 if ids else 1

def hash_password(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

def check_password(password, hashed):
    return hash_password(password) == hashed

def calculate_age(dob_string):
    try:
        dob = datetime.datetime.strptime(dob_string, "%Y-%m-%d")
        today = datetime.date.today()
        age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        return age
    except Exception:
        return 0

def format_currency(amount):
    try:
        return "₹{:,.2f}".format(float(amount))
    except (ValueError, TypeError):
        return "₹0.00"

def get_current_month():
    return datetime.datetime.now().strftime("%Y-%m")

def get_greeting(name):
    hour = datetime.datetime.now().hour
    if 5 <= hour < 12:
        return f"Good morning, {name} 👋"
    elif 12 <= hour < 17:
        return f"Good afternoon, {name} 👋"
    elif 17 <= hour < 21:
        return f"Good evening, {name} 👋"
    else:
        return f"Hello, {name} 👋"