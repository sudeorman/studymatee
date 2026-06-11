const bcrypt = require("bcryptjs");
const jwt= require("jsonwebtoken");
const authMiddleware = require("./middleware/authMiddleware");
const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const User = require("./models/User");
const Course = require("./models/Course");
const StudySession =require("./models/StudySession");
const Exam = require("./models/Exam");
const YoutubeNote =require("./models/YoutubeNote");
require("dotenv").config();

const app = express();

app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://studymatee-1-0i7g.onrender.com'
  ],
  credentials: true
}))
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB bağlandı ");
  })
  .catch((err) => {
    console.log("MongoDB hata:", err.message);
  });


app.get("/", (req, res) => {
  res.send("<h1>studymate API çalışıyor </h1>");
});

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "Bu email zaten kayıtlı",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
    });

    await user.save();

    res.status(201).json({
      message: "Kullanıcı oluşturuldu",
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: "Hata oluştu",
      error: error.message,
    });
  }
});
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "Email veya şifre hatalı",
      });
    }
    app.get("/api/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");

    res.json({
      message: "Profil bilgisi geldi",
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: "Hata oluştu",
      error: error.message,
    });
  }
});

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(400).json({
        message: "Email veya şifre hatalı",
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Giriş başarılı",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Hata oluştu",
      error: error.message,
    });
  }
});
app.post("/api/courses", authMiddleware, async (req, res) => {
  try {
    const { name, code, credit, targetGrade } = req.body;

    const course = new Course({
      name,
      code,
      credit,
      targetGrade,
      user: req.userId,
    });

    await course.save();

    res.status(201).json({
      message: "Ders eklendi",
      course,
    });
  } catch (error) {
    res.status(500).json({
      message: "Ders eklenirken hata oluştu",
      error: error.message,
    });
  }
});

app.get("/api/courses", authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ user: req.userId }).sort({
      createdAt: -1,
    });

    res.json(courses);
  } catch (error) {
    res.status(500).json({
      message: "Dersler alınırken hata oluştu",
      error: error.message,
    });
  }
});

app.delete("/api/courses/:id", authMiddleware, async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!course) {
      return res.status(404).json({
        message: "Ders bulunamadı",
      });
    }

    res.json({
      message: "Ders silindi",
    });
  } catch (error) {
    res.status(500).json({
      message: "Ders silinirken hata oluştu",
      error: error.message,
    });
  }
});
app.post("/api/study-sessions", authMiddleware, async (req, res) => {
  try {
    const { course, duration, topic, note, studyDate } = req.body;

    const studySession = new StudySession({
      course,
      duration,
      topic,
      note,
      studyDate,
      user: req.userId,
    });

    await studySession.save();

    res.status(201).json({
      message: "Çalışma kaydı eklendi",
      studySession,
    });
  } catch (error) {
    res.status(500).json({
      message: "Çalışma kaydı eklenirken hata oluştu",
      error: error.message,
    });
  }
});

app.get("/api/study-sessions", authMiddleware, async (req, res) => {
  try {
    const studySessions = await StudySession.find({ user: req.userId })
      .populate("course", "name code")
      .sort({ studyDate: -1 });

    res.json(studySessions);
  } catch (error) {
    res.status(500).json({
      message: "Çalışma kayıtları alınırken hata oluştu",
      error: error.message,
    });
  }
});

app.delete("/api/study-sessions/:id", authMiddleware, async (req, res) => {
  try {
    const studySession = await StudySession.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!studySession) {
      return res.status(404).json({
        message: "Çalışma kaydı bulunamadı",
      });
    }

    res.json({
      message: "Çalışma kaydı silindi",
    });
  } catch (error) {
    res.status(500).json({
      message: "Çalışma kaydı silinirken hata oluştu",
      error: error.message,
    });
  }
});
app.post("/api/exams", authMiddleware, async (req, res) => {
  try {
    const { course, title, type, score, weight, examDate, note } = req.body;

    const exam = new Exam({
      course,
      title,
      type,
      score,
      weight,
      examDate,
      note,
      user: req.userId,
    });

    await exam.save();

    res.status(201).json({
      message: "Sınav/quiz kaydı eklendi",
      exam,
    });
  } catch (error) {
    res.status(500).json({
      message: "Sınav kaydı eklenirken hata oluştu",
      error: error.message,
    });
  }
});

app.get("/api/exams", authMiddleware, async (req, res) => {
  try {
    const exams = await Exam.find({ user: req.userId })
      .populate("course", "name code")
      .sort({ examDate: -1 });

    res.json(exams);
  } catch (error) {
    res.status(500).json({
      message: "Sınav kayıtları alınırken hata oluştu",
      error: error.message,
    });
  }
});

app.delete("/api/exams/:id", authMiddleware, async (req, res) => {
  try {
    const exam = await Exam.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!exam) {
      return res.status(404).json({
        message: "Sınav kaydı bulunamadı",
      });
    }

    res.json({
      message: "Sınav kaydı silindi",
    });
  } catch (error) {
    res.status(500).json({
      message: "Sınav kaydı silinirken hata oluştu",
      error: error.message,
    });
  }
});
app.post("/api/youtube-notes", authMiddleware, async (req, res) => {
  try {
    const { course, videoTitle, videoUrl, timestamp, note } = req.body;

    const youtubeNote = new YoutubeNote({
      course,
      videoTitle,
      videoUrl,
      timestamp,
      note,
      user: req.userId,
    });

    await youtubeNote.save();

    res.status(201).json({
      message: "YouTube notu eklendi",
      youtubeNote,
    });
  } catch (error) {
    res.status(500).json({
      message: "YouTube notu eklenirken hata oluştu",
      error: error.message,
    });
  }
});

