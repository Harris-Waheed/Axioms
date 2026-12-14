# Axioms Store — Backend API

FastAPI + Oracle 21c REST API powering the Axioms Store storefront, admin dashboard and tokenized review system.

<p>
  <img src="https://img.shields.io/badge/FastAPI-005571?style=flat-square&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Oracle_21c-F80000?style=flat-square&logo=oracle&logoColor=white" alt="Oracle" />
  <img src="https://img.shields.io/badge/Python_3.10+-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
</p>

> Part of the [Axioms monorepo](../README.md). The React client lives in [`../frontend`](../frontend).

---

## Stack

| Concern | Implementation |
|---|---|
| Framework | FastAPI + Uvicorn |
| Validation | Pydantic v2 models and enums |
| Database | Oracle 21c XE, `python-oracledb` thin mode |
| Authentication | JWT (`python-jose`), bcrypt (`passlib`) |
| Configuration | `python-dotenv` |

## Layout

```text
backend/
├── main.py          FastAPI app, CORS, router registration
├── database.py      Oracle connection pool + get_db dependency
├── models.py        Pydantic request/response models
├── security.py      JWT creation, password hashing/verification
├── Routers/
│   ├── login.py     Admin authentication and password change
│   ├── inventory.py Product catalog and admin CRUD
│   ├── checkout.py  Order placement, reporting and fulfillment
│   └── reveiws.py   Review submission, moderation and tokens
├── Db_Script/       Oracle schema and stored procedures
├── scripts/
│   └── init_db.py   Schema bootstrap + first admin account
├── requirements.txt
└── .env.example
```

## Setup

### 1. Dependencies

```bash
python -m venv .venv
.venv\Scripts\Activate.ps1     # Windows
# source .venv/bin/activate    # macOS / Linux

pip install -r requirements.txt
copy .env.example .env         # Windows
# cp .env.example .env         # macOS / Linux
```

`.env`:

```env
DB_USER=axioms
DB_PASSWORD=ChooseAStrongPassword
MY_SECRET_KEY=<long-random-secret>
ALGORITHM=HS256
```

### 2. Database

Create the application user in Oracle XE's `XEPDB1` pluggable database:

> `sqlplus / as sysdba` opens the CDB root. Select the pluggable database first, or Oracle raises `ORA-65096`.

```sql
sqlplus sys/<SYS_PASSWORD>@//localhost:1521/XEPDB1 as sysdba

-- Only needed if your session opened in the CDB root:
-- ALTER SESSION SET CONTAINER = XEPDB1;

CREATE USER axioms IDENTIFIED BY "ChooseAStrongPassword";
GRANT CONNECT, RESOURCE TO axioms;
ALTER USER axioms QUOTA UNLIMITED ON USERS;
```

With the virtual environment active, initialize the schema and create the first admin:

```bash
python scripts/init_db.py --create-admin
```

The script reads `DB_USER` / `DB_PASSWORD` from `.env`, runs `Db_Script/*.sql` in dependency order, recompiles every object, verifies that none are invalid, then prompts for the admin password.

```bash
# Non-interactive / custom connection
python scripts/init_db.py --create-admin --admin-username admin --admin-password "YourPassword" --dsn localhost/XEPDB1
```

`Login.sql` creates the `AUTHENTICATION` table, so an admin account must be seeded once. Re-running the script updates that account instead of duplicating it.

### 3. Run the API

```bash
python main.py
# http://localhost:8000
# http://localhost:8000/docs
```

The Oracle DSN (`localhost/XEPDB1`) is defined in `database.py`; the pool is created at import time, so Oracle must be running and `.env` must exist before startup.

## API reference

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/login/` | — | Admin sign in, returns a bearer token |
| `GET` | `/login/verify` | JWT | Validate the current token |
| `PUT` | `/login/change-password` | JWT | Change the admin password |
| `GET` | `/inventory` | — | Active catalog |
| `GET` | `/inventory/{id}` | — | Product detail |
| `GET` | `/inventory/admin` | JWT | Paginated inventory (`limit`, `offset`) |
| `POST` | `/inventory/` | JWT | Create product |
| `PUT` | `/inventory/{id}` | JWT | Update product |
| `PATCH` | `/inventory/{id}/status` | JWT | Toggle product status |
| `DELETE` | `/inventory/{id}` | JWT | Delete product |
| `POST` | `/checkout/` | — | Place an order |
| `GET` | `/checkout/` | — | Paginated public order summaries |
| `GET` | `/checkout/{id}` | — | Single order |
| `GET` | `/checkout/admin` | JWT | Paginated order queue |
| `PUT` | `/checkout/{id}` | JWT | Update order |
| `PATCH` | `/checkout/{id}/status` | JWT | Update fulfillment status |
| `DELETE` | `/checkout/{id}` | JWT | Delete order |
| `GET` | `/reviews/` | — | Published reviews (`limit`, `offset`) |
| `GET` | `/reviews/admin` | JWT | All reviews |
| `POST` | `/reviews/{token}` | Token | Submit a review |
| `PATCH` | `/reviews/{order_id}/review_token` | JWT | Issue a review token |
| `PATCH` | `/reviews/{id}/status` | JWT | Publish or hide a review |
| `DELETE` | `/reviews/{id}` | JWT | Delete a review |

Interactive OpenAPI documentation is available at `/docs` (Swagger UI) and `/redoc`.

## Database objects

| Table | Contents |
|---|---|
| `INVENTORY` | Products, wholesale/retail price, image, category, status |
| `AUTHENTICATION` | Admin username and bcrypt hash |
| `ORDERS` | Customer details, bill, status, review token/status |
| `ORDER_ITEMS` | Line items with foreign keys to orders and inventory |
| `REVIEWS` | Name, stars, description, moderation status |

Stored procedures: `p_display_credentials`, `p_change_credentials`, inventory CRUD procedures, order and order-item procedures, review token and moderation procedures.

## Notes

- JWT tokens expire after 30 minutes (`security.py`).
- `login/verify` decodes with `HS256`; keep `ALGORITHM=HS256`.
- CORS is currently open (`allow_origins=['*']`) for local development. Tighten it before a public production deployment.
- Never commit `.env`; only `.env.example` is tracked.

## License

All rights reserved. See [LICENSE](LICENSE).
