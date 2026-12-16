"""add coffee_tree.ai_arabica_pct, variety_confirmed, variety_confirmed_at

Trees to confirm (Figma 667:1751). Existing trees, whose variety the owner
picked, count as confirmed.

Revision ID: e8b1c4d72a95
Revises: c3d9e7a41b52
Create Date: 2026-11-29

"""
from alembic import op
import sqlalchemy as sa


revision = 'e8b1c4d72a95'
down_revision = 'c3d9e7a41b52'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.add_column(sa.Column('ai_arabica_pct', sa.SmallInteger(), nullable=True))
        batch_op.add_column(sa.Column('variety_confirmed', sa.Boolean(), nullable=False, server_default=sa.true()))
        batch_op.add_column(sa.Column('variety_confirmed_at', sa.DateTime(), nullable=True))


def downgrade():
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.drop_column('variety_confirmed_at')
        batch_op.drop_column('variety_confirmed')
        batch_op.drop_column('ai_arabica_pct')
