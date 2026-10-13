"""insert default admin user

Revision ID: b0084fd4a53e
Revises: 84bc72da6f4e
Create Date: 2026-10-09 21:18:46.853335

"""
from alembic import op
import sqlalchemy as sa
from werkzeug.security import generate_password_hash
from datetime import date
from app.models.user import UserType

# revision identifiers, used by Alembic.
revision = 'b0084fd4a53e'
down_revision = '84bc72da6f4e'
branch_labels = None
depends_on = None


def upgrade():
    users = sa.table(
        "user",
        sa.column("first_name", sa.String),
        sa.column("last_name", sa.String),
        sa.column("email", sa.String),
        sa.column("hashed_password", sa.String),
        sa.column("type", sa.String),
        sa.column("is_active", sa.Boolean),
        sa.column("notifications_enabled", sa.Boolean),
        sa.column("date_created", sa.Date),
    )

    op.bulk_insert(
        users,
        [
            {
                "first_name": "System",
                "last_name": "Administrator",
                "email": "admin@example.com",
                "hashed_password": generate_password_hash(
                    "4dm1nP455w0rd"
                ),
                "type": UserType.SYSTEM_ADMINISTRATOR,
                "is_active": True,
                "notifications_enabled": True,
                "date_created": date.today(),
            }
        ],
    )


def downgrade():
    op.execute(
        sa.text(
            'DELETE FROM `user` WHERE email = :email'
        ).bindparams(email="admin@example.com")
    )
