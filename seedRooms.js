
const mongoose = require("mongoose");
require("dotenv").config();

const Room = require("./models/Room");

const rooms = [
  {
    roomId: 1,
    name: "Deluxe Room",
    type: "Deluxe",
    price: 2500,
    description: "Comfortable deluxe room for 2 guests",
    available: true
  },
  {
    roomId: 2,
    name: "Standard Room",
    type: "Standard",
    price: 1800,
    description: "Simple and comfortable room for 2 guests",
    available: true
  },
  {
    roomId: 3,
    name: "Executive Room",
    type: "Executive",
    price: 3500,
    description: "Executive room for 2 guests",
    available: true
  },
  {
    roomId: 4,
    name: "Family Room",
    type: "Family",
    price: 4200,
    description: "Spacious family room for 4 guests",
    available: true
  },
  {
    roomId: 5,
    name: "Luxury Suite",
    type: "Suite",
    price: 6000,
    description: "Luxury suite for 4 guests",
    available: true
  },
  {
    roomId: 6,
    name: "Premium Suite",
    type: "Premium Suite",
    price: 7500,
    description: "Premium suite for 4 guests",
    available: true
  },
  {
    roomId: 7,
    name: "Presidential Suite",
    type: "Presidential Suite",
    price: 10000,
    description: "Spacious presidential suite for 4 guests",
    available: true
  }
];

async function seedRooms() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    // Add roomId to the existing Room schema before seeding.
    // Existing rooms are preserved; matching names are skipped.
    for (const roomData of rooms) {
      const existingRoom = await Room.findOne({
        name: roomData.name
      });

      if (!existingRoom) {
        await Room.create(roomData);
        console.log("Added:", roomData.name);
      } else {
        console.log("Already exists:", roomData.name);
      }
    }

    console.log("Room seeding completed.");
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedRooms();
