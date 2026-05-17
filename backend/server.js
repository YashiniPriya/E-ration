require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./db");
const authRoutes = require("./routes/authRoutes");
const rationRoutes = require("./routes/rationRoutes");
const runMigrations = require("./migrations");

const app = express();

app.use(cors());
app.use(express.json());

// Run database migrations on startup
runMigrations();

app.use("/api", authRoutes);
app.use("/api", rationRoutes);

app.get("/", (req, res) => {
  res.send("E-Ration Backend Running");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});