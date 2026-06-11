import os, secrets

class Config:
    SECRET_KEY = secrets.token_hex(16)
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    DATA_DIR = os.path.join(BASE_DIR, "data")
    USERS_CSV = os.path.join(DATA_DIR, "users.csv")
    EXPENSES_CSV = os.path.join(DATA_DIR, "expenses.csv")
    BUDGETS_CSV = os.path.join(DATA_DIR, "budgets.csv")
    
    CATEGORIES = [
        "Hotels & Stay", "Cafes & Coffee", "Restaurants & Dining",
        "Groceries", "Transport & Cab", "Shopping", "Medical & Health",
        "Education & Courses", "Entertainment", "House & Rent",
        "Utilities & Bills", "Subscriptions", "Fitness & Gym", "Others"
    ]
    
    CATEGORY_EMOJI = {
        "Hotels & Stay": "🏨",
        "Cafes & Coffee": "☕",
        "Restaurants & Dining": "🍽",
        "Groceries": "🛒",
        "Transport & Cab": "🚗",
        "Shopping": "🛍",
        "Medical & Health": "💊",
        "Education & Courses": "📚",
        "Entertainment": "🎬",
        "House & Rent": "🏠",
        "Utilities & Bills": "💡",
        "Subscriptions": "📱",
        "Fitness & Gym": "🏋",
        "Others": "💸"
    }
    
    PAYMENT_MODES = ["Cash", "UPI", "Card", "Net Banking"]
    
    INCOME_CATEGORIES = [
        "Salary", "Freelance", "Business", "Investment Returns",
        "Rental Income", "Gifts", "Refunds", "Savings Withdrawal",
        "Side Hustle", "Commission", "Interest", "Others"
    ]
    
    INCOME_CATEGORY_EMOJI = {
        "Salary": "💼",
        "Freelance": "💻",
        "Business": "🏢",
        "Investment Returns": "📈",
        "Rental Income": "🏠",
        "Gifts": "🎁",
        "Refunds": "🔄",
        "Savings Withdrawal": "🏦",
        "Side Hustle": "⚡",
        "Commission": "🤝",
        "Interest": "💵",
        "Others": "💰"
    }
    
    USERS_HEADERS = ["id", "name", "email", "password_hash", "dob", "created_at"]
    EXPENSES_HEADERS = ["id", "user_id", "title", "amount", "category", 
                        "account", "subcategory", "payment_mode", "date", "notes", "created_at"]
    BUDGETS_HEADERS = ["id", "user_id", "category", "limit_amount", "month_year"]
    INCOMES_CSV = os.path.join(DATA_DIR, "incomes.csv")
    INCOMES_HEADERS = ["id", "user_id", "account", "category", "amount", "month_year", "date", "notes", "created_at"]