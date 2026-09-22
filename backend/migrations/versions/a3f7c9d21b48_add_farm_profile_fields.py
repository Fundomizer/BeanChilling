"""add farm profile fields

Revision ID: a3f7c9d21b48
Revises: 6029c0771a94
Create Date: 2026-09-21 08:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a3f7c9d21b48'
down_revision = '6029c0771a94'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.add_column(sa.Column('address', sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column('farming_practices', sa.String(length=1000), nullable=True))
        batch_op.add_column(sa.Column('permissions', sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column('coordinate', sa.String(length=255), nullable=True))


def downgrade():
    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.drop_column('coordinate')
        batch_op.drop_column('permissions')
        batch_op.drop_column('farming_practices')
        batch_op.drop_column('address')
