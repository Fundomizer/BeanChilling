"""add tree and leaf photo paths

Revision ID: c5d2a8e91f36
Revises: b8e1d4f60a27
Create Date: 2026-09-21 20:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c5d2a8e91f36'
down_revision = 'b8e1d4f60a27'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.add_column(sa.Column('tree_photo_path', sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column('leaf_photo_path', sa.String(length=500), nullable=True))


def downgrade():
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.drop_column('leaf_photo_path')
        batch_op.drop_column('tree_photo_path')
