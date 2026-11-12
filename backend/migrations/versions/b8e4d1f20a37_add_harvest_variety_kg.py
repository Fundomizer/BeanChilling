"""add harvest kg per variety

Log harvest now asks the kg of Arabica and of Robusta separately; the total
stays in raw_yield. Older records keep both empty.

Revision ID: b8e4d1f20a37
Revises: a7f3c2d91e40
Create Date: 2026-11-12 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b8e4d1f20a37'
down_revision = 'a7f3c2d91e40'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('harvest_record', sa.Column('arabica_kg', sa.Numeric(10, 2), nullable=True))
    op.add_column('harvest_record', sa.Column('robusta_kg', sa.Numeric(10, 2), nullable=True))


def downgrade():
    op.drop_column('harvest_record', 'robusta_kg')
    op.drop_column('harvest_record', 'arabica_kg')
