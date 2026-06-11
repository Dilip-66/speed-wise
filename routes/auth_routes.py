from flask import Blueprint, request, jsonify, session, redirect, render_template
from backend.auth import register_user, login_user, get_user_by_id, update_profile

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/login")
def login_page():
    if "user_id" in session:
        return redirect("/dashboard")
    return render_template("login.html")

@auth_bp.route("/register")  
def register_page():
    if "user_id" in session:
        return redirect("/dashboard")
    return render_template("register.html")

@auth_bp.route("/profile")
def profile_page():
    if "user_id" not in session:
        return redirect("/login")
    user = get_user_by_id(session["user_id"])
    if not user:
        session.clear()
        return redirect("/login")
    return render_template("profile.html", user=user)

@auth_bp.route("/api/auth/login", methods=["POST"])
def login():
    try:
        data = request.get_json() or {}
        email = data.get("email")
        password = data.get("password")
        
        user = login_user(email, password)
        session["user_id"] = user["id"]
        session["user_name"] = user["name"]
        
        return jsonify({"success": True, "message": "Login successful", "user": user})
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 401
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@auth_bp.route("/api/auth/register", methods=["POST"])
def register():
    try:
        data = request.get_json() or {}
        name = data.get("name")
        email = data.get("email")
        password = data.get("password")
        confirm_password = data.get("confirm_password")
        dob = data.get("dob")
        
        user = register_user(name, email, password, confirm_password, dob)
        return jsonify({"success": True, "message": "Registration successful!", "user": user}), 201
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@auth_bp.route("/api/auth/profile", methods=["POST"])
def edit_profile():
    if "user_id" not in session:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    try:
        data = request.get_json() or {}
        name = data.get("name")
        email = data.get("email")
        
        user_id = session["user_id"]
        update_profile(user_id, name, email)
        session["user_name"] = name.strip()
        
        return jsonify({"success": True, "message": "Profile updated successfully"})
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@auth_bp.route("/api/auth/logout")
def logout():
    session.clear()
    return redirect("/login")