<div align="center">
  <img src="frontend/public/logo.svg" alt="Axioms Store logo" width="120" />

  <h1>Axioms Store</h1>

  <p><strong>A full-stack e-commerce platform for premium, handcrafted wooden wall art.</strong></p>
  <p>Islamic · Motivational · Pictorial</p>

  <p>
    <a href="https://www.axioms-pk.me/"><strong>Live Store »</strong></a>
    &nbsp;·&nbsp;
    <a href="#getting-started">Getting Started</a>
    &nbsp;·&nbsp;
    <a href="#api-overview">API Overview</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi" alt="FastAPI" />
    <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Oracle_21c-F80000?style=for-the-badge&logo=oracle&logoColor=white" alt="Oracle 21c" />
    <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
    <img src="https://img.shields.io/badge/Python_3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  </p>
</div>

---

## Overview

**Axioms Store** is a production e-commerce application built end to end: a responsive React storefront, a stealth JWT-protected admin dashboard, a FastAPI REST API, and an Oracle 21c database whose business logic lives in stored procedures.

This repository is the single home for the complete platform. It combines the previously separate backend and frontend repositories into one runnable monorepo:

```
Axioms
├── backend/    FastAPI + Oracle 21c REST API
├── frontend/   React + Vite storefront and admin dashboard
└── docs/       Screenshots and project assets
```

The code is unchanged from the original applications; only the repository layout, documentation, environment templates and dependency manifest were added so the project can be cloned and run by anyone.

---

## Screenshots

| Storefront | Category filtering |
|:---:|:---:|
| <img src="docs/screenshots/storefront-home.png" alt="Axioms storefront home page" /> | <img src="docs/screenshots/storefront-filtering.png" alt="Filtering products by category" /> |

| Product page | Checkout |
|:---:|:---:|
| <img src="docs/screenshots/product-page.png" alt="Product detail page" /> | <img src="docs/screenshots/checkout.png" alt="Checkout view" /> |

| Admin sign in | Inventory management |
|:---:|:---:|
| <img src="docs/screenshots/admin-login.png" alt="Stealth admin sign in" /> | <img src="docs/screenshots/admin-inventory.png" alt="Inventory management dashboard" /> |

| Order processing | Review moderation |
|:---:|:---:|
| <img src="docs/screenshots/admin-orders.png" alt="Order processing dashboard" /> | <img src="docs/screenshots/admin-review-moderation.png" alt="Review moderation dashboard" /> |

| Tokenized review form | Checkout flow |
|:---:|:---:|
| <img src="docs/screenshots/review-submission.png" alt="Customer review form" /> | <img src="docs/screenshots/checkout-demo.gif" alt="Checkout flow demo" /> |

---

## Features

### Customer storefront
- Responsive landing page with hero art and a curated catalog.
- Instant client-side filtering across **Islamic**, **Motivational** and **Pictorial** collections.
- Detailed product views with pricing, imagery and descriptions served from the API.
- Cart with `localStorage` persistence, quantity controls and live bill totals.
- Checkout with validated customer details (name, phone, city, address) and cart payload submission.
- Published customer reviews with pagination and star ratings.
- One-time, tokenized review links generated when an order is marked **Delivered**.

### Admin dashboard
- Hidden admin route (`/axm-locushdq`) instead of a discoverable `/admin` path.
- Stateless JWT authentication with short-lived access tokens and password change support.
- Inventory CRUD with active/inactive status toggling and image URL management.
- Server-side paginated orders, inventory and review queues.
- Order status workflow: Pending → Confirmed → Shipped → Delivered (or Cancelled).
- Printable PDF receipts and pre-formatted WhatsApp invoices.
- Review moderation: publish or hide feedback, or delete it permanently.

### Backend & database
- FastAPI routers split by domain: authentication, inventory, checkout and reviews.
- Pydantic request/response models for strict payload validation.
- Connection pooling through `python-oracledb` (thin mode — no Instant Client required).
- Business logic pushed into Oracle stored procedures for transactional integrity.
- Server-side pagination (`limit` / `offset`) to keep responses small and fast.
- Automatic OpenAPI documentation at `/docs` and `/redoc`.

---

## Architecture

