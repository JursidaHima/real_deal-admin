import mongoose from "mongoose";

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true },
  location: { type: String, required: true },
  type: { type: String, required: true }, //  "Condo", "House"
  status: { type: String, default: "Active" }, // "Active", "Draft"
  imageUrl: { type: String, required: true },
});

const Property = mongoose.model("Property", propertySchema);

export default Property;
