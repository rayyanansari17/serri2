import Papa from 'papaparse';
import type { IContact } from 'librechat-data-schemas/src/types/contact';

// The exact core fields from LibreChat's UI requirement:
const CORE_FIELDS = new Set([
  'id',
  'name',
  'company',
  'role',
  'email',
  'notes',
  'created_at',
  'createdAt',
]);

export function parseContactsCSV(csvString: string, userId: any): Partial<IContact>[] {
  const result = Papa.parse(csvString.trim(), {
    header: true,
    skipEmptyLines: true,
  });

  if (result.errors.length && !result.data.length) {
    throw new Error('Failed to parse CSV');
  }

  const contacts: Partial<IContact>[] = [];

  for (const row of result.data as Record<string, string>[]) {
    // Map dynamically
    const contact: Partial<IContact> = {
      userId,
      attributes: {},
    };

    for (const [key, rawValue] of Object.entries(row)) {
      const value = rawValue?.trim() || '';
      if (!value) continue;

      const lowerKey = key.toLowerCase().trim();

      if (lowerKey === 'name') contact.name = value;
      else if (lowerKey === 'company') contact.company = value;
      else if (lowerKey === 'role') contact.role = value;
      else if (lowerKey === 'email') contact.email = value;
      else if (lowerKey === 'notes') contact.notes = value;
      else if (lowerKey === 'created_at' || lowerKey === 'createdat') {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          contact.createdAt = date;
        }
      } else if (lowerKey === 'id') {
        // Just discard explicit ID to avoid mongo _id collisions unless necessary,
        // or put it in attributes to preserve source data.
        if (contact.attributes) {
          contact.attributes['source_id'] = value;
        }
      } else {
        // Everything else overflows into attributes
        if (contact.attributes) {
          contact.attributes[key.trim()] = value;
        }
      }
    }

    // Only add if it has at least some meaningful data
    if (contact.name || contact.email || contact.company || Object.keys(contact.attributes || {}).length > 0) {
      contacts.push(contact);
    }
  }

  return contacts;
}
