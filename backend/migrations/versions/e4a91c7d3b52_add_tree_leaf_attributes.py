"""add leaf attributes to coffee trees

Revision ID: e4a91c7d3b52
Revises: 84bc72da6f4e
Create Date: 2026-10-04 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'e4a91c7d3b52'
down_revision = '84bc72da6f4e'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.add_column(sa.Column('leaf_attributes', sa.JSON(), nullable=True))


def downgrade():
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.drop_column('leaf_attributes')
