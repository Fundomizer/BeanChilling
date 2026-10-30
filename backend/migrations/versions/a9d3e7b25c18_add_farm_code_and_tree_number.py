"""add farm.code, farm.next_tree_number and coffee_tree.tree_number

Gives every farm a short code (SCP-01) and every tree a number within its farm
(so it can be shown as SCP-01-T001). Existing rows are filled in: farm codes
from the farm name's initials, in farm_id order, and tree numbers 1, 2, 3... in
tree_id order. The QR tags are not affected: they carry the internal tree id.

Revision ID: a9d3e7b25c18
Revises: f3c8a1d27b90
Create Date: 2026-10-30 09:30:00.000000

"""
import re

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a9d3e7b25c18'
down_revision = 'f3c8a1d27b90'
branch_labels = None
depends_on = None


def _initials(name):
    # Same rule as app/services/tree_code_service.py (copied so the migration
    # keeps working even if that service changes later)
    words = re.findall(r"[A-Za-z0-9]+", name or "")
    return ("".join(word[0] for word in words).upper()[:6]) or "FARM"


def upgrade():
    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.add_column(sa.Column('code', sa.String(length=30), nullable=True))
        batch_op.add_column(
            sa.Column('next_tree_number', sa.Integer(), nullable=False, server_default=sa.text('1'))
        )
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.add_column(sa.Column('tree_number', sa.Integer(), nullable=True))

    bind = op.get_bind()
    used = set()
    for farm_id, name in bind.execute(sa.text("SELECT farm_id, name FROM farm ORDER BY farm_id")).fetchall():
        prefix, number = _initials(name), 1
        while f"{prefix}-{number:02d}" in used:
            number += 1
        code = f"{prefix}-{number:02d}"
        used.add(code)

        tree_ids = [row[0] for row in bind.execute(
            sa.text("SELECT tree_id FROM coffee_tree WHERE farm_id = :f ORDER BY tree_id"), {"f": farm_id}
        ).fetchall()]
        for position, tree_id in enumerate(tree_ids, start=1):
            bind.execute(
                sa.text("UPDATE coffee_tree SET tree_number = :n WHERE tree_id = :t"), {"n": position, "t": tree_id}
            )
        bind.execute(
            sa.text("UPDATE farm SET code = :c, next_tree_number = :n WHERE farm_id = :f"),
            {"c": code, "n": len(tree_ids) + 1, "f": farm_id},
        )

    op.create_index('ix_farm_code', 'farm', ['code'], unique=True)


def downgrade():
    op.drop_index('ix_farm_code', table_name='farm')
    with op.batch_alter_table('coffee_tree', schema=None) as batch_op:
        batch_op.drop_column('tree_number')
    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.drop_column('next_tree_number')
        batch_op.drop_column('code')
