"""add farm.boundary

The outline an owner drew by hand for their farm, as a closed list of
[lng, lat] points. NULL means automatic (worked out from the trees).

Revision ID: b5e2c9a41d07
Revises: a9d3e7b25c18
Create Date: 2026-10-30 11:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b5e2c9a41d07'
down_revision = 'a9d3e7b25c18'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('farm', sa.Column('boundary', sa.JSON(), nullable=True))


def downgrade():
    op.drop_column('farm', 'boundary')
