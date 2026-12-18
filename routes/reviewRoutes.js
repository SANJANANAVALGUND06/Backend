
const express = require("express");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Booking = require("../models/Booking");

const router = express.Router();

// GET REVIEWS FOR ONE ROOM
router.get("/room/:roomId", async (req, res) => {
  try {
    const roomId = Number(req.params.roomId);

    if (!Number.isSafeInteger(roomId)) {
      return res.status(400).json({
        message: "Invalid room ID.",
      });
    }

    const reviews = await Review.find({ roomId })
      .sort({ createdAt: -1 })
      .lean();

    const total = reviews.length;

    const average = total
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / total
      : 0;

    return res.json({
      reviews,
      total,
      average: Number(average.toFixed(1)),
    });
  } catch (error) {
    console.error("Room review loading error:", error);

    return res.status(500).json({
      message: "Unable to load reviews for this room.",
    });
  }
});

// GET ALL REVIEWS
router.get("/", async (req, res) => {
  try {
    const reviews = await Review.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.json(reviews);
  } catch (error) {
    console.error("Review loading error:", error);

    return res.status(500).json({
      message: "Unable to load reviews.",
    });
  }
});

// SUBMIT A REVIEW
router.post("/", async (req, res) => {
  try {
    const { userId, bookingId, roomId, rating, comment } = req.body;

    const numericRoomId = Number(roomId);
    const numericRating = Number(rating);

    if (
      !mongoose.isValidObjectId(userId) ||
      !bookingId ||
      !Number.isSafeInteger(numericRoomId) ||
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5 ||
      typeof comment !== "string" ||
      !comment.trim()
    ) {
      return res.status(400).json({
        message: "Please provide valid review details.",
      });
    }

    // Allow reviews for paid bookings that are confirmed or completed.
    const booking = await Booking.findOne({
      bookingId: String(bookingId),
      userId,
      roomId: numericRoomId,
      status: { $in: ["Confirmed", "Completed"] },
      paymentStatus: "Paid",
    });

    if (!booking) {
      return res.status(403).json({
        message:
          "You can review this room after its payment is successful.",
      });
    }

    const review = await Review.create({
      userId: booking.userId,
      bookingId: String(booking.bookingId),
      roomId: numericRoomId,
      roomName: booking.roomName,
      guestName: booking.guestName,
      rating: numericRating,
      comment: comment.trim(),
    });

    return res.status(201).json({
      message: "Review submitted successfully!",
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This booking has already been reviewed.",
      });
    }

    console.error("Review submission error:", error);

    return res.status(500).json({
      message: "Unable to submit review right now.",
    });
  }
});

module.exports = router;
