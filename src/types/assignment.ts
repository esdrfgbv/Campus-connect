export interface AssignmentFile {
  id: string;
  name: string;
  url: string;
  size: number;
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  description?: string;
  dueDate: Date;
  completed: boolean;
  createdAt: Date;
  files?: AssignmentFile[];
  teacherId?: string;
  teacherEmail?: string;
  studentEmails?: string[];
  studentProgress?: {
    [email: string]: {
      // whether student clicked submit
      submitted?: boolean;
      submittedAt?: Date;
      // files student uploaded for submission
      submissionFiles?: AssignmentFile[];
      // whether teacher approved / graded
      approved?: boolean;
      approvedAt?: Date;
      // marks awarded by teacher
      marks?: number;
      maxMarks?: number;
    };
  };
}
