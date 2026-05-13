import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

let dbInstance = null;

export const getDb = async () => {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('fueltracker_v3.db');
  }
  return dbInstance;
};

export const initDb = async () => {
  const db = await getDb();

  try {
    // Execute PRAGMAs separately to be safe on Android... Help? Need more research on this
    await db.execAsync('PRAGMA foreign_keys = ON;');

    // Create tables one by one instead of a single block to avoid multi-statement bugs, don't need to experience THAT again.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS Users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL
      );
    `);

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS Resources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        unit_of_measurement TEXT NOT NULL
      );
    `);

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS Locations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        address TEXT NOT NULL
      );
    `);

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS StorageTanks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        resource_id INTEGER NOT NULL,
        location_id INTEGER NOT NULL,
        capacity REAL NOT NULL,
        current_volume REAL NOT NULL,
        FOREIGN KEY(resource_id) REFERENCES Resources(id),
        FOREIGN KEY(location_id) REFERENCES Locations(id)
      );
    `);

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS Transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tank_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        transaction_type TEXT NOT NULL,
        date TEXT NOT NULL,
        recipient TEXT,
        FOREIGN KEY(tank_id) REFERENCES StorageTanks(id),
        FOREIGN KEY(user_id) REFERENCES Users(id)
      );
    `);

    // Check if it's necessary to seed data
    const usersCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM Users');
    if (usersCount && usersCount.count === 0) {
      await seedDatabase(db);
    }

    // Migration: Ensure recipient column exists (in case they came from v1)
    const tableInfo = await db.getAllAsync("PRAGMA table_info(Transactions)");
    const hasRecipient = tableInfo.some(col => col.name === 'recipient');
    if (!hasRecipient) {
      await db.execAsync("ALTER TABLE Transactions ADD COLUMN recipient TEXT;");
    }

  } catch (error) {
    console.error("Database init error:", error);
    throw error;
  }
};

const seedDatabase = async (db) => {
  try {
    // Insert Users
    await db.runAsync("INSERT INTO Users (username, password, role) VALUES ('admin', 'admin123', 'ADMIN')");
    await db.runAsync("INSERT INTO Users (username, password, role) VALUES ('operator1', 'pass', 'OPERATOR')");
    await db.runAsync("INSERT INTO Users (username, password, role) VALUES ('operator2', 'pass', 'OPERATOR')");

    // Insert Resources
    await db.runAsync("INSERT INTO Resources (name, unit_of_measurement) VALUES ('Crude Oil', 'Barrels')");
    await db.runAsync("INSERT INTO Resources (name, unit_of_measurement) VALUES ('Diesel', 'Gallons')");
    await db.runAsync("INSERT INTO Resources (name, unit_of_measurement) VALUES ('Gasoline', 'Gallons')");

    // Insert Locations
    await db.runAsync("INSERT INTO Locations (name, address) VALUES ('Main Depot', '123 Industrial Way')");
    await db.runAsync("INSERT INTO Locations (name, address) VALUES ('North Station', '456 Northern Blvd')");

    // Insert Storage Tanks
    await db.runAsync("INSERT INTO StorageTanks (resource_id, location_id, capacity, current_volume) VALUES (1, 1, 10000, 5000)");
    await db.runAsync("INSERT INTO StorageTanks (resource_id, location_id, capacity, current_volume) VALUES (2, 1, 5000, 1000)");
    await db.runAsync("INSERT INTO StorageTanks (resource_id, location_id, capacity, current_volume) VALUES (3, 2, 8000, 7500)");

    const now = new Date().toISOString();
    await db.runAsync("INSERT INTO Transactions (tank_id, user_id, amount, transaction_type, date, recipient) VALUES (1, 1, 500, 'REMOVE', ?, 'Shell')", [now]);
  } catch (e) {
    console.error("Seeding failed:", e);
  }
};

export const authenticateUser = async (username, password) => {
  const db = await getDb();
  return await db.getFirstAsync("SELECT id, username, role FROM Users WHERE username = ? AND password = ?", [username || '', password || '']);
};

export const createUser = async (username, password, role = 'OPERATOR') => {
  const db = await getDb();
  const existingUser = await db.getFirstAsync("SELECT id FROM Users WHERE username = ?", [username || '']);
  if (existingUser) {
    throw new Error('Username already exists');
  }
  await db.runAsync("INSERT INTO Users (username, password, role) VALUES (?, ?, ?)", [username || '', password || '', role || 'OPERATOR']);
  return await authenticateUser(username, password);
};

export const addTransaction = async (tank_id, user_id, amount, type, recipient = null) => {
  const db = await getDb();
  const date = new Date().toISOString();

  const safeTankId = Number(tank_id) || 0;
  const safeUserId = Number(user_id) || 0;
  const safeAmount = Number(amount) || 0;
  const safeType = type || 'REMOVE';
  const safeRecipient = recipient || '';

  await db.runAsync(
    "INSERT INTO Transactions (tank_id, user_id, amount, transaction_type, date, recipient) VALUES (?, ?, ?, ?, ?, ?)",
    [safeTankId, safeUserId, safeAmount, safeType, date, safeRecipient]
  );

  if (safeType === 'ADD') {
    await db.runAsync("UPDATE StorageTanks SET current_volume = current_volume + ? WHERE id = ?", [safeAmount, safeTankId]);
  } else {
    await db.runAsync("UPDATE StorageTanks SET current_volume = current_volume - ? WHERE id = ?", [safeAmount, safeTankId]);
  }
};

export const getDashboardStats = async () => {
  const db = await getDb();
  const totalVolumeRow = await db.getFirstAsync("SELECT SUM(current_volume) as totalVolume, SUM(capacity) as totalCapacity FROM StorageTanks");
  const avgTransactionRow = await db.getFirstAsync("SELECT AVG(amount) as avgAmount FROM Transactions");
  const maxMinRow = await db.getFirstAsync("SELECT MAX(current_volume) as maxVolume, MIN(current_volume) as minVolume FROM StorageTanks");
  const transactionCountRow = await db.getFirstAsync("SELECT COUNT(id) as totalTransactions FROM Transactions");


  const topResourceRow = await db.getFirstAsync(`
    SELECT name FROM Resources WHERE id = (
      SELECT resource_id FROM StorageTanks WHERE id = (
        SELECT tank_id FROM Transactions GROUP BY tank_id ORDER BY COUNT(*) DESC LIMIT 1
      )
    )
  `);

  return {
    totalVolume: totalVolumeRow?.totalVolume || 0,
    totalCapacity: totalVolumeRow?.totalCapacity || 0,
    avgTransactionAmount: avgTransactionRow?.avgAmount || 0,
    maxTankVolume: maxMinRow?.maxVolume || 0,
    minTankVolume: maxMinRow?.minVolume || 0,
    totalTransactions: transactionCountRow?.totalTransactions || 0,
    topResource: topResourceRow?.name || 'N/A'
  };
};

export const getFullReport = async () => {
  const db = await getDb();
  return await db.getAllAsync(`
    SELECT 
      t.id as transaction_id, 
      t.tank_id,
      t.amount, 
      t.transaction_type, 
      t.date,
      t.recipient,
      u.username,
      r.name as resource_name,
      r.unit_of_measurement,
      l.name as location_name
    FROM Transactions t
    JOIN Users u ON t.user_id = u.id
    JOIN StorageTanks st ON t.tank_id = st.id
    JOIN Resources r ON st.resource_id = r.id
    JOIN Locations l ON st.location_id = l.id
    ORDER BY t.date DESC
  `);
};

export const getTanksBelowAverage = async () => {
  const db = await getDb();
  return await db.getAllAsync(`
    SELECT st.id, r.name as resource_name, st.current_volume, st.capacity
    FROM StorageTanks st
    JOIN Resources r ON st.resource_id = r.id
    WHERE st.current_volume < (SELECT AVG(current_volume) FROM StorageTanks)
  `);
};

export const getLatestTransactionUser = async () => {
  const db = await getDb();
  return await db.getFirstAsync(`
    SELECT username, role
    FROM Users
    WHERE id = (
      SELECT user_id 
      FROM Transactions 
      ORDER BY date DESC 
      LIMIT 1
    )
  `);
};

export const getMonthlyTransactionStats = async () => {
  const db = await getDb();
  return await db.getAllAsync(`
    WITH MonthlyStats AS (
      SELECT 
        strftime('%Y-%m', date) as month,
        SUM(CASE WHEN transaction_type = 'ADD' THEN amount ELSE 0 END) as total_added,
        SUM(CASE WHEN transaction_type = 'REMOVE' THEN amount ELSE 0 END) as total_removed
      FROM Transactions
      GROUP BY strftime('%Y-%m', date)
    )
    SELECT month, total_added, total_removed, (total_added - total_removed) as net_change
    FROM MonthlyStats
    ORDER BY month DESC
  `);
};

export const getStorageTanks = async () => {
  const db = await getDb();
  return await db.getAllAsync(`
    SELECT st.id, st.capacity, st.current_volume, r.name as resource_name, r.unit_of_measurement, l.name as location_name
    FROM StorageTanks st
    JOIN Resources r ON st.resource_id = r.id
    JOIN Locations l ON st.location_id = l.id
  `);
};

export const deleteTransaction = async (transaction_id, amount, type, tank_id) => {
  const db = await getDb();
  if (type === 'ADD') {
    await db.runAsync("UPDATE StorageTanks SET current_volume = current_volume - ? WHERE id = ?", [amount, tank_id]);
  } else {
    await db.runAsync("UPDATE StorageTanks SET current_volume = current_volume + ? WHERE id = ?", [amount, tank_id]);
  }
  await db.runAsync("DELETE FROM Transactions WHERE id = ?", [transaction_id]);
};

export const updateTankCapacity = async (tank_id, new_capacity) => {
  const db = await getDb();
  await db.runAsync("UPDATE StorageTanks SET capacity = ? WHERE id = ?", [new_capacity, tank_id]);
};

export const getOrCreateLocation = async (name, address = 'TBD') => {
  const db = await getDb();
  const existing = await db.getFirstAsync("SELECT id FROM Locations WHERE name COLLATE NOCASE = ?", [name]);
  if (existing) return existing.id;
  const result = await db.runAsync("INSERT INTO Locations (name, address) VALUES (?, ?)", [name, address]);
  return result.lastInsertRowId;
};

export const getOrCreateResource = async (name, unit) => {
  const db = await getDb();
  const existing = await db.getFirstAsync("SELECT id FROM Resources WHERE name COLLATE NOCASE = ?", [name]);
  if (existing) return existing.id;
  const result = await db.runAsync("INSERT INTO Resources (name, unit_of_measurement) VALUES (?, ?)", [name, unit]);
  return result.lastInsertRowId;
};

export const createStorageTank = async (resource_id, location_id, capacity, initial_volume) => {
  const db = await getDb();
  await db.runAsync(
    "INSERT INTO StorageTanks (resource_id, location_id, capacity, current_volume) VALUES (?, ?, ?, ?)",
    [resource_id, location_id, capacity, initial_volume]
  );
};

// Update a resource (tank) name
export const updateResourceName = async (resource_id, newName) => {
  const db = await getDb();
  await db.runAsync("UPDATE Resources SET name = ? WHERE id = ?", [newName, resource_id]);
};

export const exportDatabase = async () => {
  try {
    const dbPath = FileSystem.documentDirectory + 'SQLite/fueltracker_v3.db';
    const timestamp = new Date().getTime();
    const exportPath = FileSystem.documentDirectory + `fueltracker_export_${timestamp}.db`;

    // Check if the database file exists
    const dbInfo = await FileSystem.getInfoAsync(dbPath);
    if (!dbInfo.exists) {
      throw new Error('Database file not found');
    }

    // Copy the database to the export location
    await FileSystem.copyAsync({
      from: dbPath,
      to: exportPath,
    });

    // Share the exported file
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(exportPath, {
        mimeType: 'application/octet-stream',
        dialogTitle: 'Export Fuel Tracker Database',
      });
    } else {
      // If sharing not available, return the path for manual access
      return exportPath;
    }
  } catch (error) {
    console.error('Error exporting database:', error);
    throw error;
  }
};

// Update a tank's resource name directly
export const updateTankName = async (tank_id, newName) => {
  const db = await getDb();
  // Find the related resource id
  const result = await db.getFirstAsync("SELECT resource_id FROM StorageTanks WHERE id = ?", [tank_id]);
  if (result && result.resource_id) {
    await db.runAsync("UPDATE Resources SET name = ? WHERE id = ?", [newName, result.resource_id]);
  } else {
    throw new Error('Tank not found or missing resource');
  }
};
