SELECT "id", "filename", "status", "summary", "filePath", "createdAt" FROM "Document" ORDER BY "createdAt" DESC LIMIT 5;
SELECT "documentId", COUNT(*) AS chunk_count FROM "DocumentChunk" GROUP BY "documentId" ORDER BY chunk_count DESC LIMIT 10;
