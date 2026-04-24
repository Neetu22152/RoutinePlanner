const express = require('express');
const session = require('express-session');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const port = 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session setup
app.use(
  session({
    secret: 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 300000 }
  })
);

// ✅ CORRECT DATABASE PATH (YOUR FOLDER)
const db = new sqlite3.Database(
  path.join(__dirname, 'database.db'),
  (err) => {
    if (err) {
      console.error("❌ Database connection failed:", err.message);
    } else {
      console.log("✅ Database connected successfully");

      // Create tables if not exist
      db.run(`CREATE TABLE IF NOT EXISTS teachers (
        teacherId TEXT,
        teacherName TEXT,
        subject TEXT,
        startTime TEXT,
        endTime TEXT
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS class (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        totalClasses INTEGER,
        classDuration INTEGER,
        startTime TEXT,
        endTime TEXT,
        includeBreaks INTEGER,
        breakDuration INTEGER,
        breakAfter INTEGER
      )`);
    }
  }
);

// Serve static files
app.use(express.static(path.join(__dirname, 'views')));

// Pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'Login.html'));
});

app.get('/staff-register', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'StaffRegister.html'));
});

// ---------------------- STAFF REGISTER ----------------------
app.post('/staff-register', (req, res) => {
  const teacherData = req.body;

  if (
    !teacherData.teacherName ||
    !teacherData.teacherId ||
    !teacherData.subject ||
    !teacherData.startTime ||
    !teacherData.endTime
  ) {
    return res.status(400).json({ message: 'Please fill in all required fields.' });
  }

  const insertTeacher = `
    INSERT INTO teachers 
    (teacherId, teacherName, subject, startTime, endTime) 
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(
    insertTeacher,
    [
      teacherData.teacherId,
      teacherData.teacherName,
      teacherData.subject,
      teacherData.startTime,
      teacherData.endTime
    ],
    (err) => {
      if (err) {
        console.error("❌ Insert Error:", err.message);
        return res.status(500).json({ message: 'Internal Server Error' });
      }

      console.log("✅ Teacher registered successfully");
      res.redirect('/Index.html');
    }
  );
});

// ---------------------- CLASS REGISTER ----------------------
app.post('/class-register', (req, res) => {
  console.log("Request received to /class-register");

  const {
    totalClasses,
    classDuration,
    startTime,
    endTime,
    breakCheckbox,
    breakDuration,
    breakAfter
  } = req.body;

  const includeBreaks = breakCheckbox ? 1 : 0;

  const insertClass = `
    INSERT INTO class
    (totalClasses, classDuration, startTime, endTime, includeBreaks, breakDuration, breakAfter)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    insertClass,
    [
      totalClasses,
      classDuration,
      startTime,
      endTime,
      includeBreaks,
      breakDuration,
      breakAfter
    ],
    (err) => {
      if (err) {
        console.error("❌ Class Insert Error:", err.message);
        return res.status(500).json({ message: 'Database Error' });
      }

      console.log("✅ Class registered successfully");
      res.redirect('/Index.html');
    }
  );
});

// Extra routes
app.post('/show-routine', (req, res) => {
  res.send("Routine feature is under development");
});

app.use('/login', require('./routes/Login'));

app.listen(port, () => {
  console.log(`✅ Server is running on http://localhost:${port}`);
});
app.get('/test', (req, res) => {
  res.send("SERVER IS WORKING ✔️");
});
