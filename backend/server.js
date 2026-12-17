require("dotenv").config();

// DEPLOYMENT CONFIGURATION

const deployment = require("./services/deployment");
const deploymentConfig = deployment.configureEnvironment();

// CORE DEPENDENCIES

const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const http = require("node:http");

// DATABASE CONNECTION

const connectDB = require("./config/db");

// DATABASE MODELS

const User = require("./models/User");
const Store = require("./models/Store");
const Session = require("./models/Session");
const EmailChallenge = require("./models/EmailChallenge");
const Product = require("./models/Product");
const Cart = require("./models/Cart");
const Invoice = require("./models/Invoice");
const InvoiceCounter = require("./models/InvoiceCounter");
const Customer = require("./models/Customer");
const CustomerLedger = require("./models/CustomerLedger");

// API ROUTES

const authRoutes = require("./routes/authRoutes");
const storeRoutes = require("./routes/storeRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const billingRoutes = require("./routes/billingRoutes");

// REAL-TIME SERVICES

const { attachRealtime } = require("./services/realtime");

// APPLICATION INITIALIZATION

const app = express();
const server = http.createServer(app);

attachRealtime(server, app);

// SECURITY MIDDLEWARE

app.use(helmet());

deployment.installSecurity(
  app,
  deploymentConfig,
  mongoose
);

// REQUEST MIDDLEWARE

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// ORIGIN PROTECTION

app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  if (req.get("origin") !== process.env.CLIENT_URL) {
    return res.status(403).json({
      success: false,
      message: "Request origin not allowed.",
    });
  }

  next();
});

// HEALTH CHECK

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "BillFlow API",
    status: "Running",
  });
});

// REGISTER API ROUTES

app.use("/api/auth", authRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/billing", billingRoutes);

// PRODUCTION FRONTEND HOSTING

deployment.installFrontend(app, deploymentConfig);

// NOT FOUND MIDDLEWARE

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

// GLOBAL ERROR HANDLER

app.use((error, req, res, next) => {
  console.error(error.name);

  if (res.headersSent) {
    return next(error);
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Record already exists.",
    });
  }

  if (error.status === 400) {
    return res.status(400).json({
      success: false,
      message: "Invalid request.",
    });
  }

  if (error.status === 413) {
    return res.status(413).json({
      success: false,
      message: "Request payload too large.",
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// SERVER CONFIGURATION

const PORT = process.env.PORT || 5000;

// DATABASE MODELS LIST

const models = [
  User,
  Store,
  Session,
  EmailChallenge,
  Product,
  Cart,
  Invoice,
  InvoiceCounter,
  Customer,
  CustomerLedger,
];

// SERVER START

const startServer = async () => {
  try {
    // Validate environment variables

    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 64 ||
      !process.env.CLIENT_URL ||
      !process.env.MONGO_URI
    ) {
      throw new Error("Missing or invalid environment configuration");
    }

    // Connect MongoDB

    await connectDB();

    // Initialize database models

    await Promise.all(
      models.map((model) => model.init())
    );

    // Ensure required database indexes

    await Promise.all(
      models.map((model) => model.createIndexes())
    );

    console.log("Database models and indexes ready.");

    // Start HTTP and Socket.IO server

    server.listen(PORT, "0.0.0.0", () => {
      console.log("----------------------------------------");
      console.log("BillFlow Server Started Successfully");
      console.log(`Port: ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
      console.log(`Client URL: ${process.env.CLIENT_URL}`);
      console.log(
        `Production frontend: ${
          deploymentConfig ? "Enabled" : "Disabled"
        }`
      );
      console.log("----------------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.name);

    process.exit(1);
  }
};

startServer();