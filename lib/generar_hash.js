const bcrypt = require('bcrypt');

async function generarHash() {
  // Cambia este password
  const passwords = [
    'admin123',
    'editor123', 
    'viewer123'
  ];

  console.log('\n🔑 HASHES GENERADOS:\n');
  
  for (const password of passwords) {
    const hash = await bcrypt.hash(password, 10);
    console.log(`Password: ${password}`);
    console.log(`Hash:     ${hash}`);
    console.log('');
  }
}

generarHash();