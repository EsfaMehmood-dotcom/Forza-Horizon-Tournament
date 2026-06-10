const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const bodyParser = require("body-parser");
const app = express();
const PORT = 3000;

// ============================================
// MIDDLEWARE CONFIGURATION
// ============================================

// Body parsing middleware
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static file serving (CSS, JS, images)
app.use(express.static(__dirname + "/../"));

// CORS & Cross-Origin Headers
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Credentials", "true");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

// Session Management
app.use(
  session({
    secret: "forza_horizon_festival_secret_key_2024",
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

// ============================================
// MONGODB CONNECTION
// ============================================

mongoose
  .connect("mongodb://127.0.0.1:27017/forza_horizon_festival", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB Connected to forza_horizon_festival"))
  .catch((err) =>
    console.error("❌ MongoDB Connection Error:", err.message)
  );

// ============================================
// MONGOOSE SCHEMA DEFINITIONS
// ============================================

// Users Schema
const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      minlength: 2,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    themePreference: {
      type: String,
      enum: ["dark", "light"],
      default: "dark",
    },
  },
  { timestamps: true }
);

// Tournaments Schema
const TournamentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    gameMode: {
      type: String,
      required: true,
      enum: ["Circuit", "Street", "Cross Country", "Dirt Road"],
    },
    entryFee: {
      type: Number,
      required: true,
    },
    maxParticipants: {
      type: Number,
      default: 10,
    },
    currentParticipants: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["open", "full", "closed", "completed"],
      default: "open",
    },
    startDate: {
      type: Date,
      required: true,
    },
    prizePool: {
      type: Number,
      default: 50000,
    },
  },
  { timestamps: true }
);

// Participants Schema
const ParticipantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tournamentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tournament",
      required: true,
    },
    carModel: {
      type: String,
      required: true,
    },
    paidStatus: {
      type: String,
      enum: ["pending", "verified", "failed"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      default: "JazzCash",
    },
    finishPosition: {
      type: Number,
      default: null,
    },
    lapTime: {
      type: Number,
      default: null,
    },
    score: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Contact Messages Schema
const ContactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["new", "read", "responded"],
      default: "new",
    },
  },
  { timestamps: true }
);

// Create Models
const User = mongoose.model("User", UserSchema);
const Tournament = mongoose.model("Tournament", TournamentSchema);
const Participant = mongoose.model("Participant", ParticipantSchema);
const ContactMessage = mongoose.model("ContactMessage", ContactMessageSchema);

// ============================================
// AUTHENTICATION ENDPOINTS
// ============================================

// Signup - Create new user account
app.post("/api/signup", async (req, res) => {
  try {
    const { username, email, password, confirmPassword } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ error: "Username, email, and password are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });
    if (existingUser) {
      return res
        .status(400)
        .json({ error: "Username or email already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    // Set session
    req.session.userId = newUser._id;
    req.session.username = newUser.username;
    req.session.role = newUser.role;

    res.status(201).json({
      message: "✅ Account created successfully!",
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Signup failed: " + error.message });
  }
});

// Login - Authenticate user
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Set session
    req.session.userId = user._id;
    req.session.username = user.username;
    req.session.role = user.role;

    res.json({
      message: "✅ Login successful!",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Login failed: " + error.message });
  }
});

// Get current user profile
app.get("/api/profile", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  res.json({
    userId: req.session.userId,
    username: req.session.username,
    role: req.session.role,
  });
});

// Logout - Destroy session
app.get("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Logout failed" });
    }
    res.json({ message: "✅ Logged out successfully" });
  });
});

// ============================================
// USER MANAGEMENT (ADMIN CRUD)
// ============================================

