import { format, isToday, isTomorrow, isPast, differenceInDays } from 'date-fns';
import { Check, Calendar, BookOpen, Trash2 } from 'lucide-react';
import { Assignment, AssignmentFile } from '@/types/assignment';
import { cn } from '@/lib/utils';
import { EditAssignmentDialog } from './EditAssignmentDialog';
import { FileManager } from './FileManager';

interface AssignmentCardProps {
  assignment: Assignment;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: { title: string; subject: string; dueDate: Date; description?: string }) => void;
  onAddFile: (assignmentId: string, file: AssignmentFile) => void;
  onRemoveFile: (assignmentId: string, fileId: string) => void;
}

function getDueDateLabel(date: Date, completed: boolean): { label: string; urgent: boolean } {
  if (completed) return { label: 'Completed', urgent: false };
  if (isToday(date)) return { label: 'Due Today', urgent: true };
  if (isTomorrow(date)) return { label: 'Due Tomorrow', urgent: true };
  if (isPast(date)) return { label: 'Overdue', urgent: true };
  
  const daysUntil = differenceInDays(date, new Date());
  if (daysUntil <= 3) return { label: `${daysUntil} days left`, urgent: true };
  return { label: format(date, 'MMM d, yyyy'), urgent: false };
}

export function AssignmentCard({ 
  assignment, 
  onToggleComplete, 
  onDelete, 
  onUpdate,
  onAddFile,
  onRemoveFile 
}: AssignmentCardProps) {
  const { label, urgent } = getDueDateLabel(assignment.dueDate, assignment.completed);
  const isOverdue = isPast(assignment.dueDate) && !assignment.completed;

  return (
    <div
      className={cn(
        'group relative bg-card rounded-xl border p-5 shadow-card transition-all duration-200 hover:shadow-card-hover',
        assignment.completed && 'opacity-60'
      )}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={() => onToggleComplete(assignment.id)}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200',
            assignment.completed
              ? 'border-success bg-success text-success-foreground animate-check'
              : 'border-muted-foreground/30 hover:border-primary hover:bg-accent'
          )}
        >
          {assignment.completed && <Check className="h-3 w-3" />}
        </button>

        <div className="flex-1 min-w-0">
          <h3
            className={cn(
              'font-medium text-foreground leading-tight',
              assignment.completed && 'line-through text-muted-foreground'
            )}
          >
            {assignment.title}
          </h3>

          {assignment.description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
              {assignment.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5" />
              {assignment.subject}
            </span>

            <span
              className={cn(
                'inline-flex items-center gap-1.5',
                isOverdue
                  ? 'text-destructive font-medium'
                  : urgent && !assignment.completed
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground'
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              {label}
            </span>
          </div>

          <FileManager
            files={assignment.files || []}
            assignmentId={assignment.id}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
        </div>

        <div className="flex items-center gap-1">
          <EditAssignmentDialog assignment={assignment} onSave={onUpdate} />
          <button
            onClick={() => onDelete(assignment.id)}
            className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200"
            aria-label="Delete assignment"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
