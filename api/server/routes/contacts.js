const express = require('express');
const multer = require('multer');
const { createContactHandlers, ContactService } = require('@librechat/api');
const { Contact } = require('~/db/models');
const { requireJwtAuth } = require('~/server/middleware');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const contactService = new ContactService(Contact);
const handlers = createContactHandlers(contactService);

router.use(requireJwtAuth);

router.get('/', handlers.listContacts);
router.post('/', handlers.createContact);
router.post('/import', upload.single('file'), handlers.importContacts);
router.get('/search', handlers.searchContacts);
router.get('/:id', handlers.getContact);

module.exports = router;
