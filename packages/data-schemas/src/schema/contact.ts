import { Schema } from 'mongoose';
import type { IContact } from '~/types/contact';

const contactSchema: Schema<IContact> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      default: '',
    },
    company: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      default: '',
    },
    email: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      default: '',
    },
    attributes: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

// Indexes to speed up queries / retrievals.
// Use a text index to support unstructured searching across major fields.
contactSchema.index({
  name: 'text',
  company: 'text',
  role: 'text',
  notes: 'text'
});

export default contactSchema;
