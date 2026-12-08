import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  email: { type: String, default: '' },
  role: { type: String, default: 'Security Analyst' },
  department: { type: String, default: 'Privacy & Risk' },
  mfa: { type: String, default: 'Enabled' },
  name: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const uploadSchema = new mongoose.Schema({
  username: { type: String, required: true },
  fileName: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);
const Upload = mongoose.model('Upload', uploadSchema);

const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'pbrs-super-secret-key-change-me');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'PBRS backend is running' });
});

app.post('/api/register', async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const existingUser = await User.findOne({ username: username.trim() });
    if (existingUser) {
      return res.status(409).json({ message: 'Username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username: username.trim(),
      password: hashedPassword,
      email: email || '',
      role: 'Security Analyst',
    });

    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'pbrs-super-secret-key-change-me', { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const user = await User.findOne({ username: username.trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'pbrs-super-secret-key-change-me', { expiresIn: '7d' });

    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user', error: error.message });
  }
});

app.get('/api/profile', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({
      profile: {
        name: user.name || user.username,
        role: user.role,
        department: user.department,
        email: user.email,
        mfa: user.mfa,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch profile', error: error.message });
  }
});

app.put('/api/profile', requireAuth, async (req, res) => {
  try {
    const { name, role, department, email, mfa } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.name = name || user.name || user.username;
    user.role = role || user.role;
    user.department = department || user.department;
    user.email = email || user.email;
    user.mfa = mfa || user.mfa;
    await user.save();

    res.json({
      profile: {
        name: user.name,
        role: user.role,
        department: user.department,
        email: user.email,
        mfa: user.mfa,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile', error: error.message });
  }
});

app.get('/api/uploads', requireAuth, async (req, res) => {
  try {
    const uploads = await Upload.find({ username: req.user.username }).sort({ uploadedAt: -1 }).limit(10);
    res.json({ uploads: uploads.map((item) => item.fileName) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch uploads', error: error.message });
  }
});

app.post('/api/uploads', requireAuth, async (req, res) => {
  try {
    const { fileName } = req.body;
    if (!fileName) return res.status(400).json({ message: 'fileName is required' });

    const upload = await Upload.create({
      username: req.user.username,
      fileName,
    });

    res.status(201).json({ upload: { fileName: upload.fileName, uploadedAt: upload.uploadedAt } });
  } catch (error) {
    res.status(500).json({ message: 'Failed to save upload', error: error.message });
  }
});

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pbrs', { serverSelectionTimeoutMS: 5000 });
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    console.log('Starting backend without MongoDB. Set MONGODB_URI to enable persistence.');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT} (fallback mode)`));
  }
};

startServer();
