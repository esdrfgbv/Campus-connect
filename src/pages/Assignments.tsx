import { useState, useMemo } from 'react';
import { useAssignments } from '@/hooks/useAssignments';
import { AssignmentCard } from '@/components/AssignmentCard';
import { AddAssignmentDialog } from '@/components/AddAssignmentDialog';
import { FilterTabs, FilterType } from '@/components/FilterTabs';
import { EmptyState } from '@/components/EmptyState';

export default function Assignments() {
  const { 
    assignments, 
    addAssignment, 
    updateAssignment,
    toggleComplete, 
    deleteAssignment,
    addFileToAssignment,
    removeFileFromAssignment,
  } = useAssignments();
  const [filter, setFilter] = useState<FilterType>('all');

  const counts = useMemo(
    () => ({
      all: assignments.length,
      pending: assignments.filter((a) => !a.completed).length,
      completed: assignments.filter((a) => a.completed).length,
    }),
    [assignments]
  );

  const filteredAssignments = useMemo(() => {
    const filtered = assignments.filter((a) => {
      if (filter === 'pending') return !a.completed;
      if (filter === 'completed') return a.completed;
      return true;
    });

    return filtered.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.dueDate.getTime() - b.dueDate.getTime();
    });
  }, [assignments, filter]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background">
      <div className="container py-8 md:py-12">
        {/* Header */}
        <header className="mb-8 animate-fade-in">
          <h1 className="text-2xl font-semibold text-foreground">Your Assignments</h1>
          <p className="mt-1 text-muted-foreground">
            Track your homework and never miss a deadline.
          </p>
        </header>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <FilterTabs
            activeFilter={filter}
            onFilterChange={setFilter}
            counts={counts}
          />
          <AddAssignmentDialog onAdd={addAssignment} />
        </div>

        {/* Assignment List */}
        {filteredAssignments.length === 0 ? (
          <EmptyState filter={filter} />
        ) : (
          <div className="space-y-3">
            {filteredAssignments.map((assignment, index) => (
              <div
                key={assignment.id}
                className="animate-slide-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <AssignmentCard
                  assignment={assignment}
                  onToggleComplete={toggleComplete}
                  onDelete={deleteAssignment}
                  onUpdate={updateAssignment}
                  onAddFile={addFileToAssignment}
                  onRemoveFile={removeFileFromAssignment}
                />
              </div>
            ))}
          </div>
        )}

        {/* Stats Footer */}
        {assignments.length > 0 && (
          <footer className="mt-10 pt-6 border-t text-center text-sm text-muted-foreground">
            {counts.pending === 0 ? (
              <span>🎉 All assignments completed!</span>
            ) : (
              <span>
                {counts.pending} pending · {counts.completed} completed
              </span>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
