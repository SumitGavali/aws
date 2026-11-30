"""add civicpulse sla_deadline, team skills/ward, widen category

Revision ID: 0008_civicpulse
Revises: 0007_announcements
Create Date: 2026-11-30 18:55:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '0008_civicpulse'
down_revision = '0007_announcements'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('incidents') as batch_op:
        batch_op.add_column(sa.Column('sla_deadline', sa.DateTime(timezone=True), nullable=True))
        batch_op.alter_column(
            'category',
            existing_type=sa.String(length=50),
            type_=sa.String(length=50),
            existing_nullable=False,
        )

    with op.batch_alter_table('response_teams') as batch_op:
        batch_op.add_column(sa.Column('skills', sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column('ward', sa.String(length=120), nullable=True))


def downgrade():
    with op.batch_alter_table('response_teams') as batch_op:
        batch_op.drop_column('ward')
        batch_op.drop_column('skills')

    with op.batch_alter_table('incidents') as batch_op:
        batch_op.drop_column('sla_deadline')
