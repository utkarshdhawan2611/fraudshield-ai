# FraudShield — AI-Powered Credit Card Fraud Detection Portal

A production-ready academic project featuring real-time ML-based fraud detection, a modern fintech dashboard, and full complaint management.

---

## Quick Start

### Option 1: Docker (Recommended)
```bash
docker-compose up --build
```
Open http://localhost — done.

### Option 2: Manual

**Backend**
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env        # set your DB credentials
python app.py
```

**Train ML Model (optional — auto-trains on first run)**
```bash
python ml_model/train.py
```

**Frontend**
```bash
cd frontend
npm install
npm start
```

---

## Default Login
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@fraudportal.com | Admin@1234 |
| User | Register at /register | — |

---

## Tech Stack
- Frontend: React 18, Tailwind CSS, Recharts, Socket.IO
- Backend: Python Flask, Flask-JWT-Extended, Flask-SocketIO
- ML: Scikit-learn Random Forest, XGBoost-ready
- Database: MySQL 8
- Deployment: Docker Compose

## Key Features
- Automatic transaction simulation (every 30s)
- ML fraud scoring 0–100 per transaction
- Real-time WebSocket fraud alerts
- Behavioral + location anomaly detection
- Fraud case management with admin workflow
- Admin analytics dashboard with charts
- Dark-mode fintech UI

## Project Structure
```
├── backend/          Flask API + ML engine
├── frontend/         React portal
├── ml_model/         Training scripts + saved models
├── database/         MySQL schema
├── docs/             SRS documentation
├── docker-compose.yml
└── README.md
```
