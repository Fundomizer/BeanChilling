"""add tree traits, farm buying info and farm_inquiry

- coffee_tree: optional profiling measurements (height, canopy, vigor, age at
  first flowering and fruiting, yield per tree, notes). Tree name may now be
  blank; the column was already nullable.
- farm: varieties, processing_methods (JSON lists) and for_sale, shown to
  roasters on the farm's page.
- farm_inquiry: messages roasters send an owner without an account.

Revision ID: a8d3f2c6e914
Revises: c7f1d3e58a29
Create Date: 2026-10-31 20:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a8d3f2c6e914'
down_revision = 'c7f1d3e58a29'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('coffee_tree') as batch_op:
        batch_op.add_column(sa.Column('height_cm', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('canopy_cm', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('vigor', sa.String(length=10), nullable=True))
        batch_op.add_column(sa.Column('first_flowering_months', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('first_fruiting_months', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('yield_per_tree_kg', sa.Numeric(precision=8, scale=2), nullable=True))
        batch_op.add_column(sa.Column('notes', sa.String(length=1000), nullable=True))

    with op.batch_alter_table('farm') as batch_op:
        batch_op.add_column(sa.Column('varieties', sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column('processing_methods', sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column('for_sale', sa.Boolean(), nullable=False, server_default=sa.false()))

    op.create_table(
        'farm_inquiry',
        sa.Column('inquiry_id', sa.Integer(), nullable=False),
        sa.Column('farm_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('contact', sa.String(length=255), nullable=False),
        sa.Column('message', sa.String(length=1000), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('read_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['farm_id'], ['farm.farm_id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('inquiry_id'),
        mysql_engine='InnoDB',
        mysql_charset='utf8mb4',
        mysql_collate='utf8mb4_0900_ai_ci',
    )
    op.create_index('ix_farm_inquiry_farm_id', 'farm_inquiry', ['farm_id'])


def downgrade():
    # Dropping the table drops its index too (MySQL won't drop it first: the
    # foreign key uses it)
    op.drop_table('farm_inquiry')

    with op.batch_alter_table('farm') as batch_op:
        batch_op.drop_column('for_sale')
        batch_op.drop_column('processing_methods')
        batch_op.drop_column('varieties')

    with op.batch_alter_table('coffee_tree') as batch_op:
        batch_op.drop_column('notes')
        batch_op.drop_column('yield_per_tree_kg')
        batch_op.drop_column('first_fruiting_months')
        batch_op.drop_column('first_flowering_months')
        batch_op.drop_column('vigor')
        batch_op.drop_column('canopy_cm')
        batch_op.drop_column('height_cm')
