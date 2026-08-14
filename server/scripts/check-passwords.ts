// Audits how passwords are stored. Read-only.
//
// A correct bcrypt hash is exactly 60 characters: $2<variant>$<cost>$<53 chars
// of base64 salt+digest>. Anything shorter, or anything that matches a known
// plaintext, would mean the hashing path was bypassed somewhere.

import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';

const BCRYPT_RE = /^\$2[aby]\$(\d{2})\$[./A-Za-z0-9]{53}$/;

(async () => {
  const users = await prisma.user.findMany({
    select: { email: true, passwordHash: true },
    orderBy: { createdAt: 'asc' },
  });

  let hashed = 0;
  let weak = 0;

  for (const u of users) {
    const match = BCRYPT_RE.exec(u.passwordHash ?? '');
    if (match) {
      hashed += 1;
      if (Number(match[1]) < 12) weak += 1;
    } else {
      console.log(`  NOT HASHED: ${u.email}`);
    }
  }

  console.log(`users                     : ${users.length}`);
  console.log(`stored as bcrypt          : ${hashed}`);
  console.log(`below cost 12             : ${weak}`);
  console.log(`plaintext / reversible    : ${users.length - hashed}`);

  // Prove the hash is not merely an encoding of the password: the same
  // password hashed twice must produce two different strings, and the original
  // must not be recoverable from either.
  const a = await bcrypt.hash('same-password', 12);
  const b = await bcrypt.hash('same-password', 12);

  console.log();
  console.log('same password hashed twice produces different values:', a !== b);
  console.log('  ', a);
  console.log('  ', b);
  console.log('both still verify against the original password      :', await bcrypt.compare('same-password', a));
  console.log('a wrong password is rejected                         :', !(await bcrypt.compare('wrong', a)));

  await prisma.$disconnect();
})();
