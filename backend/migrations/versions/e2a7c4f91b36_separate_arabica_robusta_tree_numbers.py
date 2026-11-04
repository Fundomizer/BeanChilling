"""count Arabica and Robusta trees separately on each farm

Replaces farm.next_tree_number with next_arabica_number and next_robusta_number,
and renumbers the existing trees once: on each farm, Arabica trees become
1, 2, 3... and Robusta trees 1, 2, 3..., each in their old number order. So
SCP-01-T001 (Arabica), T002 (Robusta), T003 (Arabica) become SCP-01-A001,
SCP-01-R001 and SCP-01-A002. The QR tags are not affected: they carry the
internal tree id.

Revision ID: e2a7c4f91b36
Revises: b6e2f9a4c710
Create Date: 2026-11-04 14:20:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'e2a7c4f91b36'
down_revision = 'b6e2f9a4c710'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('next_arabica_number', sa.Integer(), nullable=False, server_default=sa.text('1'))
        )
        batch_op.add_column(
            sa.Column('next_robusta_number', sa.Integer(), nullable=False, server_default=sa.text('1'))
        )

    bind = op.get_bind()
    for (farm_id,) in bind.execute(sa.text("SELECT farm_id FROM farm")).fetchall():
        counts = {"arabica": 0, "robusta": 0}
        rows = bind.execute(
            sa.text(
                "SELECT tree_id, type FROM coffee_tree WHERE farm_id = :f AND tree_number IS NOT NULL "
                "ORDER BY tree_number, tree_id"
            ),
            {"f": farm_id},
        ).fetchall()
        for tree_id, coffee_type in rows:
            variety = "robusta" if coffee_type == "robusta" else "arabica"
            counts[variety] += 1
            bind.execute(
                sa.text("UPDATE coffee_tree SET tree_number = :n WHERE tree_id = :t"),
                {"n": counts[variety], "t": tree_id},
            )
        bind.execute(
            sa.text("UPDATE farm SET next_arabica_number = :a, next_robusta_number = :r WHERE farm_id = :f"),
            {"a": counts["arabica"] + 1, "r": counts["robusta"] + 1, "f": farm_id},
        )

    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.drop_column('next_tree_number')


def downgrade():
    # Back to one shared count per farm: trees numbered 1, 2, 3... in tree_id order
    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('next_tree_number', sa.Integer(), nullable=False, server_default=sa.text('1'))
        )

    bind = op.get_bind()
    for (farm_id,) in bind.execute(sa.text("SELECT farm_id FROM farm")).fetchall():
        tree_ids = [row[0] for row in bind.execute(
            sa.text("SELECT tree_id FROM coffee_tree WHERE farm_id = :f AND tree_number IS NOT NULL ORDER BY tree_id"),
            {"f": farm_id},
        ).fetchall()]
        for position, tree_id in enumerate(tree_ids, start=1):
            bind.execute(
                sa.text("UPDATE coffee_tree SET tree_number = :n WHERE tree_id = :t"), {"n": position, "t": tree_id}
            )
        bind.execute(
            sa.text("UPDATE farm SET next_tree_number = :n WHERE farm_id = :f"),
            {"n": len(tree_ids) + 1, "f": farm_id},
        )

    with op.batch_alter_table('farm', schema=None) as batch_op:
        batch_op.drop_column('next_robusta_number')
        batch_op.drop_column('next_arabica_number')
