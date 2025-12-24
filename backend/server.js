const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

// 📂 Serve uploaded files
app.use("/uploads", express.static("uploads"));

// 📦 In-memory storage (will be reset on server restart)
const users = new Map();
const assignments = new Map();
let assignmentIdCounter = 1;
let userIdCounter = 1;

// 📦 Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage });

// ✅ Authentication Routes
app.post("/api/auth/register", (req, res) => {
  const { email, password, role, name } = req.body;

  if (users.has(email)) {
    return res.status(400).json({ error: "User already exists" });
  }

  const userId = `user_${userIdCounter++}`;
  const user = { id: userId, email, password, role, name };
  users.set(email, user);

  res.json({
    user: { id: userId, email, role, name }
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password, role } = req.body;

  const user = users.get(email);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  if (user.role !== role) {
    return res.status(401).json({ error: "Role mismatch" });
  }

  res.json({
    user: { id: user.id, email: user.email, role: user.role, name: user.name }
  });
});

// 🎓 Assignment Routes

// Create assignment
app.post("/api/assignments", upload.array("files", 5), (req, res) => {
  try {
    const userEmail = req.headers["x-user-email"];
    const { title, subject, description, dueDate, teacherId, teacherEmail, studentEmails } = req.body;

    const files = req.files
      ? req.files.map(f => ({
          id: `file_${Date.now()}_${Math.random()}`,
          name: f.originalname,
          url: `/uploads/${f.filename}`,
          size: f.size
        }))
      : [];

    const assignmentId = `assignment_${assignmentIdCounter++}`;
    const assignedStudentEmails = studentEmails && studentEmails.length > 0 ? studentEmails : [userEmail];
    const assignment = {
      id: assignmentId,
      title,
      subject,
      description,
      dueDate: new Date(dueDate),
      completed: false,
      createdAt: new Date(),
      teacherId,
      teacherEmail,
      studentEmails: assignedStudentEmails,
      studentProgress: {},
      files
    };

    // Initialize student progress tracking
    assignedStudentEmails.forEach(email => {
      assignment.studentProgress[email] = { submitted: false, approved: false };
    });

    assignments.set(assignmentId, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get assignments (filter by teacher or student)
app.get("/api/assignments", (req, res) => {
  try {
    const { teacherId, studentEmail } = req.query;
    const allAssignments = Array.from(assignments.values());

    let filtered = allAssignments;
    if (teacherId) {
      filtered = allAssignments.filter(a => a.teacherId === teacherId);
    } else if (studentEmail) {
      filtered = allAssignments.filter(
        a => a.studentEmails && a.studentEmails.includes(studentEmail)
      );
    }

    res.json(filtered);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single assignment
app.get("/api/assignments/:id", (req, res) => {
  const assignment = assignments.get(req.params.id);
  if (!assignment) {
    return res.status(404).json({ error: "Assignment not found" });
  }
  res.json(assignment);
});

// Update assignment completion status
app.patch("/api/assignments/:id/complete", (req, res) => {
  try {
    const userEmail = req.headers["x-user-email"];
    const { completed } = req.body;
    const assignment = assignments.get(req.params.id);

    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    // Keep backwards-compatible: mark as submitted/completed flag for student
    if (!assignment.studentProgress) {
      assignment.studentProgress = {};
    }
    const current = assignment.studentProgress[userEmail] || {};
    current.submitted = completed;
    current.submittedAt = completed ? new Date() : undefined;
    assignment.studentProgress[userEmail] = current;

    assignments.set(req.params.id, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete assignment
app.delete("/api/assignments/:id", (req, res) => {
  try {
    if (assignments.has(req.params.id)) {
      assignments.delete(req.params.id);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Assignment not found" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add files to assignment
app.post("/api/assignments/:id/files", upload.array("files", 5), (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const newFiles = req.files.map(f => ({
      id: `file_${Date.now()}_${Math.random()}`,
      name: f.originalname,
      url: `/uploads/${f.filename}`,
      size: f.size
    }));

    if (!assignment.files) {
      assignment.files = [];
    }
    assignment.files.push(...newFiles);
    assignments.set(req.params.id, assignment);

    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Student submits files for an assignment
app.post("/api/assignments/:id/submit", upload.array("files", 10), (req, res) => {
  try {
    const userEmail = req.headers["x-user-email"];
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const submittedFiles = req.files
      ? req.files.map(f => ({
          id: `file_${Date.now()}_${Math.random()}`,
          name: f.originalname,
          url: `/uploads/${f.filename}`,
          size: f.size
        }))
      : [];

    if (!assignment.studentProgress) assignment.studentProgress = {};
    const current = assignment.studentProgress[userEmail] || {};
    current.submitted = true;
    current.submittedAt = new Date();
    current.submissionFiles = (current.submissionFiles || []).concat(submittedFiles);

    // mark completed flag for compatibility
    assignment.studentProgress[userEmail] = current;
    assignments.set(req.params.id, assignment);

    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Teacher grades / approves a student's submission and assigns marks
app.post("/api/assignments/:id/grade", (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const { email, marks, maxMarks, approved } = req.body;
    if (!email) {
      return res.status(400).json({ error: "email is required" });
    }

    if (!assignment.studentProgress) assignment.studentProgress = {};
    const current = assignment.studentProgress[email] || {};
    if (typeof approved !== 'undefined') {
      current.approved = !!approved;
      current.approvedAt = approved ? new Date() : undefined;
    }
    if (typeof marks !== 'undefined') current.marks = Number(marks);
    if (typeof maxMarks !== 'undefined') current.maxMarks = Number(maxMarks);

    assignment.studentProgress[email] = current;
    assignments.set(req.params.id, assignment);

    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add students to assignment (teacher endpoint)
app.post("/api/assignments/:id/add-students", (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const { studentEmails } = req.body;
    if (!Array.isArray(studentEmails)) {
      return res.status(400).json({ error: "studentEmails must be an array" });
    }

    if (!assignment.studentEmails) {
      assignment.studentEmails = [];
    }
    if (!assignment.studentProgress) {
      assignment.studentProgress = {};
    }

    // Add new students (avoid duplicates)
    studentEmails.forEach(email => {
      if (!assignment.studentEmails.includes(email)) {
        assignment.studentEmails.push(email);
        assignment.studentProgress[email] = { completed: false, approved: false };
      }
    });

    assignments.set(req.params.id, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove student from assignment (teacher endpoint)
app.post("/api/assignments/:id/remove-student", (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const { email } = req.body;
    if (assignment.studentEmails && assignment.studentProgress) {
      assignment.studentEmails = assignment.studentEmails.filter(e => e !== email);
      delete assignment.studentProgress[email];
    }

    assignments.set(req.params.id, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Set teacher email for student's assignment
app.post("/api/assignments/:id/set-teacher", (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const { teacherEmail } = req.body;
    assignment.teacherEmail = teacherEmail;

    // If teacher user exists, link by id so teacher will see the assignment
    const teacherUser = users.get(teacherEmail);
    if (teacherUser && teacherUser.role === 'teacher') {
      assignment.teacherId = teacherUser.id;
    }

    assignments.set(req.params.id, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Approve student's assignment (teacher endpoint)
app.post("/api/assignments/:id/approve", (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const { studentEmails } = req.body; // Can be single email or array of emails
    const emailsToApprove = Array.isArray(studentEmails) ? studentEmails : [studentEmails];

    if (!assignment.studentProgress) {
      assignment.studentProgress = {};
    }

    emailsToApprove.forEach(email => {
      if (assignment.studentProgress[email]) {
        assignment.studentProgress[email].approved = true;
        assignment.studentProgress[email].approvedAt = new Date();
      }
    });

    assignments.set(req.params.id, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reject student's assignment (teacher endpoint)
app.post("/api/assignments/:id/reject", (req, res) => {
  try {
    const assignment = assignments.get(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const { studentEmails } = req.body;
    const emailsToReject = Array.isArray(studentEmails) ? studentEmails : [studentEmails];

    if (!assignment.studentProgress) {
      assignment.studentProgress = {};
    }

    emailsToReject.forEach(email => {
      if (assignment.studentProgress[email]) {
        assignment.studentProgress[email].approved = false;
        assignment.studentProgress[email].approvedAt = undefined;
      }
    });

    assignments.set(req.params.id, assignment);
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete file
app.delete("/api/files", (req, res) => {
  try {
    const { path: filePath } = req.body;
    fs.unlink(`.${filePath}`, (err) => {
      if (err) {
        return res.status(500).json({ success: false });
      }
      res.json({ success: true });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/", (req, res) => {
  res.send("TrackIt Backend is running 🚀");
});

app.listen(5000, () => {
  console.log("✅ Backend running on http://localhost:5000");
});
