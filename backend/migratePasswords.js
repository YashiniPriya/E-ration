require("dotenv").config();
const db = require("./db");
const bcrypt = require("bcrypt");

const migratePasswords = async () => {
  const sql = "SELECT id, password FROM users WHERE password NOT LIKE '$2b$%'"; // Assuming bcrypt hashes start with $2b$

  db.query(sql, async (err, results) => {
    if (err) {
      console.error("Error fetching users:", err);
      return;
    }

    for (const user of results) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      const updateSql = "UPDATE users SET password = ? WHERE id = ?";
      db.query(updateSql, [hashedPassword, user.id], (err) => {
        if (err) {
          console.error("Error updating password for user", user.id, err);
        } else {
          console.log("Updated password for user", user.id);
        }
      });
    }
  });
};

migratePasswords();