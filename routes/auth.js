// routes/auth.js
const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../lib/db');

const router = express.Router();

// GET /login
router.get('/login', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('login', { error: null });
});

// POST /login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  console.log('🔍 Intento de login:', email); // DEBUG

  try {
    const result = await pool.query(
      'SELECT * FROM usuarios WHERE email = $1 AND activo = true',
      [email]
    );

    console.log('📊 Usuarios encontrados:', result.rows.length); // DEBUG

    if (result.rows.length === 0) {
      console.log('❌ Usuario no encontrado'); // DEBUG
      return res.render('login', { error: 'Email o contraseña incorrectos' });
    }

    const user = result.rows[0];
    console.log('👤 Usuario encontrado:', user.email); // DEBUG
    console.log('🔑 Hash en BD:', user.password_hash.substring(0, 20) + '...'); // DEBUG

    const validPassword = await bcrypt.compare(password, user.password_hash);
    console.log('✅ Password válido:', validPassword); // DEBUG

    if (!validPassword) {
      console.log('❌ Password incorrecto'); // DEBUG
      return res.render('login', { error: 'Email o contraseña incorrectos' });
    }

    await pool.query(
      'UPDATE usuarios SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userNombre = user.nombre;
    req.session.userRol = user.rol;

    console.log('✅ Login exitoso'); // DEBUG
    res.redirect('/dashboard');
  } catch (error) {
    console.error('💥 Error en login:', error);
    res.render('login', { error: 'Error del servidor' });
  }
});

// GET /logout
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;