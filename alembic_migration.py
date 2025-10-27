#!/usr/bin/env python3
"""
Alembic migration script for adding class management tables
Run this after setting up Alembic if you prefer using migrations
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = 'add_class_management'
down_revision = 'initial'
branch_labels = None
depends_on = None

def upgrade():
    """Add class management tables."""
    
    # Create classes table
    op.create_table('classes',
        sa.Column('class_id', sa.Integer(), nullable=False),
        sa.Column('class_name', sa.String(length=100), nullable=False),
        sa.Column('class_code', sa.String(length=20), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('subject', sa.String(length=100), nullable=True),
        sa.Column('grade_level', sa.String(length=20), nullable=True),
        sa.Column('created_by', sa.Integer(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['created_by'], ['users.user_id'], ),
        sa.PrimaryKeyConstraint('class_id')
    )
    op.create_index(op.f('ix_classes_class_id'), 'classes', ['class_id'], unique=False)
    op.create_index(op.f('ix_classes_class_code'), 'classes', ['class_code'], unique=True)
    
    # Create class_teachers table
    op.create_table('class_teachers',
        sa.Column('class_teacher_id', sa.Integer(), nullable=False),
        sa.Column('class_id', sa.Integer(), nullable=False),
        sa.Column('teacher_id', sa.Integer(), nullable=False),
        sa.Column('is_primary', sa.Boolean(), nullable=True),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['class_id'], ['classes.class_id'], ),
        sa.ForeignKeyConstraint(['teacher_id'], ['users.user_id'], ),
        sa.PrimaryKeyConstraint('class_teacher_id')
    )
    op.create_index(op.f('ix_class_teachers_class_teacher_id'), 'class_teachers', ['class_teacher_id'], unique=False)
    
    # Create class_students table
    op.create_table('class_students',
        sa.Column('class_student_id', sa.Integer(), nullable=False),
        sa.Column('class_id', sa.Integer(), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.Column('enrolled_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.ForeignKeyConstraint(['class_id'], ['classes.class_id'], ),
        sa.ForeignKeyConstraint(['student_id'], ['users.user_id'], ),
        sa.PrimaryKeyConstraint('class_student_id')
    )
    op.create_index(op.f('ix_class_students_class_student_id'), 'class_students', ['class_student_id'], unique=False)

def downgrade():
    """Remove class management tables."""
    op.drop_index(op.f('ix_class_students_class_student_id'), table_name='class_students')
    op.drop_table('class_students')
    op.drop_index(op.f('ix_class_teachers_class_teacher_id'), table_name='class_teachers')
    op.drop_table('class_teachers')
    op.drop_index(op.f('ix_classes_class_code'), table_name='classes')
    op.drop_index(op.f('ix_classes_class_id'), table_name='classes')
    op.drop_table('classes')
