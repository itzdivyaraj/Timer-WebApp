import argparse
import os
import sys

from dotenv import load_dotenv

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import User


def seed_users(update_passwords: bool = False) -> None:
    load_dotenv()

    candidates = [
        (os.getenv("SEED_USER1_USERNAME", "").strip(), os.getenv("SEED_USER1_PASSWORD", "")),
        (os.getenv("SEED_USER2_USERNAME", "").strip(), os.getenv("SEED_USER2_PASSWORD", "")),
    ]

    valid_candidates = [(u, p) for u, p in candidates if u and p]
    if len(valid_candidates) < 2:
        print(
            "Error: Please set SEED_USER1_USERNAME, SEED_USER1_PASSWORD, "
            "SEED_USER2_USERNAME, and SEED_USER2_PASSWORD in environment or .env.",
            file=sys.stderr,
        )
        sys.exit(1)

    if valid_candidates[0][0] == valid_candidates[1][0]:
        print("Error: SEED_USER1_USERNAME and SEED_USER2_USERNAME must be distinct.", file=sys.stderr)
        sys.exit(1)

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        for username, password in valid_candidates:
            existing = db.query(User).filter(User.username == username).first()
            if existing is None:
                user = User(username=username, password_hash=hash_password(password))
                db.add(user)
                print(f"Created user: {username}")
            elif update_passwords:
                existing.password_hash = hash_password(password)
                print(f"Updated password for existing user: {username}")
            else:
                print(f"Skipped existing user: {username}")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed initial 2 Work Done Tracker users.")
    parser.add_argument(
        "--update-passwords",
        action="store_true",
        help="Update passwords if users already exist.",
    )
    args = parser.parse_args()
    seed_users(update_passwords=args.update_passwords)
