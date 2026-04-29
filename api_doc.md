# 🚀 User Guide API Documentation

A professional API system to manage interactive onboarding guides, built with a lightweight PHP-PDO backend.

## 🚠 Base Information
- **Port:** `8085` (Backend Engine)
- **Base URI:** `https://dev.mnserviceproviders.com/api/tutorial_user_guide`
- **Data Format:** `JSON`

---

## 🏗️ Endpoints

### 1. 📂 Fetch All Objectives
Returns a list of all available objectives/guides without their activities. This is used to populate the main sidebar.

- **URL:** `/get_guides.php`
- **Method:** `GET`
- **Success Response:** `200 OK`
- **Payload Example:**
```json
[
  {
    "id": 1,
    "code": "CN1_001",
    "project_code": "BT_F001",
    "objective": "Create New Ticket",
    "remarks": "Form-filling workflow for ticket creation",
    "created_at": "2026-03-03 00:00:00"
  },
  {
    "id": 2,
    "code": "ACC_001",
    "project_code": "BT_F002",
    "objective": "Account Setup",
    "remarks": "New user profile configuration guide",
    "created_at": "2026-03-03 01:00:00"
  }
]
```

### 2. 🧩 Fetch Specific Guide (with Activities)
Returns the full configuration for a single guide, including its ordered sequence of activities and UI instructions.

- **URL:** `/get_guides.php?objective_code={CODE}`
- **Method:** `GET`
- **Params:** `objective_code` (e.g., `CN1_001`)
- **Success Response:** `200 OK`
- **Payload Example:**
```json
{
  "id": 1,
  "code": "CN1_001",
  "project_code": "BT_F001",
  "objective": "Create New Ticket",
  "activities": [
    {
      "code": "ACT_01",
      "target_id": "ticket-company",
      "title": "Select Company",
      "description": "Choose the client company from the dropdown",
      "shape": "mrect",
      "padding": 12,
      "radius": 8,
      "align": "bottom",
      "show_hand": 1,
      "sort_order": 1,
      "sample_value": "ABC Corp"
    }
  ]
}
```

---

## 🛠️ Infrastructure Configuration
The system uses `db.php` as a central PDO gatekeeper. Environment variables managed in `docker-compose.yml` control the database connection:

- `DB_HOST`: `billing-app-db`
- `DB_NAME`: `user_guide`
- `DB_USER`: `root`
- `DB_PASS`: `root`
