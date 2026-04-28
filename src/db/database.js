import * as SQLite from 'expo-sqlite';

let db;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('horgasz.db');
  }
  return db;
}

export async function initDatabase() {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS lakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS spots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lake_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      note TEXT,
      color TEXT DEFAULT '#e53e3e',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (lake_id) REFERENCES lakes(id) ON DELETE CASCADE
    );
  `);

  // Migration: add color column if missing (existing installs)
  const tableInfo = await db.getAllAsync('PRAGMA table_info(spots)');
  const hasColor = tableInfo.some((col) => col.name === 'color');
  if (!hasColor) {
    await db.execAsync("ALTER TABLE spots ADD COLUMN color TEXT DEFAULT '#e53e3e'");
  }
}

// Lakes
export async function getLakes() {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM lakes ORDER BY created_at DESC');
}

export async function addLake(name, description) {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO lakes (name, description, created_at) VALUES (?, ?, ?)',
    [name, description || '', Date.now()]
  );
  return result.lastInsertRowId;
}

export async function updateLake(id, name, description) {
  const db = await getDb();
  await db.runAsync(
    'UPDATE lakes SET name = ?, description = ? WHERE id = ?',
    [name, description || '', id]
  );
}

export async function deleteLake(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM lakes WHERE id = ?', [id]);
}

// Spots
export async function getSpots(lakeId) {
  const db = await getDb();
  return db.getAllAsync(
    'SELECT * FROM spots WHERE lake_id = ? ORDER BY created_at DESC',
    [lakeId]
  );
}

export async function addSpot(lakeId, name, latitude, longitude, note, color) {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO spots (lake_id, name, latitude, longitude, note, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [lakeId, name, latitude, longitude, note || '', color || '#e53e3e', Date.now()]
  );
  return result.lastInsertRowId;
}

export async function updateSpot(id, name, note, color) {
  const db = await getDb();
  await db.runAsync(
    'UPDATE spots SET name = ?, note = ?, color = ? WHERE id = ?',
    [name, note || '', color || '#e53e3e', id]
  );
}

export async function deleteSpot(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM spots WHERE id = ?', [id]);
}

// Export: all or selected lakes
export async function exportAllData(lakeIds = null) {
  const db = await getDb();
  const lakes = lakeIds && lakeIds.length > 0
    ? await db.getAllAsync(`SELECT * FROM lakes WHERE id IN (${lakeIds.join(',')}) ORDER BY created_at ASC`)
    : await db.getAllAsync('SELECT * FROM lakes ORDER BY created_at ASC');
  const result = [];
  for (const lake of lakes) {
    const spots = await db.getAllAsync(
      'SELECT name, latitude, longitude, note, color FROM spots WHERE lake_id = ? ORDER BY created_at ASC',
      [lake.id]
    );
    result.push({ name: lake.name, description: lake.description, spots });
  }
  return result;
}

// Import: insert lakes + spots, skip duplicates by name
export async function importData(lakes) {
  const db = await getDb();
  for (const lake of lakes) {
    const lakeId = await addLake(`${lake.name} (import)`, lake.description || '');
    for (const spot of lake.spots || []) {
      await addSpot(lakeId, spot.name, spot.latitude, spot.longitude, spot.note || '', spot.color || '#e53e3e');
    }
  }
}
