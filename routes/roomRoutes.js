
const express = require("express");
const Room = require("../models/Room");

const router = express.Router();

// GET ALL ROOMS
router.get("/", async (req, res) => {
  try {
    const rooms = await Room.find().sort({ roomId: 1 });
    res.json(rooms);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// ADD ROOM
router.post("/", async (req, res) => {
  try {
    const { name, type, price, image, description, available } = req.body;

    // Validate required fields
    if (!name || !type || price === undefined || Number(price) <= 0) {
      return res.status(400).json({
        message: "Please provide a room name, type, and valid price.",
      });
    }

    // Generate the next numeric roomId
    const lastRoom = await Room.findOne().sort({ roomId: -1 });
    const nextRoomId = lastRoom ? lastRoom.roomId + 1 : 1;

    const newRoom = new Room({
      roomId: nextRoomId,
      name,
      type,
      price: Number(price),
      image: image || "",
      description: description || "",
      available: available !== false,
    });

    const savedRoom = await newRoom.save();

    res.status(201).json(savedRoom);
  } catch (error) {
    console.error("Error adding room:", error);

    res.status(400).json({
      message: error.code === 11000
        ? "Room ID already exists. Please try again."
        : error.message,
    });
  }
});

// DELETE ROOM
router.delete("/:id", async (req, res) => {
  try {
    const deletedRoom = await Room.findByIdAndDelete(req.params.id);

    if (!deletedRoom) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    res.json({
      message: "Room deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
