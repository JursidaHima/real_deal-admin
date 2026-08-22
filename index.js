import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import session from "express-session"; //for session management
import { scryptSync } from "crypto"; //for password hashing
import cors from "cors"; //for cors

import Property from "./models/property.js";
import Agent from "./models/agent.js";
import User from "./models/user.js";

dotenv.config();

//set up Express object
const app = express();
app.use(cors({ origin: "*" })); //This allows any website to fetch your public API endpoints

// MongoDB Atlas Connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch((err) => console.error("MongoDB connection error:", err));

//Middleware

//Set up app to use Pug as the template engine
app.set("view engine", "pug");
// app.set("views", path.join(__dirname, "views"));
app.set("views", "./views");

//Set up the "public" folder as a static path
app.use(express.static("public")); // Serve static files from the "public" directory
// app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
// app.use(express.json());

app.use(
  session({
    secret: process.env.SESSIONSECRET,
    name: "RealDealSessID",
    saveUninitialized: false,
    resave: false,
    cookie: {},
  }),
);

// auth helper function to hash passwords

function hashPassword(pw) {
  return scryptSync(pw, process.env.SALT, 64).toString("base64");
}

// Middleware: require login for admin pages
function requireLogin(req, res, next) {
  if (req.session.loggedIn) {
    return next();
  }
  res.redirect("/login");
}

// auth routes

// Show login form
app.get("/login", (req, res) => {
  if (req.session.loggedIn) return res.redirect("/");
  res.render("login", { title: "Login" });
});

// Handle login submit
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const hashed = hashPassword(password);
    const user = await User.findOne({ username, password: hashed });
    if (user) {
      req.session.loggedIn = true;
      req.session.user = user.username;
      res.redirect("/");
    } else {
      res.render("login", {
        title: "Login",
        err: "Invalid username or password",
      });
    }
  } catch (err) {
    console.error("Login error:", err);
    res.render("login", {
      title: "Login",
      err: "Something went wrong. Try again.",
    });
  }
});

// Show register form
app.get("/register", (req, res) => {
  if (req.session.loggedIn) return res.redirect("/");
  res.render("register", { title: "Register" });
});

// Handle register submission
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    const existing = await User.findOne({ username });
    if (existing) {
      return res.render("register", {
        title: "Register",
        err: "That username is already taken",
      });
    }
    await User.create({ username, password: hashPassword(password) });
    res.redirect("/login");
  } catch (err) {
    console.error("Register error:", err.message);
    res.render("register", {
      title: "Register",
      err: err.message,
    });
  }
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

// dashboard route (requires login)

app.get("/", requireLogin, async (req, res) => {
  try {
    const propertyCount = await Property.countDocuments();
    const agentCount = await Agent.countDocuments();
    res.render("dashboard", {
      title: "Dashboard",
      user: req.session.user,
      propertyCount,
      agentCount,
    });
  } catch (err) {
    console.error("Error loading dashboard:", err);
    res.status(500).send("Error loading dashboard");
  }
});

// Properties Admin Page (list + add form)
app.get("/properties", requireLogin, async (req, res) => {
  try {
    const properties = await Property.find().sort({ _id: -1 });
    res.render("properties", {
      properties,
      title: "Manage Properties",
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error loading properties:", err);
    res.status(500).send("Error loading properties");
  }
});

// Add Property
app.post("/properties/add", requireLogin, async (req, res) => {
  try {
    await Property.create(req.body);
    res.redirect("/properties");
  } catch (err) {
    console.error("Error saving property:", err);
    res.status(500).send("Error saving property");
  }
});

// Show Edit Property form
app.get("/properties/edit/:id", requireLogin, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.redirect("/properties");
    res.render("property-edit", {
      property,
      title: "Edit Property",
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error loading property:", err);
    res.status(500).send("Error loading property");
  }
});

// Update Property
app.post("/properties/edit/:id", requireLogin, async (req, res) => {
  try {
    await Property.findByIdAndUpdate(req.params.id, req.body);
    res.redirect("/properties");
  } catch (err) {
    console.error("Error updating property:", err);
    res.status(500).send("Error updating property");
  }
});

// Delete Property
app.post("/properties/delete/:id", requireLogin, async (req, res) => {
  try {
    await Property.findByIdAndDelete(req.params.id);
    res.redirect("/properties");
  } catch (err) {
    console.error("Error deleting property:", err);
    res.status(500).send("Error deleting property");
  }
});

// AGENTS

// Agents Admin Page (list + add form)
app.get("/agents", requireLogin, async (req, res) => {
  try {
    const agents = await Agent.find().sort({ _id: -1 });
    res.render("agents", {
      agents,
      title: "Manage Agents",
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error loading agents:", err);
    res.status(500).send("Error loading agents");
  }
});

// Add Agent
app.post("/agents/add", requireLogin, async (req, res) => {
  try {
    await Agent.create(req.body);
    res.redirect("/agents");
  } catch (err) {
    console.error("Error saving agent:", err);
    res.status(500).send("Error saving agent");
  }
});

// Show Edit Agent form
app.get("/agents/edit/:id", requireLogin, async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id);
    if (!agent) return res.redirect("/agents");
    res.render("agent-edit", {
      agent,
      title: "Edit Agent",
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error loading agent:", err);
    res.status(500).send("Error loading agent");
  }
});

// Update Agent
app.post("/agents/edit/:id", requireLogin, async (req, res) => {
  try {
    await Agent.findByIdAndUpdate(req.params.id, req.body);
    res.redirect("/agents");
  } catch (err) {
    console.error("Error updating agent:", err);
    res.status(500).send("Error updating agent");
  }
});

// Delete Agent
app.post("/agents/delete/:id", requireLogin, async (req, res) => {
  try {
    await Agent.findByIdAndDelete(req.params.id);
    res.redirect("/agents");
  } catch (err) {
    console.error("Error deleting agent:", err);
    res.status(500).send("Error deleting agent");
  }
});

// JSON API ENDPOINTS (public, no login required)

app.get("/api/properties", async (req, res) => {
  const properties = await Property.find();
  res.json(properties);
});

app.get("/api/agents", async (req, res) => {
  const agents = await Agent.find();
  res.json(agents);
});

// start the server

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Admin panel running on http://localhost:${PORT}`),
);
