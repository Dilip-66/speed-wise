from backend.helpers import (
    read_csv, append_csv, write_csv, hash_password, check_password, calculate_age, get_next_id
)
from config import Config
import datetime

def register_user(name, email, password, confirm_password, dob):
    if not name or not name.strip():
        raise ValueError("Name cannot be empty")
        
    if not email or "@" not in email or "." not in email:
        raise ValueError("Please enter a valid email address")
        
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters long")
        
    if password != confirm_password:
        raise ValueError("Passwords do not match")
        
    age = calculate_age(dob)
    if age < 18:
        raise ValueError("You must be 18 or older to register")
    if age > 100:
        raise ValueError("Please enter a valid date of birth")
        
    users = read_csv(Config.USERS_CSV)
    email_clean = email.strip().lower()
    for u in users:
        if u["email"].strip().lower() == email_clean:
            raise ValueError("Email already registered")
            
    next_id = get_next_id(Config.USERS_CSV)
    password_hash = hash_password(password)
    created_at = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    user_row = {
        "id": str(next_id),
        "name": name.strip(),
        "email": email_clean,
        "password_hash": password_hash,
        "dob": dob,
        "created_at": created_at
    }
    
    append_csv(Config.USERS_CSV, user_row, Config.USERS_HEADERS)
    
    user_safe = user_row.copy()
    del user_safe["password_hash"]
    return user_safe

def login_user(email, password):
    if not email or not password:
        raise ValueError("Email and password are required")
        
    users = read_csv(Config.USERS_CSV)
    email_clean = email.strip().lower()
    
    target_user = None
    for u in users:
        if u["email"].strip().lower() == email_clean:
            target_user = u
            break
            
    if not target_user:
        raise ValueError("Email not found")
        
    if not check_password(password, target_user["password_hash"]):
        raise ValueError("Incorrect password")
        
    user_safe = target_user.copy()
    del user_safe["password_hash"]
    return user_safe

def get_user_by_id(user_id):
    users = read_csv(Config.USERS_CSV)
    for u in users:
        if u["id"] == str(user_id):
            user_safe = u.copy()
            del user_safe["password_hash"]
            return user_safe
    return None

def update_profile(user_id, name, email):
    if not name or not name.strip():
        raise ValueError("Name cannot be empty")
    if not email or "@" not in email or "." not in email:
        raise ValueError("Please enter a valid email address")
        
    users = read_csv(Config.USERS_CSV)
    user_found = False
    email_clean = email.strip().lower()
    
    for u in users:
        if u["id"] != str(user_id) and u["email"].strip().lower() == email_clean:
            raise ValueError("Email address is already in use by another account")
            
    for u in users:
        if u["id"] == str(user_id):
            u["name"] = name.strip()
            u["email"] = email_clean
            user_found = True
            break
            
    if not user_found:
        raise ValueError("User not found")
        
    write_csv(Config.USERS_CSV, users, Config.USERS_HEADERS)
    return True