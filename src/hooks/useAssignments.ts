import { useState, useEffect } from 'react';
import { Assignment, AssignmentFile } from '@/types/assignment';

const STORAGE_KEY = 'assignments';

const mockAssignments: Assignment[] = [
  {
    id: '1',
    title: 'Linear Algebra Problem Set',
    subject: 'Mathematics',
    description: 'Complete exercises 1-15 from Chapter 3',
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    completed: false,
    createdAt: new Date(),
    files: [],
  },
  {
    id: '2',
    title: 'Essay on Climate Change',
    subject: 'Environmental Science',
    description: 'Write a 1500-word essay on the impacts of climate change',
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    completed: false,
    createdAt: new Date(),
    files: [],
  },
  {
    id: '3',
    title: 'React Components Project',
    subject: 'Computer Science',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    completed: false,
    createdAt: new Date(),
    files: [],
  },
  {
    id: '4',
    title: 'Literature Review',
    subject: 'English',
    description: 'Review of Shakespeare\'s Hamlet',
    dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    completed: true,
    createdAt: new Date(),
    files: [],
  },
];

export function useAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      setAssignments(
        parsed.map((a: any) => ({
          ...a,
          dueDate: new Date(a.dueDate),
          createdAt: new Date(a.createdAt),
          files: a.files || [],
        }))
      );
    } else {
      setAssignments(mockAssignments);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mockAssignments));
    }
  }, []);

  const saveAssignments = (newAssignments: Assignment[]) => {
    setAssignments(newAssignments);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newAssignments));
  };

  const addAssignment = (assignment: Omit<Assignment, 'id' | 'completed' | 'createdAt' | 'files'>) => {
    const newAssignment: Assignment = {
      ...assignment,
      id: crypto.randomUUID(),
      completed: false,
      createdAt: new Date(),
      files: [],
    };
    saveAssignments([...assignments, newAssignment]);
  };

  const updateAssignment = (id: string, updates: Partial<Omit<Assignment, 'id' | 'createdAt'>>) => {
    saveAssignments(
      assignments.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      )
    );
  };

  const toggleComplete = (id: string) => {
    saveAssignments(
      assignments.map((a) =>
        a.id === id ? { ...a, completed: !a.completed } : a
      )
    );
  };

  const deleteAssignment = (id: string) => {
    saveAssignments(assignments.filter((a) => a.id !== id));
  };

  const addFileToAssignment = (assignmentId: string, file: AssignmentFile) => {
    saveAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, files: [...(a.files || []), file] }
          : a
      )
    );
  };

  const removeFileFromAssignment = (assignmentId: string, fileId: string) => {
    saveAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, files: (a.files || []).filter((f) => f.id !== fileId) }
          : a
      )
    );
  };

  return {
    assignments,
    addAssignment,
    updateAssignment,
    toggleComplete,
    deleteAssignment,
    addFileToAssignment,
    removeFileFromAssignment,
  };
}
