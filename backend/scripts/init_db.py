#!/usr/bin/env python3
"""Create the Axioms Store schema in Oracle.

Runs the SQL files in ``Db_Script`` in dependency order, recompiles the schema,
and optionally creates the first admin account.

Examples
--------
    python scripts/init_db.py
    python scripts/init_db.py --create-admin
    python scripts/init_db.py --user axioms --password secret --dsn localhost/XEPDB1

Connection defaults come from ``backend/.env`` (DB_USER, DB_PASSWORD) and the
local Oracle XE service name ``localhost/XEPDB1``.
"""

from __future__ import annotations

import argparse
import getpass
import os
import re
import sys
from pathlib import Path

import oracledb
from dotenv import load_dotenv
from passlib.context import CryptContext

BACKEND_DIR = Path(__file__).resolve().parent.parent
SCRIPT_ORDER = (
    "Login.sql",
    "Inventory.sql",
    "Orders.sql",
    "Order_Items.sql",
    "Reviews.sql",
)

BLOCK_START = re.compile(
    r"^(CREATE\s+(OR\s+REPLACE\s+)?PROCEDURE|DECLARE|BEGIN)\b", re.IGNORECASE
)
BLOCK_END = re.compile(r"^END;\s*$", re.IGNORECASE)


def split_statements(text: str) -> list[tuple[str, bool]]:
    """Split SQL*Plus-style statements into executable blocks.

    Returns ``(sql, is_plsql)`` tuples. Plain SQL statements lose their trailing
    semicolon; PL/SQL blocks keep it, as required by python-oracledb.
    """
    statements: list[tuple[str, bool]] = []
    buffer: list[str] = []
    in_block = False

    for raw_line in text.splitlines():
        line = raw_line.rstrip()
        stripped = line.strip()

        if not in_block and not buffer:
            if not stripped or stripped.startswith("--"):
                continue

        if not in_block and BLOCK_START.match(stripped):
            in_block = True

        if in_block:
            buffer.append(line)
            if BLOCK_END.match(stripped):
                statements.append(("\n".join(buffer).strip(), True))
                buffer = []
                in_block = False
            continue

        buffer.append(line)
        if stripped.endswith(";"):
            sql = "\n".join(buffer).strip()
            statements.append((sql[:-1].rstrip(), False))
            buffer = []

    if buffer:
        sql = "\n".join(buffer).strip()
        if sql.endswith(";"):
            sql = sql[:-1].rstrip()
        if sql:
            statements.append((sql, False))

    return statements


def seed_admin(cursor: oracledb.Cursor, username: str, password: str) -> None:
    hashed = CryptContext(schemes=["bcrypt"]).hash(password)
    cursor.execute(
        "SELECT admin_id FROM authentication WHERE username = :username",
        {"username": username},
    )
    row = cursor.fetchone()
    if row:
        cursor.execute(
            "UPDATE authentication SET password = :password WHERE username = :username",
            {"password": hashed, "username": username},
        )
        print(f"[admin] updated password for '{username}'")
    else:
        cursor.execute(
            "INSERT INTO authentication (username, password) VALUES (:username, :password)",
            {"username": username, "password": hashed},
        )
        print(f"[admin] created '{username}'")


def main() -> int:
    load_dotenv(BACKEND_DIR / ".env")

    parser = argparse.ArgumentParser(description="Initialize the Axioms Oracle schema.")
    parser.add_argument("--user", default=os.getenv("DB_USER"), help="Oracle user")
    parser.add_argument("--password", default=os.getenv("DB_PASSWORD"), help="Oracle password")
    parser.add_argument("--dsn", default=os.getenv("DB_DSN", "localhost/XEPDB1"), help="Oracle DSN")
    parser.add_argument("--create-admin", action="store_true", help="create or update an admin account")
    parser.add_argument("--admin-username", default="admin", help="admin username (default: admin)")
    parser.add_argument("--admin-password", help="admin password (prompted when omitted)")
    args = parser.parse_args()

    if not args.user or not args.password:
        parser.error("Oracle credentials are required (use --user/--password or backend/.env)")

    print(f"[db] connecting to {args.dsn} as {args.user}")
    with oracledb.connect(user=args.user, password=args.password, dsn=args.dsn) as connection:
        with connection.cursor() as cursor:
            for filename in SCRIPT_ORDER:
                path = BACKEND_DIR / "Db_Script" / filename
                if not path.exists():
                    print(f"[db] missing {path}", file=sys.stderr)
                    return 1

                statements = split_statements(path.read_text(encoding="utf-8-sig"))
                print(f"[db] {filename} ({len(statements)} statements)")
                for index, (sql, is_plsql) in enumerate(statements, start=1):
                    try:
                        cursor.execute(sql)
                    except oracledb.Error as error:
                        kind = "PL/SQL" if is_plsql else "SQL"
                        print(f"[db] {filename} statement {index} ({kind}) failed:", file=sys.stderr)
                        print(sql, file=sys.stderr)
                        print(error, file=sys.stderr)
                        connection.rollback()
                        return 1
                connection.commit()

            print("[db] recompiling schema objects")
            cursor.execute("BEGIN DBMS_UTILITY.COMPILE_SCHEMA(USER); END;")
            cursor.execute(
                "SELECT object_name, object_type FROM user_objects WHERE status <> 'VALID'"
            )
            invalid = cursor.fetchall()
            if invalid:
                print("[db] warning: invalid objects remain:", file=sys.stderr)
                for name, kind in invalid:
                    print(f"      {kind} {name}", file=sys.stderr)
                return 1
            print("[db] schema ready")

            if args.create_admin:
                password = args.admin_password
                if not password:
                    password = getpass.getpass(f"Password for admin '{args.admin_username}': ")
                    confirmation = getpass.getpass("Confirm password: ")
                    if password != confirmation:
                        print("[admin] passwords do not match", file=sys.stderr)
                        return 1
                seed_admin(cursor, args.admin_username, password)
                connection.commit()

    print("[db] done")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
