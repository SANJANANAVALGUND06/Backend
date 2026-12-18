
const express = require("express");
const Booking = require("../models/Booking");
const Room = require("../models/Room");

const router = express.Router();

// CREATE A NEW BOOKING
router.post("/", async (req, res) => {
  try {
    const {
      userId,
      roomId,
      roomName,
      guestName,
      email,
      phone,
      checkIn,
      checkOut,
      checkInTime,
      checkOutTime,
      bookingType,
      guests,
      nights,
      pricePerNight,
      totalAmount,
    } = req.body;

    if (
      !userId ||
      roomId === undefined ||
      !roomName ||
      !guestName ||
      !email ||
      !phone ||
      !checkIn ||
      !checkOut ||
      guests === undefined ||
      nights === undefined ||
      pricePerNight === undefined ||
      totalAmount === undefined
    ) {
      return res.status(400).json({
        message: "Please fill all booking details",
      });
    }

    console.log("BOOKING REQUEST:", {
      bookingType,
      checkIn,
      checkOut,
      checkInTime,
      checkOutTime,
    });

    const normalizedBookingType = String(bookingType || "")
      .trim()
      .toLowerCase()
      .replace(/[\s_-]/g, "");

    const isOneDayBooking = normalizedBookingType === "oneday";
    const isOvernightBooking = normalizedBookingType === "overnight";

    if (!isOneDayBooking && !isOvernightBooking) {
      return res.status(400).json({
        message: "Please select a valid booking type",
      });
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      !datePattern.test(checkIn) ||
      !datePattern.test(checkOut)
    ) {
      return res.status(400).json({
        message: "Please select valid check-in and check-out dates",
      });
    }

    let startDate;
    let endDate;

    if (isOneDayBooking) {
      if (
        !checkInTime ||
        !checkOutTime ||
        !timePattern.test(checkInTime) ||
        !timePattern.test(checkOutTime)
      ) {
        return res.status(400).json({
          message: "Please select valid check-in and check-out times",
        });
      }

      if (checkIn !== checkOut) {
        return res.status(400).json({
          message: "One-day booking must use the same date",
        });
      }

      startDate = new Date(`${checkIn}T${checkInTime}:00`);
      endDate = new Date(`${checkOut}T${checkOutTime}:00`);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate <= startDate
      ) {
        return res.status(400).json({
          message: "Checkout time must be later than check-in time",
        });
      }
    } else {
      if (
        (checkInTime && !timePattern.test(checkInTime)) ||
        (checkOutTime && !timePattern.test(checkOutTime))
      ) {
        return res.status(400).json({
          message: "Please select valid check-in and check-out times",
        });
      }

      startDate = new Date(
        `${checkIn}T${checkInTime || "00:00"}:00`
      );
      endDate = new Date(
        `${checkOut}T${checkOutTime || "00:00"}:00`
      );

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate <= startDate
      ) {
        return res.status(400).json({
          message: "Please select valid check-in and check-out dates",
        });
      }
    }

    // FIND ROOM IN MONGODB
    const room = await Room.findOne({
      roomId: Number(roomId),
    });

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    if (!room.available) {
      return res.status(400).json({
        message: "This room is currently unavailable",
      });
    }

    // CHECK OVERLAPPING ACTIVE BOOKINGS
    const existingBooking = await Booking.findOne({
      roomId: Number(roomId),
      status: { $in: ["Pending", "Confirmed"] },
      checkIn: { $lt: endDate },
      checkOut: { $gt: startDate },
    });

    if (existingBooking) {
      return res.status(409).json({
        message:
          "This room is already booked for the selected dates and times. Please choose a different time.",
      });
    }

    const booking = new Booking({
      bookingId: "BK" + Date.now(),
      userId,
      roomId: Number(roomId),
      roomName,
      guestName,
      email,
      phone,
      bookingType: isOneDayBooking ? "One-Day" : "Overnight",
      checkIn: startDate,
      checkOut: endDate,
      checkInTime: checkInTime || "",
      checkOutTime: checkOutTime || "",
      guests: Number(guests),
      nights: Number(nights),
      pricePerNight: Number(pricePerNight),
      totalAmount: Number(totalAmount),
      status: "Pending",
      paymentStatus: "Pending",
    });

    await booking.save();

    return res.status(201).json({
      message: "Booking created successfully",
      booking,
    });
  } catch (error) {
    console.error("Booking Error:", error);

    return res.status(500).json({
      message: "Server error while creating booking",
    });
  }
});

// GET ALL BOOKINGS
router.get("/", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    return res.json(bookings);
  } catch (error) {
    console.error("Fetch bookings error:", error);

    return res.status(500).json({
      message: "Server error while fetching bookings",
    });
  }
});

// GET BOOKINGS FOR ONE USER
router.get("/user/:userId", async (req, res) => {
  try {
    const bookings = await Booking.find({
      userId: req.params.userId,
    }).sort({ createdAt: -1 });

    return res.json(bookings);
  } catch (error) {
    console.error("Fetch user bookings error:", error);

    return res.status(500).json({
      message: "Server error while fetching user bookings",
    });
  }
});

// UPDATE PAYMENT DETAILS
router.patch("/:id/payment", async (req, res) => {
  try {
    const { paymentMethod } = req.body;

    if (!["UPI", "Card", "Cash on Arrival"].includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method",
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (["Cancelled", "Completed"].includes(booking.status)) {
      return res.status(400).json({
        message: "Payment cannot be updated for this booking",
      });
    }

    booking.paymentMethod = paymentMethod;
    booking.paymentStatus = "Paid";
    booking.status = "Confirmed";

    await booking.save();

    return res.json({
      message: "Payment status updated successfully",
      booking,
    });
  } catch (error) {
    console.error("Payment update error:", error);

    return res.status(500).json({
      message: "Server error while updating payment",
    });
  }
});

// UPDATE BOOKING STATUS
router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Cancelled",
      "Completed",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid booking status",
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (["Pending", "Confirmed"].includes(status)) {
      const conflictingBooking = await Booking.findOne({
        _id: { $ne: booking._id },
        roomId: booking.roomId,
        status: { $in: ["Pending", "Confirmed"] },
        checkIn: { $lt: booking.checkOut },
        checkOut: { $gt: booking.checkIn },
      });

      if (conflictingBooking) {
        return res.status(409).json({
          message: "Another active booking already uses these dates",
        });
      }
    }

    booking.status = status;
    await booking.save();

    return res.json({
      message: "Booking status updated successfully",
      booking,
    });
  } catch (error) {
    console.error("Booking status update error:", error);

    return res.status(500).json({
      message: "Server error while updating booking",
    });
  }
});

module.exports = router;
