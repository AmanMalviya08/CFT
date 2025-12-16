const mongoose = require("mongoose");

const requestLogSchma = new mongoose.Schema({
  UserId: { type: String, required: true },

  ipAddress: {
    type: String,
    required: true,
  },
  timestemp: {
    type: Date,
    default: Date.now,
    expires: 120,
  },
});

module.exports = mongoose.model("RequestLog", requestLogSchma);