// Get all users (Admin only)
app.get("/api/admin/users", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single user by ID
app.get("/api/admin/users/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user (Admin)
app.put("/api/admin/users/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const { username, email, role, themePreference } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { username, email, role, themePreference },
      { new: true }
    ).select("-password");

    res.json({
      message: "✅ User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user (Admin)
app.delete("/api/admin/users/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    await User.findByIdAndDelete(req.params.id);
    // Also delete related participants
    await Participant.deleteMany({ userId: req.params.id });

    res.json({ message: "✅ User deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOURNAMENT MANAGEMENT
// ============================================

// Get all tournaments
app.get("/api/tournaments", async (req, res) => {
  try {
    const tournaments = await Tournament.find().sort({ startDate: -1 });
    res.json(tournaments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single tournament
app.get("/api/tournaments/:id", async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) {
      return res.status(404).json({ error: "Tournament not found" });
    }
    res.json(tournament);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create tournament (Admin only)
app.post("/api/tournaments", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can create tournaments" });
    }

    const { title, gameMode, entryFee, maxParticipants, startDate, prizePool } =
      req.body;

    const newTournament = new Tournament({
      title,
      gameMode,
      entryFee,
      maxParticipants: maxParticipants || 10,
      startDate,
      prizePool: prizePool || 50000,
    });

    await newTournament.save();

    res.status(201).json({
      message: "✅ Tournament created successfully",
      tournament: newTournament,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update tournament (Admin only)
app.put("/api/tournaments/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can update tournaments" });
    }

    const { title, gameMode, entryFee, status, maxParticipants } = req.body;

    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      { title, gameMode, entryFee, status, maxParticipants },
      { new: true }
    );

    res.json({
      message: "✅ Tournament updated successfully",
      tournament: updatedTournament,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete tournament (Admin only)
app.delete("/api/tournaments/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can delete tournaments" });
    }

    await Tournament.findByIdAndDelete(req.params.id);
    // Delete all participants in this tournament
    await Participant.deleteMany({ tournamentId: req.params.id });

    res.json({ message: "✅ Tournament deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOURNAMENT REGISTRATION & PAYMENT
// ============================================

// Register user in tournament with mock payment
app.post("/api/register-tournament", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res
        .status(401)
        .json({ error: "You must be logged in to register" });
    }

    const { tournamentId, carModel, paymentMethod } = req.body;

    // Validate tournament exists
    const tournament = await Tournament.findById(tournamentId);
    if (!tournament) {
      return res.status(404).json({ error: "Tournament not found" });
    }

    // Check if tournament is open
    if (tournament.status !== "open") {
      return res
        .status(400)
        .json({ error: "Tournament is not accepting registrations" });
    }

    // Check if user already registered
    const existingReg = await Participant.findOne({
      userId: req.session.userId,
      tournamentId,
    });
    if (existingReg) {
      return res
        .status(400)
        .json({ error: "You are already registered for this tournament" });
    }

    // Check capacity
    if (tournament.currentParticipants >= tournament.maxParticipants) {
      tournament.status = "full";
      await tournament.save();
      return res.status(400).json({ error: "Tournament is full" });
    }

    // MOCK PAYMENT GATEWAY VALIDATION
    // Simulates payment processing with JazzCash, EasyPaisa, or credit card
    const mockPaymentResult = simulatePaymentGateway(paymentMethod);

    if (!mockPaymentResult.success) {
      // Payment failed - create record with pending status
      const participant = new Participant({
        userId: req.session.userId,
        tournamentId,
        carModel,
        paymentMethod,
        paidStatus: "failed",
      });
      await participant.save();

      return res.status(402).json({
        error: "Payment verification failed: " + mockPaymentResult.message,
        participantId: participant._id,
      });
    }

    // Payment successful - create registration with verified status
    const participant = new Participant({
      userId: req.session.userId,
      tournamentId,
      carModel,
      paymentMethod,
      paidStatus: "verified",
    });

    await participant.save();

    // Update tournament participant count
    tournament.currentParticipants += 1;
    if (tournament.currentParticipants >= tournament.maxParticipants) {
      tournament.status = "full";
    }
    await tournament.save();

    res.status(201).json({
      message:
        "✅ Registration successful! Payment verified. You're in the grid!",
      participant: {
        id: participant._id,
        tournament: tournament.title,
        carModel,
        paidStatus: "verified",
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mock Payment Gateway Validation
function simulatePaymentGateway(paymentMethod) {
  const methods = {
    JazzCash: { success: true, rate: 0.95 },
    EasyPaisa: { success: true, rate: 0.92 },
    CreditCard: { success: true, rate: 0.98 },
  };

  const methodConfig = methods[paymentMethod] || { success: false, rate: 0 };

  // Random success based on payment method reliability
  const randomCheck = Math.random();

  if (randomCheck > methodConfig.rate) {
    return {
      success: false,
      message: `${paymentMethod} payment gateway temporarily unavailable`,
    };
  }

  return { success: true, message: "Payment verified" };
}

// Get user's registrations
app.get("/api/my-registrations", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const registrations = await Participant.find({
      userId: req.session.userId,
    }).populate("tournamentId");

    res.json(registrations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all participants in a tournament (Admin)
app.get("/api/admin/participants/:tournamentId", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const participants = await Participant.find({
      tournamentId: req.params.tournamentId,
    })
      .populate("userId", ["username", "email"])
      .sort({ createdAt: -1 });

    res.json(participants);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update participant payment status (Admin)
app.put("/api/admin/participants/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const { paidStatus, finishPosition, lapTime, score } = req.body;

    const updated = await Participant.findByIdAndUpdate(
      req.params.id,
      { paidStatus, finishPosition, lapTime, score },
      { new: true }
    );

    res.json({
      message: "✅ Participant updated successfully",
      participant: updated,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete participant registration (Admin)
app.delete("/api/admin/participants/:id", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const participant = await Participant.findByIdAndDelete(req.params.id);

    // Update tournament participant count
    if (participant && participant.paidStatus === "verified") {
      await Tournament.findByIdAndUpdate(participant.tournamentId, {
        $inc: { currentParticipants: -1 },
      });
    }

    res.json({ message: "✅ Participant removed successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// LEADERBOARD API
// ============================================

// Get global leaderboard (top scorers across all tournaments)
app.get("/api/leaderboard", async (req, res) => {
  try {
    const leaderboard = await Participant.find({ paidStatus: "verified" })
      .populate("userId", ["username"])
      .sort({ score: -1 })
      .limit(50);

    // Format response
    const formatted = leaderboard.map((p, index) => ({
      rank: index + 1,
      username: p.userId?.username || "Unknown",
      userId: p.userId?._id,
      score: p.score,
      carModel: p.carModel,
      finishPosition: p.finishPosition,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get tournament-specific leaderboard
app.get("/api/leaderboard/:tournamentId", async (req, res) => {
  try {
    const leaderboard = await Participant.find({
      tournamentId: req.params.tournamentId,
      paidStatus: "verified",
    })
      .populate("userId", ["username"])
      .sort({ score: -1 });

    const formatted = leaderboard.map((p, index) => ({
      rank: index + 1,
      username: p.userId?.username || "Unknown",
      score: p.score,
      carModel: p.carModel,
      lapTime: p.lapTime,
      finishPosition: p.finishPosition,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// CONTACT FORM API
// ============================================

// Submit contact form message
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ error: "Name, email, and message are required" });
    }

    const newMessage = new ContactMessage({
      name,
      email,
      message,
    });

    await newMessage.save();

    res.status(201).json({
      message:
        "✅ Your message has been received! We'll respond shortly.",
      messageId: newMessage._id,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get contact messages (Admin)
app.get("/api/admin/contact-messages", async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Only admins can access this endpoint" });
    }

    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// THEME PREFERENCE API
// ============================================

// Update user theme preference
app.put("/api/theme-preference", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { themePreference } = req.body;

    const user = await User.findByIdAndUpdate(
      req.session.userId,
      { themePreference },
      { new: true }
    );

    res.json({
      message: "✅ Theme preference updated",
      themePreference: user.themePreference,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user theme preference
app.get("/api/theme-preference", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.json({ themePreference: "dark" }); // Default to dark
    }

    const user = await User.findById(req.session.userId).select(
      "themePreference"
    );
    res.json({
      themePreference: user?.themePreference || "dark",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// ============================================
// SERVER START
// ============================================

app.listen(PORT, () => {
  console.log("🏁 Forza Horizon Festival Server");
  console.log(`🚀 Running on http://localhost:${PORT}`);
  console.log("📡 Backend ready for frontend integration");
});
