# Cloud Security compliance Portfolio Project

An AI-powered, multi-cloud automated Security Posture Management (CSPM), regulatory validation, and risk remediation scanner supporting AWS, GCP, and Azure. This application features high-fidelity misconfiguration detection, real-time posture reporting, compliance dashboards, and localized interactive AI co-pilot explanations using **Gemini 3.5 Flash**.

---

## 🏗️ Architecture Design & Components

The application is structured in two parts to accommodate sandbox runtimes with external hosting exports:
- **Frontend SPA (Vite + React.js + TailwindCSS)**: Deep dark cybertheme dashboard, reactive SVG gauge charts, target connection settings configuration forms, interactive terminal auditing output console, and AI Co-Pilot runbook modals.
- **Backend Service APIs (FastAPI + SQLalchemy + PostgreSQL + Celery + Redis)**: Modular structures located under `/backend` for enterprise deployment scenarios. Integrates symmetrical database persistence, background non-blocking tasks queues, and JWT authorization routines.

---

## 📁 Repository Directory Structure

```text
/
├── backend/                       # Python FastAPI Backend Services
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                # FastAPI Application Entry
│   │   ├── config.py              # Environment configuration loader
│   │   ├── database.py            # PostgreSQL database connection session
│   │   ├── models.py              # User, CloudConnection, and Scan SQLAlchemy Schemas
│   │   ├── security.py            # JWT token validation & password hashing
│   │   ├── tasks.py               # Celery posture audit background jobs
│   │   └── api/                   # Route handlers
│   │       ├── auth.py            # Registration & login APIs
│   │       ├── connections.py     # Cloud credentials management
│   │       └── scanner.py         # Scanner run, history, and AI remediate APIs
│   ├── requirements.txt           # Python dependency declarations
│   └── celery_worker.py           # Background Celery task runner boot
│
├── frontend/                      # Web SPA Interface (React, Tailwind, motion)
│   ├── src/
│   │   ├── App.tsx                # Main Dashboard View Controller
│   │   ├── main.tsx
│   │   ├── types.ts               # Shared TypeScript schemas
│   │   ├── utils.ts               # Local PDF/CSV compliance generators
│   │   └── components/
│   │       ├── CloudSettingsForm.tsx # Secure credential forms
│   │       └── AIExplainerModal.tsx  # Gemini dynamic CLI runbook co-pilot
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
│
├── docker/                        # Containerization Pipelines & Deployments
│   ├── Dockerfile.backend         # Multi-stage optimized Python builder
│   ├── Dockerfile.frontend        # Production static file web server compiler
│   ├── docker-compose.yml         # Local stack wiring (FastAPI, Redis, Postgres, React)
│   └── k8s-deployment.yml         # ReplicaSet Kubernetes deployment descriptors
│
├── tests/                         # Pytest Validation Suites
│   ├── __init__.py
│   ├── test_auth.py               # Authentication and bearer validation unit tests
│   ├── test_compliance_scanner.py # Asterisks permissions & VPC scoring calculations
│   └── conftest.py                # Pytest isolated test DB fixtures
│
├── metadata.json                  # Application capabilities metadata
└── server.ts                      # Full-stack integration Node.js proxy server
```

---

## ⚡ Quick Start & Custom Installation Guide

### 1. Requirements
Ensure the following are installed locally:
- **Node.js**: v18+
- **Docker & Docker Compose** (Optional for localized orchestration stacks)
- **Python**: v3.10+ (Optional for isolated local backend execution)

### 2. Run the Full-Stack App Locally (Node.js Proxy Sandbox)
Run the application in the integrated sandbox environment using the modern Full-Stack Node.js proxy to evaluate the UI and interact with Gemini:

```bash
# Install NPM client components
npm install

# Run the local server & Vite client in tandem
# Binds automatically to http://localhost:3000
npm run dev
```

### 3. Run the Multi-Service Stack (Docker Compose Production Setup)
Run the complete production-ready Python + React + Database pipeline using docker-compose:

```bash
# Boot Postgres, Redis, Celery, FastAPI, and Vite inside a private stack
docker-compose -f docker/docker-compose.yml up --build -d
```
APIs will be exposed directly on `http://localhost:8000` with the visual React dashboard accessible on `http://localhost:3000`.

---

## 🧪 Execute Testing Suite (Pytest Units)

To run the back-end unit tests using Pytest:

```bash
# Navigate to backend scope
cd backend

# Create dynamic sandbox virtual environment 
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt pytest httpx

# Run test runner validation
pytest ../tests/ -v
```

---

## 🛡️ Security & Authentication Protocols
- **Symmetric Encryption**: Cloud certificates and service account parameters are encrypted in flight and at rest, maintaining least privilege configurations.
- **Cognizant STS Assumptions**: Cross-account AWS inspections leverage JWT-scoped STS Assume-Role actions with read-only guidelines, reducing permanent secret leakage risks.
- **JWT tokenization**: Direct bearer validators guard security scan executions, preventing unauthenticated parameter manipulation.
