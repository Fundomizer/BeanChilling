"""merge the default admin user and tree leaf attributes branches

Revision ID: 5e7d2c9a1f40
Revises: b0084fd4a53e, e4a91c7d3b52
Create Date: 2026-10-25 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '5e7d2c9a1f40'
down_revision = ('b0084fd4a53e', 'e4a91c7d3b52')
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
