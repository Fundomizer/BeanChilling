"""remove farm altitude

The altitude field was dropped from the farm form and from the farm profile
roasters see. Nothing reads the column any more, so it goes. Downgrade adds it
back empty.

Revision ID: d1a6b3e8f205
Revises: e2a7c4f91b36
Create Date: 2026-11-09 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'd1a6b3e8f205'
down_revision = 'e2a7c4f91b36'
branch_labels = None
depends_on = None


def upgrade():
    op.drop_column('farm', 'altitude')


def downgrade():
    op.add_column('farm', sa.Column('altitude', sa.Integer(), nullable=True))
