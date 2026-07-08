import mongoose from "mongoose";

const agentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  imageUrl: { type: String, required: true },
});

const Agent = mongoose.model("Agent", agentSchema);

export default Agent;