```mermaid
flowchart LR
    U["Customer / Admin<br/>(Browser)"] -->|HTTPS| FE["React SPA<br/>Vite · React Router"]
    FE -->|"REST / JSON<br/>JWT Bearer"| API["FastAPI<br/>Uvicorn"]
    API -->|"oracledb<br/>connection pool"| DB[("Oracle 21c XE<br/>XEPDB1")]
    DB --- PROC["Stored procedures<br/>tables · sequences · identity"]
```

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, CSS3 |
| Backend | FastAPI, Uvicorn, Pydantic v2 |
| Database | Oracle Database 21c Express Edition (XEPDB1) |
| Driver | `python-oracledb` (thin mode) |
| Auth | JWT (`python-jose`) + bcrypt (`passlib`) |
| Tooling | ESLint, TypeScript config, npm |

---

## Repository structure

```text
.
├── backend/
│   ├── Db_Script/            Oracle schema + stored procedures
│   │   ├── Login.sql
│   │   ├── Inventory.sql
│   │   ├── Orders.sql
│   │   ├── Order_Items.sql
│   │   └── Reviews.sql
│   ├── Routers/              API route modules
│   │   ├── login.py
│   │   ├── inventory.py
│   │   ├── checkout.py
│   │   └── reveiws.py
│   ├── main.py               FastAPI app + CORS + router registration
│   ├── database.py           Oracle connection pool
│   ├── models.py             Pydantic models and enums
│   ├── security.py           JWT creation, bcrypt hashing
│   ├── scripts/
│   │   └── init_db.py        Schema bootstrap + first admin account
│   ├── requirements.txt      Python dependencies
│   ├── .env.example          Backend environment template
│   └── README.md             Backend reference
├── frontend/
│   ├── src/
│   │   ├── main.tsx          Router entry point
│   │   ├── customer.jsx      Storefront, cart and checkout
│   │   ├── admin.jsx         Stealth admin dashboard
│   │   ├── reviewform.jsx    Tokenized review form
│   │   ├── *.css             Responsive styling
│   │   └── assets/
│   ├── public/               Logo and favicon
│   ├── package.json          Frontend dependencies and scripts
│   ├── .env.example          Frontend environment template
│   └── README.md             Frontend reference
├── docs/screenshots/         README screenshots
└── README.md
```

---

## Getting started

### Prerequisites

| Requirement | Version / Notes |
|---|---|
| Python | 3.10 or newer (3.12+ recommended) |
| Node.js | 18 or newer (20+ recommended) |
| Oracle Database | 21c Express Edition, running locally |
| Git | Any recent version |

> The backend connects to the local pluggable database `localhost/XEPDB1`. That DSN is defined in `backend/database.py`, so Oracle XE must be installed and listening on the default port `1521`.

### 1. Clone the repository

```bash
git clone https://github.com/Harris-Waheed/Axioms.git
cd Axioms
```

### 2. Set up the backend environment

```bash
cd backend

python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt

# Create your environment file
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
```

Edit `backend/.env`:

```env
DB_USER=axioms
DB_PASSWORD=ChooseAStrongPassword
MY_SECRET_KEY=<a long random secret>
ALGORITHM=HS256
```

### 3. Create the database schema

Oracle XE 21c stores application schemas in the `XEPDB1` pluggable database. Connect as a DBA and create the application user:

> `sqlplus / as sysdba` opens the CDB root by default. Select the pluggable database before creating a local user, otherwise Oracle raises `ORA-65096: invalid common user or role name`.

```sql
sqlplus sys/<SYS_PASSWORD>@//localhost:1521/XEPDB1 as sysdba

-- Only needed if your session opened in the CDB root:
-- ALTER SESSION SET CONTAINER = XEPDB1;

CREATE USER axioms IDENTIFIED BY "ChooseAStrongPassword";
GRANT CONNECT, RESOURCE TO axioms;
ALTER USER axioms QUOTA UNLIMITED ON USERS;
```

From `backend/`, with the virtual environment active and the credentials above saved in `.env`, initialize the schema:

```bash
python scripts/init_db.py --create-admin
```

The bootstrap script:

- runs `Db_Script/*.sql` in dependency order,
- recompiles the schema and verifies that every object is valid,
- prompts for an admin password and creates the first `admin` account with a bcrypt hash.

For a non-interactive setup:

```bash
python scripts/init_db.py --create-admin --admin-username admin --admin-password "YourPassword"
```

Use `--user`, `--password` and `--dsn` to override `backend/.env` and the default `localhost/XEPDB1` DSN.

<details>
<summary>Prefer a GUI database client?</summary>

Create the user as shown above, then open the five files in `backend/Db_Script` with SQL Developer, DBeaver or DataGrip and run them **as scripts** in this order: `Login.sql`, `Inventory.sql`, `Orders.sql`, `Order_Items.sql`, `Reviews.sql`. Finish with:

```sql
EXEC DBMS_UTILITY.COMPILE_SCHEMA(USER);
```