app.get("/api/youtube-notes", authMiddleware, async (req, res) => {
  try {
    const youtubeNotes = await YoutubeNote.find({ user: req.userId })
      .populate("course", "name code")
      .sort({ createdAt: -1 });

    res.json(youtubeNotes);
  } catch (error) {
    res.status(500).json({
      message: "YouTube notları alınırken hata oluştu",
      error: error.message,
    });
  }
});

app.delete("/api/youtube-notes/:id", authMiddleware, async (req, res) => {
  try {
    const youtubeNote = await YoutubeNote.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!youtubeNote) {
      return res.status(404).json({
        message: "YouTube notu bulunamadı",
      });
    }

    res.json({
      message: "YouTube notu silindi",
    });
  } catch (error) {
    res.status(500).json({
      message: "YouTube notu silinirken hata oluştu",
      error: error.message,
    });
  }
});
app.get("/api/dashboard", authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ user: req.userId });
    const studySessions = await StudySession.find({ user: req.userId }).populate(
      "course",
      "name code"
    );
    const exams = await Exam.find({ user: req.userId }).populate(
      "course",
      "name code"
    );
    const youtubeNotes = await YoutubeNote.find({ user: req.userId });

    const totalStudyMinutes = studySessions.reduce((total, session) => {
      return total + session.duration;
    }, 0);

    const recentCourses = courses.slice(-3).reverse();
    const recentStudySessions = studySessions.slice(-5).reverse();

    res.json({
      summary: {
        courseCount: courses.length,
        studySessionCount: studySessions.length,
        totalStudyMinutes,
        totalStudyHours: (totalStudyMinutes / 60).toFixed(1),
        examCount: exams.length,
        youtubeNoteCount: youtubeNotes.length,
      },
      recentCourses,
      recentStudySessions,
      exams,
    });
  } catch (error) {
    res.status(500).json({
      message: "Dashboard verileri alınırken hata oluştu",
      error: error.message,
    });
  }
});


const PORT = 5005;

const server = http.createServer(app);
// ── YAPILACAKLAR (Todo) ────────────────────────────────
const todoSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  done: { type: Boolean, default: false },
  priority: { type: String, enum: ['high', 'mid', 'low'], default: 'mid' },
  dueDate: { type: Date, default: null },
}, { timestamps: true })
const Todo = mongoose.model('Todo', todoSchema)

app.get('/api/todos', authMiddleware, async (req, res) => {
  try {
    const todos = await Todo.find({ user: req.userId }).sort({ createdAt: -1 })
    res.json(todos)
  } catch (e) { res.status(500).json({ message: e.message }) }
})

app.post('/api/todos', authMiddleware, async (req, res) => {
  try {
    const { text, priority, dueDate } = req.body
    if (!text) return res.status(400).json({ message: 'Metin zorunludur' })
    const todo = await Todo.create({ user: req.userId, text, priority, dueDate: dueDate || null })
    res.status(201).json({ todo })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

app.put('/api/todos/:id', authMiddleware, async (req, res) => {
  try {
    const todo = await Todo.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      req.body,
      { new: true }
    )
    if (!todo) return res.status(404).json({ message: 'Bulunamadı' })
    res.json({ todo })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

app.delete('/api/todos/:id', authMiddleware, async (req, res) => {
  try {
    await Todo.findOneAndDelete({ _id: req.params.id, user: req.userId })
    res.json({ message: 'Silindi' })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

// ── İSİM GÜNCELLE ─────────────────────────────────────
app.put('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const { name } = req.body
    if (!name) return res.status(400).json({ message: 'İsim zorunludur' })
    const user = await User.findByIdAndUpdate(req.userId, { name }, { new: true }).select('-password')
    res.json({ user })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

// ── ŞİFRE DEĞİŞTİR ────────────────────────────────────
app.put('/api/auth/password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    const user = await User.findById(req.userId)
    const match = await bcrypt.compare(currentPassword, user.password)
    if (!match) return res.status(400).json({ message: 'Mevcut şifre hatalı' })
    if (newPassword.length < 6) return res.status(400).json({ message: 'Şifre en az 6 karakter olmalı' })
    user.password = await bcrypt.hash(newPassword, 10)
    await user.save()
    res.json({ message: 'Şifre güncellendi' })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

// ── HAFTALIK ÇALIŞMA GRAFİĞİ ──────────────────────────
app.get('/api/study-sessions/weekly', authMiddleware, async (req, res) => {
  try {
    const now = new Date()
    const monday = new Date(now)
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
    monday.setHours(0, 0, 0, 0)

    const sessions = await StudySession.find({
      user: req.userId,
      studyDate: { $gte: monday }
    })

    const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
    const data = days.map((label, i) => {
      const dayStart = new Date(monday)
      dayStart.setDate(monday.getDate() + i)
      const dayEnd = new Date(dayStart)
      dayEnd.setHours(23, 59, 59, 999)
      const mins = sessions
        .filter(s => new Date(s.studyDate) >= dayStart && new Date(s.studyDate) <= dayEnd)
        .reduce((sum, s) => sum + s.duration, 0)
      return { label, mins }
    })

    res.json(data)
  } catch (e) { res.status(500).json({ message: e.message }) }
})

// ── AUTH ALIAS (yeni path) ─────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(400).json({ message: 'Email veya şifre hatalı' })
    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(400).json({ message: 'Email veya şifre hatalı' })
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body
    const existing = await User.findOne({ email })
    if (existing) return res.status(400).json({ message: 'Bu email zaten kayıtlı' })
    const hashed = await bcrypt.hash(password, 10)
    const user = await User.create({ name, email, password: hashed })
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } })
  } catch (e) { res.status(500).json({ message: e.message }) }
})

server.listen(PORT, () => {
  console.log(`server çalışıyor: http://localhost:${PORT}`);
});