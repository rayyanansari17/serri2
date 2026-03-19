import type { Model, Types, FilterQuery } from 'mongoose';
import type { IContact } from 'librechat-data-schemas';

export class ContactService {
  constructor(private ContactModel: Model<IContact>) {}

  async listContacts(userId: string | Types.ObjectId, page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [contacts, total] = await Promise.all([
      this.ContactModel.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      this.ContactModel.countDocuments({ userId }),
    ]);
    return { contacts, total, page, limit };
  }

  async getContact(userId: string | Types.ObjectId, contactId: string | Types.ObjectId) {
    return this.ContactModel.findOne({ _id: contactId, userId }).lean();
  }

  async createContact(userId: string | Types.ObjectId, data: Partial<IContact>) {
    const contact = new this.ContactModel({ ...data, userId });
    return contact.save();
  }

  async batchCreateContacts(userId: string | Types.ObjectId, contacts: Partial<IContact>[]) {
    let insertedCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    try {
      const result = await this.ContactModel.insertMany(contacts, { ordered: false });
      insertedCount = result.length;
    } catch (err: any) {
      insertedCount = err.insertedDocs?.length || 0;
      failedCount = err.writeErrors?.length || 0;
      if (err.writeErrors) {
        errors.push(...err.writeErrors.slice(0, 10).map((e: any) => e.errmsg || e.message || 'Validation error'));
      } else {
        errors.push(err.message || 'Unknown error during bulk insert');
      }
    }

    return { insertedCount, failedCount, errors };
  }

  async searchContacts(userId: string | Types.ObjectId, query: string, limit = 5) {
    // Try text search fast-path first via our text indexes
    let results = await this.ContactModel.find(
      { userId, $text: { $search: query } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .lean();

    // If text search returned 0 (maybe partial matching or too vague), fallback to robust regex
    if (results.length === 0) {
      const escape = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Split query into significant words and try to match any across the core fields
      const words = query.split(/\\s+/).filter(w => w.length > 2).map(escape);
      if (words.length > 0) {
        const regexes = words.map(w => new RegExp(w, 'i'));
        const orClauses = regexes.flatMap(regex => [
          { name: { $regex: regex } },
          { company: { $regex: regex } },
          { role: { $regex: regex } },
          { notes: { $regex: regex } },
        ]);

        results = await this.ContactModel.find({
          userId,
          $or: orClauses
        })
          .limit(limit)
          .lean();
      }
    }

    return results;
  }
}
