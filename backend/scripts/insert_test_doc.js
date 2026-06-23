const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { randomUUID } = require('crypto');

(async () => {
  const fs = require('fs');
  const envPath = require('path').join(__dirname, '..', '.env');
  let dbUrl = process.env.DATABASE_URL;
  try {
    if (!dbUrl && fs.existsSync(envPath)) {
      const env = fs.readFileSync(envPath, 'utf8');
      const match = env.match(/DATABASE_URL\s*=\s*"?([^"\n]+)/);
      if (match) dbUrl = match[1].trim();
    }
  } catch (e) {
    // ignore and fallback to process.env
  }

  const prisma = new PrismaClient({
    adapter: dbUrl ? new PrismaPg(dbUrl) : undefined,
  });
  try {
    const orgId = 'dev-org';
    const userId = 'dev-user';

    await prisma.organization.upsert({
      where: { id: orgId },
      update: {},
      create: { id: orgId, name: orgId, slug: orgId },
    });

    await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        organizationId: orgId,
        email: 'dev@example.com',
        fullName: 'Dev User',
        role: 'VIEWER',
      },
    });

    const docId = randomUUID();
    const chunkId = randomUUID();

    await prisma.document.create({
      data: {
        id: docId,
        title: 'Test Document: Paris fact',
        filename: 'test-doc.txt',
        status: 'INDEXED',
        filePath: 'local/test-doc.txt',
        organization: { connect: { id: orgId } },
        creator: { connect: { id: userId } },
      },
    });

    // build zero vector of length 384
    const zeros = Array(384).fill(0).join(',');
    const vectorLiteral = `[${zeros}]::vector`;

    const text = 'Paris is the capital of France.';

    const raw = `INSERT INTO \\"DocumentChunk\\" (\\"id\\", \\\"documentId\\\", \\\"textContent\\\", \\\"embedding\\\", \\\"createdAt\\\", \\\"updatedAt\\\") VALUES (\\'${chunkId}\\', \\\"${docId}\\\", \\\"${text.replace(/"/g, '\\\\"')}\\\", ${vectorLiteral}, now(), now())`;

    // Use $executeRawUnsafe because we constructed the SQL string
    await prisma.$executeRawUnsafe(raw);

    console.log('Inserted test document:', docId);
  } catch (err) {
    console.error('Insert failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
