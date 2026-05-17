const db = require("./db");

// This script runs migrations automatically on server startup
const runMigrations = () => {
  console.log("Checking database schema...");

  // Check if created_at column exists in ration_requests
  const checkColumns = () => {
    db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'ration_requests' 
      AND COLUMN_NAME IN ('created_at', 'updated_at')
    `, (err, results) => {
      if (err) {
        console.error("Error checking columns:", err);
        return;
      }

      const hasCreatedAt = results.some(col => col.COLUMN_NAME === 'created_at');
      const hasUpdatedAt = results.some(col => col.COLUMN_NAME === 'updated_at');

      if (!hasCreatedAt || !hasUpdatedAt) {
        console.log("⚠️  Missing timestamp columns. Running migrations...");
        runColumnMigrations();
      } else {
        console.log("✅ Database schema is up to date");
      }
    });
  };

  // Run migrations
  const runColumnMigrations = () => {
    const migrations = [
      {
        name: "Add created_at to ration_requests",
        query: `ALTER TABLE ration_requests ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
        ignoreError: true // Ignore if already exists
      },
      {
        name: "Add updated_at to ration_requests",
        query: `ALTER TABLE ration_requests ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
        ignoreError: true
      },
      {
        name: "Add created_at to complaints",
        query: `ALTER TABLE complaints ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
        ignoreError: true
      },
      {
        name: "Add status to complaints",
        query: `ALTER TABLE complaints ADD COLUMN status VARCHAR(50) DEFAULT 'Open'`,
        ignoreError: true
      }
    ];

    let completed = 0;

    migrations.forEach(migration => {
      db.query(migration.query, (err, results) => {
        if (err) {
          if (migration.ignoreError && err.code === 'ER_DUP_FIELDNAME') {
            console.log(`✅ ${migration.name} (already exists)`);
          } else {
            console.error(`❌ ${migration.name}:`, err.message);
          }
        } else {
          console.log(`✅ ${migration.name}`);
        }
        
        completed++;
        if (completed === migrations.length) {
          console.log("✅ Database migrations completed!");
        }
      });
    });
  };

  // Start checking
  checkColumns();
};

module.exports = runMigrations;
