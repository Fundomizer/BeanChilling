"""add coffee_tree.edited_at and harvest_record.edited_at

When the record was last changed (UTC). Lets the server keep the latest edit
when an offline edit arrives after a newer one. Existing rows stay NULL, which
means "no known edit time": the next edit always applies and stamps it.

Revision ID: c7f1d3e58a29
Revises: b5e2c9a41d07
Create Date: 2026-10-30 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c7f1d3e58a29'
down_revision = 'b5e2c9a41d07'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('coffee_tree', sa.Column('edited_at', sa.DateTime(), nullable=True))
    op.add_column('harvest_record', sa.Column('edited_at', sa.DateTime(), nullable=True))


def downgrade():
    op.drop_column('harvest_record', 'edited_at')
    op.drop_column('coffee_tree', 'edited_at')
