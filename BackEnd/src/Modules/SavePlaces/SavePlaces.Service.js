import { SavedPlace } from "../../Models/SavedPlace.js";
import { ApiError } from "../../Utils/ApiError.js";
import { divisionName, findPlace, places } from "../../Utils/Catalog.js";
import { assertObjectId } from "../../Utils/Helpers.js";

const serialize = (r) => {
  const place = findPlace(r.divisionId, r.placeName);
  return {
    id: String(r._id),
    divisionId: r.divisionId,
    divisionName: divisionName(r.divisionId),
    name: r.placeName,
    type: r.placeType,
    image: place?.image ?? null,
    description: place?.description ?? "",
    savedAt: r.createdAt
  };
};

export async function list(userId) {
  const rows = await SavedPlace.find({ user: userId }).sort({ createdAt: -1 });
  return { saved: rows.map(serialize) };
}

export async function available(userId) {
  const mine = new Set((await SavedPlace.find({ user: userId })).map((r) => `${r.divisionId}|${r.placeName}`));
  return { places: places.map((p) => ({ ...p, saved: mine.has(`${p.divisionId}|${p.name}`) })) };
}

export async function save(userId, { divisionId, name }) {
  const place = findPlace(divisionId, name);
  if (!place) throw new ApiError(404, "That place doesn't exist.");
  // Upsert makes saving idempotent.
  const row = await SavedPlace.findOneAndUpdate(
    { user: userId, divisionId: place.divisionId, placeName: place.name },
    { $setOnInsert: { placeType: place.type } },
    { upsert: true, new: true }
  );
  return { saved: serialize(row) };
}

export async function remove(userId, id) {
  const r = await SavedPlace.deleteOne({ _id: assertObjectId(id, "Saved place not found."), user: userId });
  if (!r.deletedCount) throw new ApiError(404, "Saved place not found.");
  return { deleted: true };
}