To create an admin manually, generate a hash with `passlib` and insert it into `AUTHENTICATION`.

</details>

> `Order_Items.sql` adds a foreign key to `ORDERS`, while `Orders.sql` contains a reporting procedure that reads `ORDER_ITEMS`. The bootstrap script handles that ordering, the final recompile, and the admin account automatically.

### 4. Start the API

```bash
python main.py
# or: uvicorn main:app --reload --host localhost --port 8000
```

- API: <http://localhost:8000>
- Interactive docs: <http://localhost:8000/docs>

### 5. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install

copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
```

Edit `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start Vite:

```bash
npm run dev
```

Open <http://localhost:5173>.

### 6. Application routes

| Route | Purpose |
|---|---|
| `/` | Customer storefront |
| `/axm-locushdq` | Hidden admin dashboard |
| `/review?token=...` | Tokenized customer review form |

Sign in at `/axm-locushdq` with the admin account created in step 3.

### Environment variables

| File | Variable | Description |
|---|---|---|
| `backend/.env` | `DB_USER` | Oracle schema/user name |
| `backend/.env` | `DB_PASSWORD` | Oracle user password |
| `backend/.env` | `MY_SECRET_KEY` | JWT signing secret (keep private) |
| `backend/.env` | `ALGORITHM` | JWT algorithm — must be `HS256` |
| `frontend/.env` | `VITE_API_BASE_URL` | Backend base URL, no trailing slash |

Generate a strong JWT secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

> Never commit `.env` files. Only the `.env.example` templates are tracked.

---

## API overview

All routes are served by FastAPI. The full schema is browsable at `/docs`.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/login/` | Authenticate an admin and return a JWT |
| `GET` | `/login/verify` | Verify the current token |
| `PUT` | `/login/change-password` | Change the admin password |
| `GET` | `/inventory` | Public, active product catalog |
| `GET` | `/inventory/{id}` | Single product |
| `GET` | `/inventory/admin` | Paginated inventory for admins |
| `POST` | `/inventory/` | Create a product |
| `PUT` | `/inventory/{id}` | Update a product |
| `PATCH` | `/inventory/{id}/status` | Activate or deactivate a product |
| `DELETE` | `/inventory/{id}` | Delete a product |
| `POST` | `/checkout/` | Place an order |
| `GET` | `/checkout/` | Paginated public order summaries |
| `GET` | `/checkout/{id}` | Single order |
| `GET` | `/checkout/admin` | Paginated orders for admins |
| `PUT` | `/checkout/{id}` | Update order details |
| `PATCH` | `/checkout/{id}/status` | Update order status |
| `DELETE` | `/checkout/{id}` | Delete an order |
| `GET` | `/reviews/` | Published reviews (paginated) |
| `GET` | `/reviews/admin` | All reviews for admins |
| `POST` | `/reviews/{token}` | Submit a review with a delivery token |
| `PATCH` | `/reviews/{order_id}/review_token` | Generate a token for a delivered order |
| `PATCH` | `/reviews/{id}/status` | Publish or hide a review |
| `DELETE` | `/reviews/{id}` | Delete a review |

### Database objects

| Table | Purpose |
|---|---|
| `INVENTORY` | Products, pricing, imagery, category and status |
| `AUTHENTICATION` | Admin accounts with bcrypt password hashes |
| `ORDERS` | Customer details, bill, status and review token |
| `ORDER_ITEMS` | Order line items (foreign keys to orders and inventory) |
| `REVIEWS` | Ratings, descriptions and visibility status |

Stored procedures handle inventory CRUD, order creation and reporting, review tokens, credential lookup and status transitions.

---

## Deployment notes

### Frontend (Vercel)

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL=https://<your-api-host>`
- `frontend/vercel.json` already rewrites all routes to `index.html` so the admin and review routes work on refresh.

### Backend

Run with a production ASGI server and set the four environment variables above:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

The Oracle database must be reachable from the host. `backend/main.py` currently allows all CORS origins (`*`) for local development; restrict that list for a hardened production deployment.

---

## License

This repository contains two separately licensed applications:

- **Frontend** — GNU General Public License v3.0. See [`frontend/LICENSE`](frontend/LICENSE).
- **Backend** — All rights reserved. See [`backend/LICENSE`](backend/LICENSE).

The trademarks, product photography and brand assets belong to Axioms Store.

---

<div align="center">
  <p>Built by <a href="https://github.com/Harris-Waheed">Haris Waheed</a></p>
  <p><a href="https://www.axioms-pk.me/">www.axioms-pk.me</a></p>
</div>
