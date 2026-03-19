# Contact Workspace Integration for LibreChat

This feature integrates a dedicated Contact Workspace into LibreChat, allowing users to manage their professional network and leverage that data directly within chat interactions.

## Features
- **Contact Management**: Manual creation and viewing of contacts with core fields (Name, Company, Role, Email, Notes).
- **Dynamic Attributes**: Support for arbitrary fields from CSV imports, stored and displayed flexibly.
- **CSV Import**: Robust CSV parsing with automated field mapping and batch database insertion.
- **Chat Context Injection**: The assistant automatically detects contact-related queries and retrieves relevant contact data to provide informed responses.

---

## Architecture

### Backend (`packages/api` & `packages/data-schemas`)
- **Schema**: Mongoose-based `Contact` schema with a flexible `attributes` Map for non-standard fields.
- **Service Layer**: `ContactService` handles search (regex-based for fuzzy matching), batch creation, and retrieval logic.
- **CSV Parser**: Uses `papaparse` to normalize CSV data into the standard contact structure while preserving extra columns in the `attributes` field.

### Chat Integration (`api/server/middleware/buildEndpointOption.js`)
- Intercepts user messages before they reach the LLM.
- Analyzes queries for contact-related keywords.
- Augments the `systemMessage` with a formatted list of matching contacts, ensuring the LLM has zero-shot context about the people mentioned.

### Frontend (`client/src`)
- **Data Provider**: Fully integrated with React Query for efficient data fetching and mutations.
- **UI**: A modern, responsive workspace located at `/contacts`, accessible via the Account Settings menu.
- **Components**: Built using standard LibreChat UI components (`Button`, `Input`, `Label`, `Spinner`) for visual consistency.

---

## Setup & Implementation Notes

### Installation
1. Ensure dependencies are installed: `npm install`
2. Build the shared data provider: `npm run build:data-provider`
3. Start the application: `npm run backend:dev` & `npm run frontend:dev`

### Environment
Uses the existing MongoDB connection defined in your `.env` file.

---

## Design Questions & Answers

### 1. How would you scale the CSV import to handle 1M+ contacts?
- **Asynchronous Processing**: Move the processing to a background worker (e.g., BullMQ or Redis-backed queue) and return a Job ID to the frontend immediately.
- **Streaming Parser**: Instead of loading the entire CSV into memory, use a streaming parser to process chunks of 500-1000 records at a time.
- **Database Optimization**: 
    - Use `bulkWrite` for high-performance inserts. 
    - Temporarily disable indexes during massive imports (if acceptable) and rebuild them after.
    - Shard the MongoDB collection by `user` if the user base grows significantly.

### 2. How can we improve the relevance of contact retrieval in chat?
- **Vector Search (RAG)**: Replace the current regex/text search with a Vector database (e.g., Pinecone, Weaviate, or MongoDB Atlas Vector Search). Generate embeddings for contact records and the user's query to find semantically related contacts.
- **NER (Named Entity Recognition)**: Use a lightweight NLP model to specifically identify "Person" or "Organization" entities in the query before searching, reducing false positives.
- **Cross-Referencing**: If a contact is found, look for related contacts (same company, shared tags) to provide a more holistic context.

### 3. Are there any known limitations or trade-offs in your current approach?
- **Search Performance**: The current implementation uses regex as a fallback for fuzzy matching, which is O(n) and won't scale well to millions of contacts without proper indexing or full-text search.
- **Sync/Blocking**: CSV imports are currently handled synchronously within the request-response cycle. This is fine for small/medium files but will timeout for very large ones.
- **LLM Context Window**: We inject contact data into the system message. If a query matches many contacts, it could consume significant portions of the context window. Implementing a "Top K" limit and truncation is necessary.
- **UI Pagination**: The Current UI has basic pagination but lacks sorting/advanced filtering.

---

## Verification
- **CSV Import**: Tested with standard headers and arbitrary headers; extra data appears in "Other Attributes".
- **Chat**: Tested with queries like "Who is John from Acme?" -> LLM identifies John correctly using the injected system context.
- **Navigation**: Verified the link in Account Settings works as expected.
