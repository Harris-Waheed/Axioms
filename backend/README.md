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
├── requirements.txt
└── .env.example
```

## Setup

### 1. Database

In Oracle 21c XE, create a schema and run the scripts in order:

```sql
CREATE USER axioms IDENTIFIED BY "ChooseAStrongPassword";
GRANT CONNECT, RESOURCE TO axioms;
ALTER USER axioms QUOTA UNLIMITED ON USERS;
```

```bash
sqlplus axioms/ChooseAStrongPassword@//localhost:1521/XEPDB1

SQL> @Db_Script/Login.sql
SQL> @Db_Script/Inventory.sql
SQL> @Db_Script/Orders.sql
SQL> @Db_Script/Order_Items.sql
SQL> @Db_Script/Reviews.sql
SQL> EXEC DBMS_UTILITY.COMPILE_SCHEMA(USER);
```

Create the first admin:

```bash
python -c "from passlib.context import CryptContext; print(CryptContext(schemes=['bcrypt']).hash('YourPasswordHere'))"
```

```sql
INSERT INTO authentication (username, password)
VALUES ('admin', '<paste-the-bcrypt-hash>');
COMMIT;
```

### 2. API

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

Start the server:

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
