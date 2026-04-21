# Software Requirements Specification (SRS)
## AI-Powered Credit Card Fraud Detection and Monitoring Portal

**Version:** 1.0 | **Date:** 2024

---

## 1. Introduction

### 1.1 Purpose
This document specifies the requirements for an AI-powered credit card fraud detection and monitoring portal that automatically detects fraudulent transactions, alerts users in real time, and provides a secure web-based management interface.

### 1.2 Scope
The system includes:
- A React.js frontend portal with dark-mode fintech UI
- A Python Flask REST API backend
- A machine learning fraud detection engine (Random Forest)
- A MySQL relational database
- Real-time WebSocket alerts
- Docker-based deployment

---

## 2. Functional Requirements

### FR-01: User Authentication
- Users shall register with username, email, password, and full name
- Passwords shall be hashed using bcrypt
- Authentication shall use JWT tokens (24-hour expiry)
- Role-based access: `user` and `admin`

### FR-02: Bank Account Integration
- On registration, a simulated bank account is auto-created
- A background scheduler fetches simulated transactions every 30 seconds
- Each transaction includes: ID, merchant, amount, timestamp, location, category, device

### FR-03: Fraud Detection
- Every transaction is scored 0–100 by the ML model
- Transactions scoring ≥ 60 are flagged as fraud
- Features: amount, hour, category, location anomaly, velocity, amount ratio

### FR-04: Real-Time Alerts
- Fraud alerts are pushed via WebSocket to the user's browser
- Alert severity: low / medium / high / critical
- Users can mark alerts as read

### FR-05: Transaction Management
- Users view paginated transaction history
- Users can confirm transactions as safe or report as fraud

### FR-06: Complaint Management
- Users submit fraud complaints with subject, description, transaction ID, evidence URL
- Admins update complaint status and add investigation notes

### FR-07: Admin Dashboard
- Admins view: total users, transactions, fraud stats, daily trends
- Admins see most suspicious merchants
- Admins manage all complaints

---

## 3. Non-Functional Requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-01 | Fraud prediction latency | < 100ms |
| NFR-02 | API response time | < 500ms |
| NFR-03 | System availability | 99.5% uptime |
| NFR-04 | Password security | bcrypt with salt rounds ≥ 12 |
| NFR-05 | Data encryption | HTTPS in production |
| NFR-06 | Scalability | Docker horizontal scaling |

---

## 4. System Architecture

```
┌─────────────────┐     HTTPS/WS      ┌──────────────────┐
│   React.js      │ ◄──────────────► │   Flask API      │
│   Frontend      │                   │   + SocketIO     │
│   (Port 80)     │                   │   (Port 5000)    │
└─────────────────┘                   └────────┬─────────┘
                                               │
                              ┌────────────────┼────────────────┐
                              │                │                │
                    ┌─────────▼──────┐  ┌──────▼──────┐  ┌────▼────────┐
                    │   MySQL DB     │  │  ML Engine  │  │  Scheduler  │
                    │   (Port 3306)  │  │  (RF Model) │  │  (30s poll) │
                    └────────────────┘  └─────────────┘  └─────────────┘
```

---

## 5. Use Cases

### UC-01: User Login
- Actor: Registered User
- Flow: Enter email/password → JWT issued → Redirect to dashboard

### UC-02: Automatic Transaction Fetch
- Actor: System Scheduler
- Flow: Every 30s → Fetch simulated transactions → Run ML prediction → Store → Alert if fraud

### UC-03: Fraud Alert
- Actor: System
- Flow: Fraud detected → Create FraudAlert → Emit WebSocket event → User sees notification

### UC-04: Submit Complaint
- Actor: User
- Flow: Fill complaint form → Submit → Admin reviews → Status updated → User notified

### UC-05: Admin Investigation
- Actor: Admin
- Flow: View complaints → Update status → Add notes → Resolve case

---

## 6. ER Diagram (Textual)

```
Users ──< BankAccounts ──< Transactions ──< FraudAlerts
  │
  └──< Complaints
  
AdminLogs >── Users (admin_id)
```

---

## 7. API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get current user |
| GET | /api/transactions/ | List transactions |
| PUT | /api/transactions/:id/confirm-safe | Mark safe |
| PUT | /api/transactions/:id/report-fraud | Report fraud |
| GET | /api/transactions/stats | User stats |
| GET | /api/fraud/alerts | Get fraud alerts |
| PUT | /api/fraud/alerts/:id/read | Mark alert read |
| GET | /api/fraud/heatmap | Location heatmap data |
| POST | /api/complaints/ | Submit complaint |
| GET | /api/complaints/ | My complaints |
| GET | /api/admin/stats | Admin statistics |
| GET | /api/admin/users | All users |
| GET | /api/admin/transactions | All transactions |
| GET | /api/admin/complaints | All complaints |
| PUT | /api/admin/complaints/:id | Update complaint |
| GET | /api/admin/merchants/suspicious | Top fraud merchants |

---

## 8. Testing Plan

| Test Type | Tool | Coverage |
|-----------|------|----------|
| Unit Tests | pytest | ML model, services |
| API Tests | Postman / pytest | All endpoints |
| Integration | pytest + SQLite | DB + API |
| UI Tests | Manual / Cypress | All pages |
| Load Tests | Locust | 100 concurrent users |

---

## 9. Deployment Guide

### Local Development
```bash
# Backend
cd backend
pip install -r requirements.txt
cp .env.example .env  # Edit DB credentials
python app.py

# Frontend
cd frontend
npm install
npm start
```

### Docker Deployment
```bash
docker-compose up --build
# Access: http://localhost
# API: http://localhost:5000
```

### AWS Deployment
1. Push images to ECR
2. Deploy with ECS Fargate or EC2
3. Use RDS MySQL for database
4. Use ALB for load balancing
5. Configure SSL with ACM

### Render Deployment
1. Create Web Service for backend (Python)
2. Create Static Site for frontend (Node)
3. Create MySQL database
4. Set environment variables

---

## 10. Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@fraudportal.com | Admin@1234 |
| User | Register via /register | Your choice |
