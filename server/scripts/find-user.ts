import { createClient } from '@libsql/client';
import 'dotenv/config';

(async () => {
  const cloud = createClient({ url: process.env.DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });
  const { rows } = await cloud.execute(
    "SELECT email, passwordHash, createdAt FROM \"User\" WHERE email LIKE 'uisignup%' ORDER BY createdAt DESC LIMIT 1"
  );
  if (rows.length === 0) {
    console.log('NOT FOUND in Turso');
  } else {
    const u = rows[0];
    console.log('found in Turso:', u.email);
    console.log('  password stored as:', String(u.passwordHash).slice(0, 30) + '…', `(${String(u.passwordHash).length} chars)`);
    console.log('  plaintext present :', String(u.passwordHash).includes('ui-signup-123'));
  }
  const total = await cloud.execute('SELECT COUNT(*) AS n FROM "User"');
  console.log('total users in Turso:', total.rows[0].n);
  cloud.close();
})();
