import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Assignment } from '@/types/assignment';
import { Plus, Trash2, Download, Check, FileText, Edit2, AlertTriangle } from 'lucide-react';

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [teacherEmail, setTeacherEmail] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    description: '',
    dueDate: '',
  });
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [submitFiles, setSubmitFiles] = useState<FileList | null>(null);
  const [submittingAssignment, setSubmittingAssignment] = useState<Assignment | null>(null);
  const [showEditTeacher, setShowEditTeacher] = useState(false);
  const [editTeacherEmail, setEditTeacherEmail] = useState('');

  // Load student's assignments on mount
  useEffect(() => {
    if (user) {
      fetchAssignments();
    }
  }, [user]);

  const fetchAssignments = async () => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments?studentEmail=${user?.email}`,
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
      const response = await fetch('http://localhost:5000/api/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Email': user?.email || '',
        },
        body: JSON.stringify({
          ...formData,
          dueDate: new Date(formData.dueDate),
          completed: false,
          createdAt: new Date(),
          studentEmails: [user?.email],
          teacherEmail: teacherEmail || undefined,
        }),
      });

      if (response.ok) {
        toast.success(
          teacherEmail
            ? `Assignment created and shared with ${teacherEmail}`
            : 'Assignment created'
        );
        setFormData({ title: '', subject: '', description: '', dueDate: '' });
        setTeacherEmail('');
        setIsOpen(false);
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error creating assignment');
      console.error(error);
    }
  };

  const handleSetTeacher = async () => {
    if (!editingAssignment || !editTeacherEmail.trim()) {
      toast.error('Please enter a teacher email');
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/assignments/${editingAssignment.id}/set-teacher`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': user?.email || '',
          },
          body: JSON.stringify({ teacherEmail: editTeacherEmail }),
        }
      );

      if (response.ok) {
        toast.success(`Shared with ${editTeacherEmail}`);
        setEditTeacherEmail('');
        setShowEditTeacher(false);
        setEditingAssignment(null);
        fetchAssignments();
      }
    } catch (error) {
      toast.error('Error setting teacher');
      console.error(error);
    }
  };

  const handleOpenSubmit = (assignment: Assignment) => {
    setSubmittingAssignment(assignment);
    setSubmitFiles(null);
    setShowSubmitDialog(true);
  };

  const handleSubmitAssignment = async () => {
    if (!submittingAssignment) return;
    if (!submitFiles || submitFiles.length === 0) {
      toast.error('Please select files to submit');
      return;
    }

    try {
      const form = new FormData();
      for (let i = 0; i < submitFiles.length; i++) {
        form.append('files', submitFiles[i]);
      }

      const response = await fetch(
        `http://localhost:5000/api/assignments/${submittingAssignment.id}/submit`,
        {
          method: 'POST',
          headers: {
            'X-User-Email': user?.email || '',
          },
          body: form,
        }
      );

      if (response.ok) {
        toast.success('Files submitted');
        setShowSubmitDialog(false);
        setSubmittingAssignment(null);
        fetchAssignments();
      } else {
        toast.error('Submission failed');
      }
    } catch (error) {
      toast.error('Error submitting files');
      console.error(error);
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

  const isOutdated = (dueDate: Date) => {
    return new Date(dueDate) < new Date() && dueDate;
  };

  const filteredAssignments = assignments.filter((a) => {
    const prog = a.studentProgress?.[user?.email || ''];
    const isSubmitted = prog?.submitted || false;
    if (filter === 'pending') return !isSubmitted;
    if (filter === 'completed') return isSubmitted;
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900">My Assignments</h1>
          <p className="text-slate-600 mt-2">Welcome, {user?.name}!</p>
        </div>

        {/* Create & Filter Section */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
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
                  Track your assignments. Optionally share with your teacher.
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
                    placeholder="Add any notes"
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
                  <label className="text-sm font-medium">Teacher Email (optional)</label>
                  <Input
                    type="email"
                    placeholder="teacher@example.com"
                    value={teacherEmail}
                    onChange={(e) => setTeacherEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full">
                  Create
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Filter Buttons */}
          <div className="flex gap-2">
            {(['all', 'pending', 'completed'] as const).map((f) => (
              <Button
                key={f}
                variant={filter === f ? 'default' : 'outline'}
                onClick={() => setFilter(f)}
                className="capitalize"
              >
                {f}
              </Button>
            ))}
          </div>
        </div>

        {/* Assignments Grid */}
        {filteredAssignments.length === 0 ? (
          <Card className="border-2 border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-slate-500">
                {assignments.length === 0
                  ? 'No assignments yet. Create one or wait for your teacher to assign one!'
                  : 'No assignments match your filter.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAssignments.map((assignment) => {
              const progress = assignment.studentProgress?.[user?.email || ''] || {};
              const isSubmitted = progress.submitted || false;
              const isApproved = progress.approved || false;
              const dueDate = new Date(assignment.dueDate);
              const outdated = isOutdated(assignment.dueDate) && !isSubmitted;

              return (
                <Card
                  key={assignment.id}
                  className={`hover:shadow-lg transition-all ${
                    isApproved ? 'opacity-75 border-green-200 bg-green-50' : ''
                  } ${outdated ? 'border-red-200 bg-red-50' : ''}`}
                >
                  <CardHeader>
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1">
                        <CardTitle className={isSubmitted && !isApproved ? '' : ''}>
                            {assignment.title}
                          </CardTitle>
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

                    {/* Status Badges */}
                    <div className="flex gap-2 flex-wrap">
                      {isApproved && (
                        <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          ✅ Approved
                        </div>
                      )}
                      {isSubmitted && !isApproved && (
                        <div className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          📋 Submitted
                        </div>
                      )}
                      {outdated && (
                        <div className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Outdated
                        </div>
                      )}
                    </div>

                    {assignment.teacherEmail && (
                      <div className="text-xs text-slate-500">
                        From: <span className="font-medium">{assignment.teacherEmail}</span>
                      </div>
                    )}

                    <div className={`text-sm font-medium ${outdated ? 'text-red-600' : ''}`}>
                      Due: {dueDate.toLocaleDateString()} at{' '}
                      {dueDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {outdated && ' (OVERDUE)'}
                    </div>

                    {/* Files */}
                    {assignment.files && assignment.files.length > 0 && (
                      <div className="pt-4 border-t space-y-2">
                        <h4 className="text-xs font-semibold flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          Files
                        </h4>
                        <div className="space-y-1">
                          {assignment.files.map((file) => (
                            <a
                              key={file.id}
                              href={file.url}
                              download
                              className="text-xs text-blue-600 hover:underline truncate flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              {file.name}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Student Submission Files & Marks */}
                    {progress?.submissionFiles && progress.submissionFiles.length > 0 && (
                      <div className="pt-4 border-t space-y-2">
                        <h4 className="text-xs font-semibold flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          Your Submission
                        </h4>
                        <div className="space-y-1">
                          {progress.submissionFiles.map((file) => (
                            <a key={file.id} href={file.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline truncate flex items-center gap-1">
                              <Download className="w-3 h-3" />
                              {file.name}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {typeof progress?.marks !== 'undefined' && (
                      <div className="pt-2 text-sm font-medium">
                        Marks: <span className="font-semibold">{progress.marks}</span> / <span className="text-slate-500">{progress.maxMarks ?? '—'}</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      {!isSubmitted ? (
                        <Button
                          onClick={() => handleOpenSubmit(assignment)}
                          variant="default"
                          className="flex-1 gap-2 text-xs"
                        >
                          <FileText className="w-3 h-3" />
                          Submit
                        </Button>
                      ) : (
                        <Button variant="outline" className="flex-1 gap-2 text-xs" disabled>
                          <FileText className="w-3 h-3" />
                          Submitted
                        </Button>
                      )}

                      {!assignment.teacherEmail && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingAssignment(assignment);
                            setEditTeacherEmail('');
                            setShowEditTeacher(true);
                          }}
                          className="gap-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          Add Teacher
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Edit Teacher Dialog */}
        <Dialog open={showEditTeacher} onOpenChange={setShowEditTeacher}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Share with Teacher</DialogTitle>
              <DialogDescription>
                Enter your teacher's email to share this assignment
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                type="email"
                placeholder="teacher@example.com"
                value={editTeacherEmail}
                onChange={(e) => setEditTeacherEmail(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowEditTeacher(false);
                    setEditTeacherEmail('');
                    setEditingAssignment(null);
                  }}
                >
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSetTeacher}>
                  Share
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Submit Dialog */}
        <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Submit Assignment</DialogTitle>
              <DialogDescription>Select files to submit for this assignment.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <input
                type="file"
                multiple
                onChange={(e) => setSubmitFiles(e.target.files)}
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowSubmitDialog(false);
                    setSubmitFiles(null);
                    setSubmittingAssignment(null);
                  }}
                >
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSubmitAssignment}>
                  Submit
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default StudentDashboard;
