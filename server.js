const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const userRoutes = require("./routes/userRoutes");
const roomRoutes = require("./routes/roomRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/bookings", bookingRoutes);
// Test

app.get("/", (req, res) => {

  res.json({
    message: "StayEase Backend is Working!"
  });

});


// Room API

app.use("/api/rooms", roomRoutes);


// User API

app.use("/api/users", userRoutes);
app.use("/api/reviews", reviewRoutes);

// MongoDB

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {

    console.log(
      "✅ MongoDB Connected Successfully"
    );

    app.listen(
      process.env.PORT || 5000,
      () => {

        console.log(
          "✅ Backend running on http://localhost:5000"
        );

      }
    );

  })
  .catch((error) => {

    console.log(
      "❌ MongoDB Connection Failed"
    );

    console.log(error.message);

  });

