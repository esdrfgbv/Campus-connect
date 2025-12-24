import { ClipboardList, CheckCircle2, Clock } from 'lucide-react';
import { FilterType } from './FilterTabs';

interface EmptyStateProps {
  filter: FilterType;
}

export function EmptyState({ filter }: EmptyStateProps) {
  const states = {
    all: {
      icon: ClipboardList,
      title: 'No assignments yet',
      description: 'Add your first assignment to get started tracking your work.',
    },
    pending: {
      icon: Clock,
      title: 'All caught up!',
      description: "You've completed all your assignments. Great job!",
    },
    completed: {
      icon: CheckCircle2,
      title: 'No completed assignments',
      description: 'Complete an assignment to see it here.',
    },
  };

  const { icon: Icon, title, description } = states[filter];

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm">{description}</p>
    </div>
  );
}
