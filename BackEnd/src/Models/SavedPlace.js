import mongoose from "mongoose";

const { Schema } = mongoose;

const savedPlaceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    divisionId: { type: String, required: true },
    placeName: { type: String, required: true },
    placeType: { type: String, default: "" }
  },
  { timestamps: true }
);
savedPlaceSchema.index({ user: 1, divisionId: 1, placeName: 1 }, { unique: true });

export const SavedPlace = mongoose.models.SavedPlace || mongoose.model("SavedPlace", savedPlaceSchema);
