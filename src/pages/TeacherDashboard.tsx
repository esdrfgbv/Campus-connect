import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Assignment } from '@/types/assignment';
import { Plus, Trash2, Users, CheckCircle2, Clock, X, Check } from 'lucide-react';

const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [studentEmails, setStudentEmails] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    description: '',
    dueDate: '',
  });
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [showAddStudents, setShowAddStudents] = useState(false);
  const [newStudentEmails, setNewStudentEmails] = useState('');
  const [showGradeDialog, setShowGradeDialog] = useState(false);
  const [gradeAssignment, setGradeAssignment] = useState<Assignment | null>(null);
  const [gradeEmail, setGradeEmail] = useState('');
  const [gradeMarks, setGradeMarks] = useState<number | undefined>(undefined);
  const [gradeMaxMarks, setGradeMaxMarks] = useState<number | undefined>(undefined);

  // Load teacher's assignments on mount
  useEffect(() => {
    if (user) {
      fetchAssignments();
    }
  }, [user]);

  const fetchAssignments = async () => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments?teacherId=${user?.id}`,
        {
          headers: { 'X-User-Email': user?.email || '' },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setAssignments(data);
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.subject || !formData.dueDate) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      const studentEmailList = studentEmails
        .split(',')
        .map(email => email.trim())
        .filter(email => email);

      const response = await fetch('http://localhost:5000/api/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Email': user?.email || '',
        },
        body: JSON.stringify({
          ...formData,
          dueDate: new Date(formData.dueDate),
          teacherId: user?.id,
          teacherEmail: user?.email,
          studentEmails: studentEmailList,
        }),
      });

      if (response.ok) {
        toast.success('Assignment created' + (studentEmailList.length > 0 ? ' and shared with students' : ''));
        setFormData({ title: '', subject: '', description: '', dueDate: '' });
        setStudentEmails('');
        setIsOpen(false);
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error creating assignment');
      console.error(error);
    }
  };

  const handleAddStudents = async () => {
    if (!selectedAssignment || !newStudentEmails.trim()) {
      toast.error('Please enter at least one email');
      return;
    }

    try {
      const emailList = newStudentEmails
        .split(',')
        .map(email => email.trim())
        .filter(email => email);

      const response = await fetch(
        `http://localhost:5000/api/assignments/${selectedAssignment.id}/add-students`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({ studentEmails: emailList }),
        }
      );

      if (response.ok) {
        toast.success(`Added ${emailList.length} student(s)`);
        setNewStudentEmails('');
        setShowAddStudents(false);
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error adding students');
      console.error(error);
    }
  };

  const handleRemoveStudent = async (assignmentId: string, email: string) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments/${assignmentId}/remove-student`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({ email }),
        }
      );

      if (response.ok) {
        toast.success('Student removed');
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error removing student');
    }
  };

  const handleApproveStudent = async (assignmentId: string, email: string) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments/${assignmentId}/approve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({ studentEmails: [email] }),
        }
      );

      if (response.ok) {
        toast.success('Assignment approved for student');
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error approving assignment');
    }
  };

  const handleRejectStudent = async (assignmentId: string, email: string) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments/${assignmentId}/reject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({ studentEmails: [email] }),
        }
      );

      if (response.ok) {
        toast.success('Assignment rejected');
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error rejecting assignment');
    }
  };

  const handleApproveAll = async (assignmentId: string) => {
    const assignment = assignments.find(a => a.id === assignmentId);
    if (!assignment?.studentEmails) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments/${assignmentId}/approve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({ studentEmails: assignment.studentEmails }),
        }
      );

      if (response.ok) {
        toast.success('All assignments approved');
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error approving all assignments');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!window.confirm('Delete this assignment?')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/assignments/${id}`, {
        method: 'DELETE',
        headers: { 'X-User-Email': user?.email || '' },
      });

      if (response.ok) {
        toast.success('Assignment deleted');
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error deleting assignment');
    }
  };

  const handleSubmitGrade = async () => {
    if (!gradeAssignment || !gradeEmail) {
      toast.error('Missing assignment or student');
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments/${gradeAssignment.id}/grade`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({
            email: gradeEmail,
            marks: gradeMarks,
            maxMarks: gradeMaxMarks,
            approved: true,
          }),
        }
      );

      if (response.ok) {
        toast.success('Graded and approved');
        setShowGradeDialog(false);
        setGradeAssignment(null);
        setGradeEmail('');
        setGradeMarks(undefined);
        setGradeMaxMarks(undefined);
        fetchAssignments();
      } else {
        toast.error('Failed to grade');
      }
    } catch (error) {
      toast.error('Error grading submission');
      console.error(error);
    }
  };

  const getCompletionStats = (assignment: Assignment) => {
    if (!assignment.studentEmails || assignment.studentEmails.length === 0) {
      return { total: 0, completed: 0, approved: 0 };
    }
    const completed = Object.values(assignment.studentProgress || {}).filter(p => p.submitted).length;
    const approved = Object.values(assignment.studentProgress || {}).filter(p => p.approved).length;
    return {
      total: assignment.studentEmails.length,
      completed,
      approved,
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900">Teacher Dashboard</h1>
          <p className="text-slate-600 mt-2">Welcome, {user?.name}!</p>
        </div>

        {/* Create Assignment Button */}
        <div className="mb-8">
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="gap-2">
                <Plus className="w-4 h-4" />
                Create Assignment
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Assignment</DialogTitle>
                <DialogDescription>
                  Fill in the details. You can add students now or later.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateAssignment} className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Title *</label>
                  <Input
                    placeholder="e.g., Math Chapter 5 Homework"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Subject *</label>
                  <Input
                    placeholder="e.g., Mathematics"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <textarea
                    placeholder="Add any notes or instructions"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full p-2 border rounded-md text-sm"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Due Date *</label>
                  <Input
                    type="datetime-local"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Student Emails (comma-separated, optional)</label>
                  <Input
                    placeholder="student1@example.com, student2@example.com"
                    value={studentEmails}
                    onChange={(e) => setStudentEmails(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full">
                  Create Assignment
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Assignments Grid */}
        {assignments.length === 0 ? (
          <Card className="border-2 border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-slate-500">No assignments yet. Create one to get started!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {assignments.map((assignment) => {
              const stats = getCompletionStats(assignment);
              return (
                <Card key={assignment.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>{assignment.title}</CardTitle>
                        <CardDescription>{assignment.subject}</CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteAssignment(assignment.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {assignment.description && (
                      <p className="text-sm text-slate-600">{assignment.description}</p>
                    )}

                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <span>
                        Due: {new Date(assignment.dueDate).toLocaleDateString()} at{' '}
                        {new Date(assignment.dueDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {/* Student Management */}
                    <div className="pt-4 border-t">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-600" />
                          <span className="text-sm font-medium">
                            Students: {stats.total} | Completed: {stats.completed} | Approved: {stats.approved}
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedAssignment(assignment);
                            setShowAddStudents(true);
                          }}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Students
                        </Button>
                      </div>

                      {stats.total > 0 && (
                        <div className="space-y-2 bg-slate-50 p-3 rounded-lg">
                          {assignment.studentEmails?.map((email) => {
                            const progress = assignment.studentProgress?.[email];
                            const isSubmitted = progress?.submitted || false;
                            const isApproved = progress?.approved || false;

                            return (
                              <div key={email} className="space-y-2">
                                <div className="flex items-center justify-between text-xs gap-2">
                                  <span className="truncate flex-1">{email}</span>
                                  <div className="flex items-center gap-1">
                                  
                                  </div>
                                </div>
                                <div className="text-xs text-slate-600">
                                  {progress?.submissionFiles && progress.submissionFiles.length > 0 && (
                                    <div className="space-y-1">
                                      <div className="text-[11px] font-medium">Submitted Files:</div>
                                      {progress.submissionFiles.map((f: any) => (
                                        <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline mr-2 text-[11px] block">{f.name}</a>
                                      ))}
                                    </div>
                                  )}
                                  {typeof progress?.marks !== 'undefined' && (
                                    <div className="text-[12px]">Marks: <span className="font-medium">{progress.marks}</span> / <span className="text-slate-500">{progress.maxMarks ?? '—'}</span></div>
                                  )}
                                </div>
                                <div className="flex items-center gap-1">
                                  {isSubmitted && !isApproved && (
                                    <span className="text-orange-600 font-medium">📋 Submitted</span>
                                  )}
                                  {isApproved && (
                                    <span className="text-green-600 font-medium">✅ Approved</span>
                                  )}
                                  {!isSubmitted && !isApproved && (
                                    <span className="text-yellow-600">⏳ Pending</span>
                                  )}
                                  {isSubmitted && !isApproved && (
                                    <>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 ml-1"
                                        onClick={() => handleApproveStudent(assignment.id, email)}
                                        title="Quick Approve"
                                      >
                                        <Check className="w-3 h-3 text-green-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 ml-1"
                                        onClick={() => {
                                          setGradeAssignment(assignment);
                                          setGradeEmail(email);
                                          setGradeMarks(undefined);
                                          setGradeMaxMarks(undefined);
                                          setShowGradeDialog(true);
                                        }}
                                        title="Grade"
                                      >
                                        <CheckCircle2 className="w-3 h-3 text-blue-600" />
                                      </Button>
                                    </>
                                  )}
                                  {isApproved && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 ml-1"
                                      onClick={() => handleRejectStudent(assignment.id, email)}
                                      title="Reject"
                                    >
                                      <X className="w-3 h-3 text-red-600" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 ml-1"
                                    onClick={() => handleRemoveStudent(assignment.id, email)}
                                    title="Remove"
                                  >
                                    <X className="w-3 h-3 text-slate-400 hover:text-red-600" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {stats.total > 0 && stats.completed > 0 && stats.completed < stats.total && (
                        <Button
                          size="sm"
                          className="w-full mt-3"
                          onClick={() => handleApproveAll(assignment.id)}
                        >
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Approve All
                        </Button>
                      )}
                    </div>

                    {/* Files */}
                    {assignment.files && assignment.files.length > 0 && (
                      <div className="pt-4 border-t">
                        <h4 className="text-xs font-semibold mb-2">Files</h4>
                        <div className="space-y-1">
                          {assignment.files.map((file) => (
                            <a
                              key={file.id}
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:underline truncate block"
                            >
                              {file.name}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Add Students Dialog */}
        <Dialog open={showAddStudents} onOpenChange={setShowAddStudents}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Students to Assignment</DialogTitle>
              <DialogDescription>
                Enter student emails separated by commas
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="student1@example.com, student2@example.com"
                value={newStudentEmails}
                onChange={(e) => setNewStudentEmails(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowAddStudents(false);
                    setNewStudentEmails('');
                  }}
                >
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleAddStudents}>
                  Add Students
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Grade Dialog */}
        <Dialog open={showGradeDialog} onOpenChange={setShowGradeDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Grade Submission</DialogTitle>
              <DialogDescription>Assign marks for the student's submission</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm">Student</label>
                <Input value={gradeEmail} onChange={(e) => setGradeEmail(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-sm">Marks</label>
                  <Input type="number" value={gradeMarks ?? ''} onChange={(e) => setGradeMarks(e.target.value ? Number(e.target.value) : undefined)} />
                </div>
                <div className="flex-1">
                  <label className="text-sm">Max Marks</label>
                  <Input type="number" value={gradeMaxMarks ?? ''} onChange={(e) => setGradeMaxMarks(e.target.value ? Number(e.target.value) : undefined)} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowGradeDialog(false)}>Cancel</Button>
                <Button className="flex-1" onClick={handleSubmitGrade}>Submit Grade</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default TeacherDashboard;
