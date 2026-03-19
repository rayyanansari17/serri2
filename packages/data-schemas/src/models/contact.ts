import contactSchema from '~/schema/contact';
import type { IContact } from '~/types/contact';

export function createContactModel(mongoose: typeof import('mongoose')) {
  return mongoose.models.Contact || mongoose.model<IContact>('Contact', contactSchema);
}
