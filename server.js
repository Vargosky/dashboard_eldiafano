// server.js
const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const pool = require('./lib/db');
const authRoutes = require('./routes/auth');
const historiasRoutes = require('./routes/historias');
const { requireAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000, httpOnly: true }
}));

// Rutas
app.use('/', authRoutes);
app.use('/historias', requireAuth, historiasRoutes);

// Ruta raíz
app.get('/', (req, res) => {
  if (req.session.userId) {
    res.redirect('/dashboard');
  } else {
    res.redirect('/login');
  }
});

// Dashboard principal
// Dashboard principal
// Dashboard principal
// Dashboard principal
app.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const filtro = req.query.filtro || 'todas';
    
    let whereClause = "h.estado = 'activo' AND h.fecha > NOW() - INTERVAL '2 days'";
    
    if (filtro === 'sucias') {
      whereClause += " AND h.necesita_reproceso = true";
    } else if (filtro === 'limpias') {
      whereClause += " AND h.necesita_reproceso = false";
    }
    
    const result = await pool.query(`
      SELECT 
        h.*,
        COUNT(DISTINCT n.id)::int as total_noticias,
        COUNT(DISTINCT n.medio_id)::int as total_medios
      FROM historias h
      LEFT JOIN noticias n ON h.id = n.historia_id
      WHERE ${whereClause}
      GROUP BY h.id
      ORDER BY h.peso_relevancia DESC NULLS LAST
      LIMIT 50
    `);

    const statsRes = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE necesita_reproceso = true)::int as total_sucias,
        COUNT(*) FILTER (WHERE necesita_reproceso = false)::int as total_limpias,
        COUNT(*)::int as total_todas
      FROM historias
      WHERE estado = 'activo' 
        AND fecha > NOW() - INTERVAL '2 days'
    `);

    // NUEVO: Noticias recientes para panel derecho
    const noticiasRecientesRes = await pool.query(`
      SELECT 
        n.*,
        m.nombre as medio_nombre,
        TO_CHAR(n.created_at, 'YYYY-MM-DD') as fecha_str
      FROM noticias n
      JOIN medios m ON n.medio_id = m.id
      WHERE n.created_at > NOW() - INTERVAL '3 days'
      ORDER BY n.created_at DESC
      LIMIT 300
    `);

    // Medios para filtro
    const mediosRes = await pool.query('SELECT id, nombre FROM medios WHERE id IN (1,2,3,6,40) ORDER BY nombre');

    const stats = statsRes.rows[0];

    res.render('dashboard', {
      userNombre: req.session.userNombre,
      historias: result.rows,
      noticiasRecientes: noticiasRecientesRes.rows,
      medios: mediosRes.rows,
      filtro: filtro,
      totalSucias: stats.total_sucias,
      totalLimpias: stats.total_limpias,
      totalTodas: stats.total_todas
    });
  } catch (error) {
    console.error('Error:', error);
    res.send('Error al cargar historias');
  }
});

app.listen(PORT, () => {
  console.log(`✅ Dashboard: http://localhost:${PORT}`);
});