const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth.routes");
const tradeRoutes = require("./routes/trade.routes");
const futuresRoutes = require("./routes/futures.routes");
const optionsRoutes = require("./routes/options.routes");
const leaderboardRoutes = require("./routes/leaderboard.routes");
const competitionRoutes = require("./routes/competition.routes");
const profileRoutes = require("./routes/profile.routes");

const app = express();

app.use(cors({
  origin: [process.env.CLIENT_ORIGIN, "http://localhost:5173"].filter(Boolean),
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api", tradeRoutes);
app.use("/api", futuresRoutes);
app.use("/api", optionsRoutes);
app.use("/api", leaderboardRoutes);
app.use("/api", competitionRoutes);
app.use("/api", profileRoutes);

app.get("/", (req, res) => res.json({ status: "TradersHub API running" }));

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(process.env.PORT || 5000, () =>
      console.log("Server running on port 5000")
    );
  })
  .catch((err) => console.error("MongoDB connection error:", err));