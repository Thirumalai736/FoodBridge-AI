# FoodBridge AI 🍲

**FoodBridge AI** is an end-to-end surplus food redistribution platform engineered to reduce commercial and institutional food waste through automated verification, intelligent donor-to-NGO matching, and optimized volunteer courier dispatch.

---

## 🏛 Architecture Overview

| Component | Technology | Default Port | Storage |
|---|---|---|---|
| **Frontend** | React 19 + Vite + TailwindCSS + Redux Toolkit | `3000` | Browser localStorage / Session |
| **Auth Service** | Spring Boot 3.2.3 (Java 17) + Spring Security | `8081` | MySQL (`foodbridge_auth_db`) |
| **Core Service** | Spring Boot 3.2.3 (Java 17) + Spring Data MongoDB | `8082` | MongoDB (`foodbridge_core_db`) |

---

## ⚙️ Prerequisites

1. **Java JDK 17** (Ensure `JAVA_HOME` points to Java 17).
2. **Node.js** (v20+ or v24 LTS) and **npm**.
3. **MySQL 8.0+** running on `localhost:3306`.
4. **MongoDB 6.0+ / 7.0+** running on `localhost:27017`.
5. *(Optional)* **Docker & Docker Compose** for containerized execution.

---

## 🚀 Environment Setup & Startup Order

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in the root directory and update credentials:
```bash
cp .env.example .env
```

Ensure `JWT_SECRET` is at least 32 characters long. Both services will fail application startup if `JWT_SECRET` is missing or shorter than 32 bytes.

### 2. Start Auth Service (Port 8081)
```bash
cd FoodBridge-Auth-Service-Corrected
./mvnw spring-boot:run
```

### 3. Start Core Service (Port 8082)
```bash
cd foodbridge-core-service/foodbridge-core-service
./mvnw spring-boot:run
```

### 4. Start Frontend (Port 3000)
```bash
cd "foodbridge-ai fe/Food"
npm install
npm run dev
```

---

## 🐳 Docker Compose Startup (Alternative)

To launch all 5 containers (MySQL, MongoDB, Auth Service, Core Service, and Frontend) with full healthcheck orchestration:
```bash
docker compose up --build -d
```

---

## 👤 Default & Seed Test Accounts

Admin account is created automatically when `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` are defined in the environment:
- **Admin**: `admin@foodbridge.org` / `AdminSecure2026!`
- **Donor**: Register via `/register` with Role: DONOR.
- **NGO**: Register via `/register` with authorized registration number (e.g. `NGO-10001`). Requires Admin approval before login.
- **Volunteer**: Register via `/register` with Role: VOLUNTEER.

---

## 🔄 Delivery & Workflow State Machine

```
CREATED 
   │
   ▼
NGO_ACCEPTED 
   │
   ▼
VOLUNTEER_ASSIGNED 
   │
   ▼
VOLUNTEER_ACCEPTED 
   │
   ▼
EN_ROUTE_TO_DONOR 
   │
   ▼
AT_DONOR (Inspection Submitted)
   │
   ▼
PICKED_UP 
   │
   ▼
IN_TRANSIT 
   │
   ▼
AT_NGO 
   │
   ▼
DELIVERED 
   │
   ▼
COMPLETED
```

---

## 🧪 Testing

- **Backend Auth Service**: `cd FoodBridge-Auth-Service-Corrected && ./mvnw clean test`
- **Backend Core Service**: `cd foodbridge-core-service/foodbridge-core-service && ./mvnw clean test`
- **Frontend**: `cd "foodbridge-ai fe/Food" && npm test`
