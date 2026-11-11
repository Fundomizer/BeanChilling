"""add harvest time

Log harvest now fills in the time of day it was picked (editable), so two
records on the same day can be told apart and a duplicate spotted. Older
records keep no time.

Revision ID: a7f3c2d91e40
Revises: d1a6b3e8f205
Create Date: 2026-11-11 16:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a7f3c2d91e40'
down_revision = 'd1a6b3e8f205'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('harvest_record', sa.Column('harvest_time', sa.Time(), nullable=True))


def downgrade():
    op.drop_column('harvest_record', 'harvest_time')
