"""remove retired features: roaster accounts and farm sharing, support tickets,
the notification switch, and unused harvest columns

What newer work replaced, left in the database until now:
- roaster accounts: roasters browse every farm without one (change log
  section 20). Their `user` rows go, with their activity log, and so does `farm_user`, the table that
  shared a farm with a roaster, and `farm.permissions`, unused since then.
- `support_ticket`: Help & Support left the app (section 9).
- `user.notifications_enabled`: notifications left the app (section 20).
- `harvest_record.selling_price` (price removed, section 2) and
  `processed_yield`, `blooming_date`, `post_harvest_date`, `roast_type`,
  never written by the app. The app gives information only.

Downgrade brings the tables and columns back empty; deleted roaster accounts
and tickets can't be restored.

Revision ID: d4c8e2a7f513
Revises: a8d3f2c6e914
Create Date: 2026-10-31 21:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'd4c8e2a7f513'
down_revision = 'a8d3f2c6e914'
branch_labels = None
depends_on = None

_HARVEST_COLUMNS = ('selling_price', 'processed_yield', 'blooming_date', 'post_harvest_date', 'roast_type')


def upgrade():
    op.drop_table('farm_user')
    op.drop_table('support_ticket')
    # Their own rows first, where SQLite (tests) wouldn't cascade
    roasters = "(SELECT user_id FROM (SELECT user_id FROM user WHERE type = 'coffee_roaster') AS r)"
    op.execute(f"DELETE FROM activity_log WHERE user_id IN {roasters}")
    op.execute("DELETE FROM user WHERE type = 'coffee_roaster'")

    with op.batch_alter_table('farm') as batch_op:
        batch_op.drop_column('permissions')
    with op.batch_alter_table('user') as batch_op:
        batch_op.drop_column('notifications_enabled')
    with op.batch_alter_table('harvest_record') as batch_op:
        for column in _HARVEST_COLUMNS:
            batch_op.drop_column(column)


def downgrade():
    with op.batch_alter_table('harvest_record') as batch_op:
        batch_op.add_column(sa.Column('selling_price', sa.Numeric(precision=10, scale=2), nullable=True))
        batch_op.add_column(sa.Column('processed_yield', sa.Numeric(precision=10, scale=2), nullable=True))
        batch_op.add_column(sa.Column('blooming_date', sa.Date(), nullable=True))
        batch_op.add_column(sa.Column('post_harvest_date', sa.Date(), nullable=True))
        batch_op.add_column(sa.Column('roast_type', sa.String(length=100), nullable=True))
    with op.batch_alter_table('user') as batch_op:
        batch_op.add_column(sa.Column('notifications_enabled', sa.Boolean(), server_default=sa.text('1'), nullable=False))
    with op.batch_alter_table('farm') as batch_op:
        batch_op.add_column(sa.Column('permissions', sa.JSON(), nullable=True))

    op.create_table(
        'support_ticket',
        sa.Column('ticket_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.String(length=2000), nullable=False),
        sa.Column('date_created', sa.Date(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['user.user_id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('ticket_id'),
        mysql_engine='InnoDB',
        mysql_charset='utf8mb4',
        mysql_collate='utf8mb4_0900_ai_ci',
    )
    op.create_table(
        'farm_user',
        sa.Column('farm_user_id', sa.Integer(), nullable=False),
        sa.Column('farm_id', sa.Integer(), nullable=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('permissions', sa.String(length=255), nullable=True),
        sa.ForeignKeyConstraint(['farm_id'], ['farm.farm_id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['user.user_id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('farm_user_id'),
        mysql_engine='InnoDB',
        mysql_charset='utf8mb4',
        mysql_collate='utf8mb4_0900_ai_ci',
    )
