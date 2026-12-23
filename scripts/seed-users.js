// Ajoute 10 utilisateurs de démonstration. Usage : node scripts/seed-users.js
const { randomBytes, scryptSync } = require('crypto');
const mongoose = require('mongoose');

process.loadEnvFile('.env');

const PASSWORD = 'Demo1234!'; // démonstration uniquement

// même format que src/users/user.ts
function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

const names = [
  'Admin Demo', 'Ali Ben Salah', 'Sarra Trabelsi', 'Mehdi Gharbi', 'Ines Jlassi',
  'Youssef Hammami', 'Mariem Chaabane', 'Karim Bouazizi', 'Nour Ayari', 'Amine Mansouri',
];

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const users = mongoose.connection.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });
  let added = 0;
  for (const [i, name] of names.entries()) {
    const email = i === 0 ? 'admin@demo.tn' : `${name.split(' ')[0].toLowerCase()}@demo.tn`;
    const now = new Date();
    // un compte existant n'est pas modifié
    const result = await users.updateOne(
      { email },
      {
        $setOnInsert: {
          name,
          email,
          password: hashPassword(PASSWORD),
          role: i === 0 ? 'admin' : 'client',
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
    added += result.upsertedCount;
  }
  console.log(`${added} utilisateur(s) ajouté(s), total : ${await users.countDocuments()}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
