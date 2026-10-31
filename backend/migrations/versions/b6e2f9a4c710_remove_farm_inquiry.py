"""remove farm_inquiry

Roasters have no account and do not message owners in the app. They reach an
owner by the email or phone number on the farm's page, as the paper describes
(Table 8). The "Contact the farm" form and the owner's Inquiries list are
removed, so their table goes too. Downgrade brings the table back empty.

Revision ID: b6e2f9a4c710
Revises: d4c8e2a7f513
Create Date: 2026-10-31 23:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b6e2f9a4c710'
down_revision = 'd4c8e2a7f513'
branch_labels = None
depends_on = None


def upgrade():
    op.drop_table('farm_inquiry')
    # The activity rows the inquiries left on owners' logs
    op.execute("DELETE FROM activity_log WHERE category = 'inquiry'")


def downgrade():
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
