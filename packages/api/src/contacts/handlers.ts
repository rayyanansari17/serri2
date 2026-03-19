import { logger } from '@librechat/data-schemas';
import { parseContactsCSV } from './csv';
import type { ContactService } from './service';
import type { Request, Response } from 'express';

// Ensure generic Request interface has user injected
interface AuthRequest extends Request {
  user?: { id: string };
  file?: { buffer: Buffer };
}

export function createContactHandlers(service: ContactService) {
  return {
    listContacts: async (req: AuthRequest, res: Response) => {
      try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).send('Unauthorized');
        const page = parseInt(req.query.page as string, 10) || 1;
        const limit = parseInt(req.query.limit as string, 10) || 50;

        const result = await service.listContacts(userId, page, limit);
        res.json(result);
      } catch (err) {
        logger.error('Error listing contacts', err);
        res.status(500).json({ message: 'Error listing contacts' });
      }
    },

    getContact: async (req: AuthRequest, res: Response) => {
      try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).send('Unauthorized');
        const contactId = req.params.id;
        const contact = await service.getContact(userId, contactId);
        if (!contact) {
          return res.status(404).json({ message: 'Contact not found' });
        }
        res.json(contact);
      } catch (err) {
        logger.error('Error getting contact', err);
        res.status(500).json({ message: 'Error getting contact' });
      }
    },

    createContact: async (req: AuthRequest, res: Response) => {
      try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).send('Unauthorized');
        const contact = await service.createContact(userId, req.body);
        res.status(201).json(contact);
      } catch (err) {
        logger.error('Error creating contact', err);
        res.status(500).json({ message: 'Error creating contact' });
      }
    },

    importContacts: async (req: AuthRequest, res: Response) => {
      try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).send('Unauthorized');
        const file = req.file;
        if (!file || !file.buffer) {
          return res.status(400).json({ message: 'No file uploaded' });
        }

        const csvString = file.buffer.toString('utf-8');
        const parsedContacts = parseContactsCSV(csvString, userId);

        if (parsedContacts.length === 0) {
          return res.status(400).json({ message: 'No valid contacts found in CSV' });
        }

        const result = await service.batchCreateContacts(userId, parsedContacts);
        res.json(result);
      } catch (err: any) {
        logger.error('Error importing contacts', err);
        res.status(500).json({ message: err.message || 'Error importing contacts' });
      }
    },

    searchContacts: async (req: AuthRequest, res: Response) => {
      try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).send('Unauthorized');
        const query = req.query.q as string;
        if (!query) return res.json([]);

        const results = await service.searchContacts(userId, query);
        res.json(results);
      } catch (err) {
        logger.error('Error searching contacts', err);
        res.status(500).json({ message: 'Error searching contacts' });
      }
    },
  };
}
