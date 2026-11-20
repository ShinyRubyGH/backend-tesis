const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:1234@localhost:5432/postgres' });

const mapping = [
  { oldName: 'ola', newName: 'Subterráneo -1', desc: 'Sector Subterráneo Nivel -1' },
  { oldName: 'Principal', newName: 'Nivel 1 (Principal)', desc: 'Sector Nivel 1 (Acceso Principal)' },
  { oldName: 'Piso 2', newName: 'Nivel 2', desc: 'Sector Nivel 2' },
  { oldName: 'El pulento', newName: 'Subterráneo -2', desc: 'Sector Subterráneo Nivel -2' },
  { oldName: 'Vios', newName: 'Nivel 3 (Terraza)', desc: 'Sector Nivel 3 (Terraza)' }
];

async function updateFloors() {
  console.log('Iniciando actualización de nombres de pisos a estándar profesional mall...');
  
  for (const m of mapping) {
    // 1. locations
    const locRes = await pool.query(
      'UPDATE "locations" SET name = $1, description = $2 WHERE name = $3',
      [m.newName, m.desc, m.oldName]
    );
    console.log(`[locations] ${m.oldName} -> ${m.newName} (${locRes.rowCount} filas)`);

    // 2. parking_spaces
    const spaceRes = await pool.query(
      'UPDATE "parking_spaces" SET "parkingName" = $1 WHERE "parkingName" = $2',
      [m.newName, m.oldName]
    );
    console.log(`[parking_spaces] ${m.oldName} -> ${m.newName} (${spaceRes.rowCount} filas)`);

    // 3. parking_histories
    const histRes = await pool.query(
      'UPDATE "parking_histories" SET "parkingName" = $1 WHERE "parkingName" = $2',
      [m.newName, m.oldName]
    );
    console.log(`[parking_histories] ${m.oldName} -> ${m.newName} (${histRes.rowCount} filas)`);
  }

  // Verificación final
  const res = await pool.query('SELECT "parkingName", count(*) as total, count(*) filter (where status = \'free_space\') as libres, count(*) filter (where status = \'occupied_space\') as ocupadas FROM "parking_spaces" GROUP BY "parkingName" ORDER BY total DESC');
  console.log('\nSectores actualizados en la base de datos:');
  console.log(JSON.stringify(res.rows, null, 2));

  await pool.end();
}

updateFloors().catch(err => {
  console.error('Error al actualizar pisos:', err);
  pool.end();
});
