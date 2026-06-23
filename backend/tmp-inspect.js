const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
(async () => {
  const prisma = new PrismaClient();
  try {
    const docs = await prisma.document.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });
    console.log('DOCS:', JSON.stringify(docs, null, 2));
    const bucket = process.env.S3_BUCKET;
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey || !bucket) {
      console.error('Missing Supabase env vars');
      process.exit(1);
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data, error } = await supabase.storage.from(bucket).list('', { limit: 100, offset: 0 });
    console.log('BUCKET LIST ROOT:', error || JSON.stringify(data, null, 2));
    for (const item of data || []) {
      console.log('ITEM:', item);
    }
  } catch (err) {
    console.error(err);
  }
})();
