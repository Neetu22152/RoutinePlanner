const express = require('express');
const session = require('express-session');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// ---------------- MIDDLEWARE ----------------
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ---------------- SESSION SETUP ----------------
app.use(session({
    secret: 'mysecretkey',
    resave: false,
    saveUninitialized: false
}));

// ---------------- AUTH MIDDLEWARE ----------------
function authMiddleware(req, res, next) {
    if (req.session.user) {
        next();
    } else {
        res.redirect('/');
    }
}

// ---------------- DATABASE ----------------
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) return console.error(err);
    console.log("Database connected");

    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
    )`);

    db.run(`INSERT OR IGNORE INTO users (username, password) VALUES ('admin', '1234')`);

    db.run(`CREATE TABLE IF NOT EXISTS teachers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        teacher_name TEXT,
        teacher_id TEXT,
        subject TEXT,
        start_time TEXT,
        end_time TEXT,
        day TEXT,
        semester TEXT
    )`);

    // Safely add new columns to existing database
    db.run(`ALTER TABLE teachers ADD COLUMN day TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log("day column:", err.message);
        }
    });

    db.run(`ALTER TABLE teachers ADD COLUMN semester TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log("semester column:", err.message);
        }
    });

    db.run(`CREATE TABLE IF NOT EXISTS classes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        total_classes INTEGER,
        class_duration INTEGER,
        start_time TEXT,
        end_time TEXT,
        has_break INTEGER,
        break_duration INTEGER,
        break_after INTEGER
    )`);
});

// ---------------- ROUTES ----------------

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get("/index", authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get("/staff-register", authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'StaffRegister.html'));
});

app.get("/teacher-register", authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'StaffRegister.html'));
});

app.get("/routine", authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'routine.html'));
});

app.get("/class-register", authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'ClassRegister.html'));
});

// ---------------- LOGIN ----------------
app.post("/login", (req, res) => {
    const { username, password } = req.body;
    db.get(
        "SELECT * FROM users WHERE username = ? AND password = ?",
        [username, password],
        (err, row) => {
            if (err) return res.send("Database error");
            if (row) {
                req.session.user = row;
                res.redirect("/index");
            } else {
                res.send("<h2>Invalid username or password. <a href='/'>Try again</a></h2>");
            }
        }
    );
});


// ---------------- STAFF REGISTRATION ----------------
app.post("/staff-register", (req, res) => {
    console.log("BODY:", req.body);

    const teacherName = req.body.teacherName;
    const teacherId   = req.body.teacherId;
    const subject     = req.body.subject;
    const day         = req.body.day;
    const semester    = req.body.semester;

    let startTimes = req.body['startTime[]'] || req.body.startTime;
    let endTimes   = req.body['endTime[]']   || req.body.endTime;

    if (!startTimes || !endTimes) {
        return res.status(400).json({ error: "Start time or End time missing" });
    }

    if (!Array.isArray(startTimes)) {
        startTimes = [startTimes];
        endTimes   = [endTimes];
    }

    startTimes.forEach((start, index) => {
        db.run(
            `INSERT INTO teachers (teacher_name, teacher_id, subject, start_time, end_time, day, semester)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [teacherName, teacherId, subject, start, endTimes[index], day, semester],
            (err) => { if (err) console.log(err); }
        );
    });

    res.json({ success: true });
});

// ---------------- CLASS REGISTRATION ----------------
app.post("/class-register", (req, res) => {
    console.log("Class Register BODY:", req.body);

    const { totalClasses, classDuration, startTime, endTime, breakCheckbox, breakDuration, breakAfter } = req.body;

    db.run(
        `INSERT INTO classes (total_classes, class_duration, start_time, end_time, has_break, break_duration, break_after)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            totalClasses,
            classDuration,
            startTime,
            endTime,
            breakCheckbox ? 1 : 0,
            breakDuration || 0,
            breakAfter || 0
        ],
        (err) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ error: "Database error" });
            }
            res.json({ success: true });
        }
    );
});

// ---------------- GET TEACHERS ----------------
app.get('/get-teachers', (req, res) => {
    db.all("SELECT * FROM teachers", [], (err, rows) => {
        if (err) return res.status(500).send("Database error");
        res.json(rows);
    });
});

// ---------------- GET CLASSES ----------------
app.get('/get-classes', (req, res) => {
    db.get("SELECT * FROM classes ORDER BY id DESC LIMIT 1", [], (err, row) => {
        if (err) return res.status(500).send("Database error");
        res.json(row || {});
    });
});

// ---------------- STATIC FILES (LAST) ----------------
app.use(express.static(path.join(__dirname, 'views')));

// ---------------- START SERVER ----------------
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});