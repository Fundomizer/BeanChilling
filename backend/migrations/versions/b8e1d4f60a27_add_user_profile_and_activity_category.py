"""add user profile fields and activity category

Revision ID: b8e1d4f60a27
Revises: a3f7c9d21b48
Create Date: 2026-09-21 09:10:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b8e1d4f60a27'
down_revision = 'a3f7c9d21b48'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('user', schema=None) as batch_op:
        batch_op.add_column(sa.Column('phone_number', sa.String(length=50), nullable=True))
        batch_op.add_column(sa.Column('address', sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column('city_province', sa.String(length=255), nullable=True))
        batch_op.add_column(
            sa.Column('notifications_enabled', sa.Boolean(), server_default=sa.text('1'), nullable=False)
        )

    with op.batch_alter_table('activity_log', schema=None) as batch_op:
        batch_op.add_column(sa.Column('category', sa.String(length=50), nullable=True))


def downgrade():
    with op.batch_alter_table('activity_log', schema=None) as batch_op:
        batch_op.drop_column('category')

    with op.batch_alter_table('user', schema=None) as batch_op:
        batch_op.drop_column('notifications_enabled')
        batch_op.drop_column('city_province')
        batch_op.drop_column('address')
        batch_op.drop_column('phone_number')
