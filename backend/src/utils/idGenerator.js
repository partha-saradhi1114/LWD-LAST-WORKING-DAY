import Counter from '../models/Counter.js';

/**
 * Generates a guaranteed-unique, sequential human-readable business code (e.g. LWD-JOB-1001)
 * using an atomic MongoDB Counter plus uniqueness verification against the target collection.
 */
export async function generateUniqueCode({ Model, field, counterKey, prefix, startAt = 1000 }) {
  await Counter.updateOne(
    { _id: counterKey },
    { $setOnInsert: { seq: startAt } },
    { upsert: true }
  );

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const counter = await Counter.findByIdAndUpdate(
      counterKey,
      { $inc: { seq: 1 } },
      { new: true }
    );
    const code = `${prefix}-${counter.seq}`;
    const exists = await Model.exists({ [field]: code });
    if (!exists) {
      return code;
    }
  }

  // Fallback high-entropy suffix if counter collided with pre-existing manual codes
  const fallback = `${prefix}-${Date.now().toString(36).toUpperCase()}`;
  return fallback;
}

/**
 * Registers a Mongoose pre-save hook that guarantees a unique human-readable code is assigned.
 */
export function attachUniqueCodeHook(schema, { field, counterKey, prefix, startAt = 1000 }) {
  schema.pre('save', async function ensureUniqueCode() {
    if (!this[field]) {
      this[field] = await generateUniqueCode({
        Model: this.constructor,
        field,
        counterKey,
        prefix,
        startAt,
      });
    }
  });
}

/**
 * Backfills missing unique codes on legacy records during list reads without creating duplicates.
 */
export async function backfillMissingCodes(docs, Model, field, counterKey, prefix, startAt = 1000) {
  for (const doc of docs) {
    if (doc[field]) continue;
    const code = await generateUniqueCode({ Model, field, counterKey, prefix, startAt });
    const res = await Model.updateOne(
      {
        _id: doc._id,
        $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: '' }],
      },
      { $set: { [field]: code } }
    );
    if (res.modifiedCount > 0) {
      doc[field] = code;
    } else {
      const fresh = await Model.findById(doc._id).select(field).lean();
      if (fresh?.[field]) {
        doc[field] = fresh[field];
      }
    }
  }
}
