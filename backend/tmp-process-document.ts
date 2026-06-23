import 'dotenv/config';
import { PrismaService } from './src/core/prisma/prisma.service';
import { IngestionService } from './src/modules/documents/ingestion/ingestion.service';

(async () => {
  try {
    const prisma = new PrismaService();
    const ingestion = new IngestionService(prisma);
    const documentId = 'd5234ae0-5f73-4163-96d5-f6af1c40f92e';
    await ingestion.processDocument(documentId, 'uploads/dev-org/3450ad30-f85d-4a23-a492-969cd16cd2bc.pdf');
    console.log('Finished ingestion run');
  } catch (error) {
    console.error(error);
  }
})();
