import SQLite from 'react-native-sqlite-storage';

SQLite.DEBUG(false);
SQLite.enablePromise(true);

const DB_NAME = 'mhike.db';

export async function getDB() {
  return SQLite.openDatabase({ name: DB_NAME, location: 'default' });
}

// Ensure the hikes table contains all required columns. If new columns are missing, add them.
export async function initDB() {
  const db = await getDB();

  // Create base tables if missing
  await db.executeSql(
    `CREATE TABLE IF NOT EXISTS hikes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      location TEXT,
      date TEXT,
      parking TEXT,
      length TEXT,
      difficulty TEXT,
      description TEXT,
      trailType TEXT,
      photoUri TEXT,
      latitude REAL,
      longitude REAL
    );`
  );

  await db.executeSql(
    `CREATE TABLE IF NOT EXISTS observations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hikeId INTEGER,
      observation TEXT,
      time TEXT,
      comments TEXT,
      imageUri TEXT,
      createdAt TEXT
    );`
  );

  // Migration: ensure observations table has expected columns (for older DBs)
  const requiredObsCols = ['hikeId', 'observation', 'time', 'comments', 'imageUri', 'createdAt'];
  const resObs = await db.executeSql("PRAGMA table_info('observations')");
  const obsCols = new Set<string>();
  for (let i = 0; i < resObs[0].rows.length; i++) {
    obsCols.add(resObs[0].rows.item(i).name);
  }
  for (const col of requiredObsCols) {
    if (!obsCols.has(col)) {
      if (col === 'hikeId') {
        await db.executeSql(`ALTER TABLE observations ADD COLUMN ${col} INTEGER;`);
      } else {
        await db.executeSql(`ALTER TABLE observations ADD COLUMN ${col} TEXT;`);
      }
    }
  }
  // If older schema used 'note' column, copy its contents into 'observation' to preserve data.
  if (obsCols.has('note') && !obsCols.has('observation')) {
    try {
      await db.executeSql('UPDATE observations SET observation = note WHERE observation IS NULL AND note IS NOT NULL');
    } catch (e) {
      // ignore migration copy errors
    }
  }

  // Migration: ensure columns exist (for older DBs). SQLite supports ADD COLUMN.
  const requiredHikeCols = ['name', 'location', 'date', 'parking', 'length', 'difficulty', 'description', 'trailType', 'photoUri', 'latitude', 'longitude'];
  const res = await db.executeSql("PRAGMA table_info('hikes')");
  const cols = new Set<string>();
  for (let i = 0; i < res[0].rows.length; i++) {
    cols.add(res[0].rows.item(i).name);
  }
  for (const col of requiredHikeCols) {
    if (!cols.has(col)) {
      // choose appropriate type for numeric columns
      if (col === 'latitude' || col === 'longitude') {
        await db.executeSql(`ALTER TABLE hikes ADD COLUMN ${col} REAL;`);
      } else {
        await db.executeSql(`ALTER TABLE hikes ADD COLUMN ${col} TEXT;`);
      }
    }
  }

  return db;
}

export default {
  getDB,
  initDB,
};
