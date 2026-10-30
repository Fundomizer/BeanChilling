"""add user.show_contact and the revoked_token table

Revision ID: f3c8a1d27b90
Revises: 5e7d2c9a1f40
Create Date: 2026-10-29 23:40:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'f3c8a1d27b90'
down_revision = '5e7d2c9a1f40'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('user', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('show_contact', sa.Boolean(), nullable=False, server_default=sa.text('1'))
        )
    op.create_table(
        'revoked_token',
        sa.Column('jti', sa.String(length=36), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('jti'),
    )


def downgrade():
    op.drop_table('revoked_token')
    with op.batch_alter_table('user', schema=None) as batch_op:
        batch_op.drop_column('show_contact')
