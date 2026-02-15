// routes/historias.js
const express = require('express');
const pool = require('../lib/db');

const router = express.Router();

// GET /historias/:id - Ver detalle

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const historiaRes = await pool.query('SELECT * FROM historias WHERE id = $1', [id]);
    
    const noticiasRes = await pool.query(`
      SELECT n.*, m.nombre as medio_nombre
      FROM noticias n
      JOIN medios m ON n.medio_id = m.id
      WHERE n.historia_id = $1
      ORDER BY n.created_at DESC
    `, [id]);
    
    // Traer TODAS las noticias recientes (últimas 300)
    const todasNoticiasRes = await pool.query(`
      SELECT n.*, m.nombre as medio_nombre
      FROM noticias n
      JOIN medios m ON n.medio_id = m.id
      WHERE n.created_at > NOW() - INTERVAL '3 days'
      ORDER BY n.created_at DESC
      LIMIT 300
    `);
    
    // Traer medios para filtro
    const mediosRes = await pool.query('SELECT id, nombre FROM medios WHERE id IN (1,2,3,6,40) ORDER BY nombre');
    
    res.render('historia-detail', {
      historia: historiaRes.rows[0],
      noticias: noticiasRes.rows,
      todasNoticias: todasNoticiasRes.rows,
      medios: mediosRes.rows
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).send('Error del servidor');
  }
});

// POST /historias/:id/peso - Ajustar peso
router.post('/:id/peso', async (req, res) => {
  try {
    const { id } = req.params;
    const { delta } = req.body;
    
    await pool.query(
      'UPDATE historias SET peso_relevancia = GREATEST(0, peso_relevancia + $1) WHERE id = $2',
      [parseFloat(delta), id]
    );
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error:', error);
    res.redirect('/dashboard');
  }
});

// POST /historias/:id/desvincular - Desvincular noticia
router.post('/:id/desvincular', async (req, res) => {
  try {
    const { id } = req.params;
    const { noticia_id } = req.body;
    
    await pool.query(
      'UPDATE noticias SET historia_id = NULL WHERE id = $1',
      [noticia_id]
    );
    
    res.redirect(`/historias/${id}`);
  } catch (error) {
    console.error('Error:', error);
    res.redirect(`/historias/${id}`);
  }
});

// POST /historias/:id/agregar-noticia - Agregar noticia manual
router.post('/:id/agregar-noticia', async (req, res) => {
  try {
    const { id } = req.params;
    const { noticia_id } = req.body;
    
    await pool.query(
      'UPDATE noticias SET historia_id = $1 WHERE id = $2',
      [id, noticia_id]
    );
    
    res.redirect(`/historias/${id}`);
  } catch (error) {
    console.error('Error:', error);
    res.redirect(`/historias/${id}`);
  }
});

// POST /historias/:id/fusionar - Fusionar con otra historia
// router.post('/:id/fusionar', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { historia_destino_id } = req.body;
    
//     // Mover todas las noticias a la historia destino
//     await pool.query(
//       'UPDATE noticias SET historia_id = $1 WHERE historia_id = $2',
//       [historia_destino_id, id]
//     );
    
//     // Marcar historia como inactiva
//     await pool.query(
//       'UPDATE historias SET estado = $1 WHERE id = $2',
//       ['inactivo', id]
//     );
    
//     res.redirect('/dashboard');
//   } catch (error) {
//     console.error('Error:', error);
//     res.redirect(`/historias/${id}`);
//   }
// });

// POST /historias/:id/fusionar - Fusionar con otra historia
router.post('/:id/fusionar', async (req, res) => {
  try {
    const { id } = req.params;
    const { historia_destino_id } = req.body;
    
    console.log(`🔀 Fusionando historia ${id} → ${historia_destino_id}`);
    
    // Mover todas las noticias a la historia destino
    await pool.query(
      'UPDATE noticias SET historia_id = $1 WHERE historia_id = $2',
      [historia_destino_id, id]
    );
    
    // Marcar historia destino como SUCIA para que workflow 3 la reprocese
    await pool.query(
      'UPDATE historias SET necesita_reproceso = true WHERE id = $1',
      [historia_destino_id]
    );
    
    // Marcar historia origen como inactiva
    await pool.query(
      'UPDATE historias SET estado = $1 WHERE id = $2',
      ['inactivo', id]
    );
    
    console.log('✅ Historias fusionadas exitosamente');
    res.redirect('/dashboard');
  } catch (error) {
    console.error('❌ Error fusionando:', error);
    res.redirect(`/historias/${id}`);
  }
});


// POST /historias/:id/marcar-limpia
router.post('/:id/marcar-limpia', async (req, res) => {
  try {
    const { id } = req.params;
    
    await pool.query(
      'UPDATE historias SET necesita_reproceso = false WHERE id = $1',
      [id]
    );
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error:', error);
    res.redirect('/dashboard');
  }
});

// POST /historias/:id/marcar-sucia
router.post('/:id/marcar-sucia', async (req, res) => {
  try {
    const { id } = req.params;
    
    await pool.query(
      'UPDATE historias SET necesita_reproceso = true WHERE id = $1',
      [id]
    );
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error:', error);
    res.redirect('/dashboard');
  }
});


module.exports = router;