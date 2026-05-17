const db = require("../db");

exports.addItem = (req, res) => {
  const { item_name, quantity, price } = req.body;

  const sql = "INSERT INTO ration_items (item_name, quantity, price) VALUES (?, ?, ?)";

  db.query(sql, [item_name, quantity, price], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).send("Error adding item");
    }

    res.send("Ration item added successfully");
  });
};

exports.getItems = (req, res) => {
  const sql = "SELECT * FROM ration_items";

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send("Error fetching items");
    }

    res.json(results);
  });
};

exports.requestRation = (req, res) => {
  const { item_id, quantity } = req.body;
  const user_id = req.user.id;

  // First check if requested quantity is available
  const checkSql = "SELECT quantity FROM ration_items WHERE id = ?";
  
  db.query(checkSql, [item_id], (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Error checking item availability" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    const availableQuantity = results[0].quantity;

    if (quantity > availableQuantity) {
      return res.status(400).json({ 
        message: `Insufficient stock. Only ${availableQuantity} units available.` 
      });
    }

    // Proceed with request
    const insertSql = `
    INSERT INTO ration_requests (user_id, item_id, quantity)
    VALUES (?, ?, ?)
    `;

    db.query(insertSql, [user_id, item_id, quantity], (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Error requesting ration" });
      }
      res.json({ message: "Ration request submitted successfully" });
    });
  });
};

exports.getRequests = (req, res) => {

  const sql = `
  SELECT rr.id, u.name AS user_name, ri.item_name, rr.quantity, rr.status
  FROM ration_requests rr
  JOIN users u ON rr.user_id = u.id
  JOIN ration_items ri ON rr.item_id = ri.id
  `;

  db.query(sql, (err, results) => {

    if (err) {
      console.log(err);
      return res.status(500).send("Error fetching requests");
    }

    res.json(results);

  });

};
exports.updateStatus = (req, res) => {
  const { request_id, status } = req.body;

  // First get the request details to know quantity and item_id
  const getRequestSql = `
  SELECT item_id, quantity FROM ration_requests WHERE id = ?
  `;

  db.query(getRequestSql, [request_id], (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Error fetching request details" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Request not found" });
    }

    const { item_id, quantity } = results[0];

    // Update request status
    const updateStatusSql = `
    UPDATE ration_requests
    SET status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
    `;

    db.query(updateStatusSql, [status, request_id], (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Error updating status" });
      }

      // If status is delivered, reduce inventory
      if (status.toLowerCase() === "delivered") {
        const reduceInventorySql = `
        UPDATE ration_items
        SET quantity = quantity - ?
        WHERE id = ?
        `;

        db.query(reduceInventorySql, [quantity, item_id], (err, result) => {
          if (err) {
            console.log(err);
            return res.status(500).json({ message: "Error updating inventory" });
          }
          res.json({ message: "Status updated and inventory reduced successfully" });
        });
      } else if (status.toLowerCase() === "cancelled") {
        // If cancelled, restore inventory
        const restoreInventorySql = `
        UPDATE ration_items
        SET quantity = quantity + ?
        WHERE id = ?
        `;

        db.query(restoreInventorySql, [quantity, item_id], (err, result) => {
          if (err) {
            console.log(err);
            return res.status(500).json({ message: "Error restoring inventory" });
          }
          res.json({ message: "Status updated and inventory restored successfully" });
        });
      } else {
        res.json({ message: "Status updated successfully" });
      }
    });
  });
};

exports.addComplaint = (req, res) => {
  const { complaint } = req.body;
  const user_id = req.user.id;

  const sql = `
  INSERT INTO complaints (user_id, complaint)
  VALUES (?, ?)
  `;

  db.query(sql, [user_id, complaint], (err, result) => {
    if (err) {
      console.log(err);
      return res.status(500).send("Error submitting complaint");
    }
    res.send("Complaint submitted successfully");
  });
};
exports.getComplaints = (req, res) => {

  const sql = `
  SELECT c.id, u.name AS user_name, c.complaint, c.status, c.created_at
  FROM complaints c
  JOIN users u ON c.user_id = u.id
  `;

  db.query(sql, (err, results) => {

    if (err) {
      console.log(err);
      return res.status(500).send("Error fetching complaints");
    }

    res.json(results);

  });

};

// Search requests with filters
exports.searchRequests = (req, res) => {
  const { userName, itemName, status, startDate, endDate } = req.query;
  
  let sql = `
  SELECT rr.id, u.name AS user_name, ri.item_name, rr.quantity, rr.status, rr.created_at
  FROM ration_requests rr
  JOIN users u ON rr.user_id = u.id
  JOIN ration_items ri ON rr.item_id = ri.id
  WHERE 1=1
  `;
  
  const params = [];
  
  if (userName) {
    sql += ` AND u.name LIKE ?`;
    params.push(`%${userName}%`);
  }
  
  if (itemName) {
    sql += ` AND ri.item_name LIKE ?`;
    params.push(`%${itemName}%`);
  }
  
  if (status) {
    sql += ` AND rr.status = ?`;
    params.push(status);
  }
  
  if (startDate) {
    sql += ` AND DATE(rr.created_at) >= ?`;
    params.push(startDate);
  }
  
  if (endDate) {
    sql += ` AND DATE(rr.created_at) <= ?`;
    params.push(endDate);
  }
  
  sql += ` ORDER BY rr.created_at DESC`;
  
  db.query(sql, params, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).send("Error searching requests");
    }
    res.json(results);
  });
};

// Search complaints with filters
exports.searchComplaints = (req, res) => {
  const { userName, status, startDate, endDate } = req.query;
  
  let sql = `
  SELECT c.id, u.name AS user_name, c.complaint, c.status, c.created_at
  FROM complaints c
  JOIN users u ON c.user_id = u.id
  WHERE 1=1
  `;
  
  const params = [];
  
  if (userName) {
    sql += ` AND u.name LIKE ?`;
    params.push(`%${userName}%`);
  }
  
  if (status) {
    sql += ` AND c.status = ?`;
    params.push(status);
  }
  
  if (startDate) {
    sql += ` AND DATE(c.created_at) >= ?`;
    params.push(startDate);
  }
  
  if (endDate) {
    sql += ` AND DATE(c.created_at) <= ?`;
    params.push(endDate);
  }
  
  sql += ` ORDER BY c.created_at DESC`;
  
  db.query(sql, params, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).send("Error searching complaints");
    }
    res.json(results);
  });
};

// Get user's request history
exports.getUserHistory = (req, res) => {
  const userId = req.user.id;
  
  // Try main query first
  const sql = `
  SELECT rr.id, ri.item_name, rr.quantity, rr.status, 
         COALESCE(rr.created_at, NOW()) as created_at, 
         COALESCE(rr.updated_at, NOW()) as updated_at
  FROM ration_requests rr
  JOIN ration_items ri ON rr.item_id = ri.id
  WHERE rr.user_id = ?
  ORDER BY rr.id DESC
  `;
  
  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("Error in getUserHistory:", err);
      
      // Try fallback query without timestamp columns
      const fallbackSql = `
      SELECT rr.id, ri.item_name, rr.quantity, rr.status,
             NOW() as created_at,
             NOW() as updated_at
      FROM ration_requests rr
      JOIN ration_items ri ON rr.item_id = ri.id
      WHERE rr.user_id = ?
      ORDER BY rr.id DESC
      `;
      
      db.query(fallbackSql, [userId], (fallbackErr, fallbackResults) => {
        if (fallbackErr) {
          console.error("Error in fallback query:", fallbackErr);
          return res.status(500).json({ 
            error: "Error fetching history",
            details: fallbackErr.message 
          });
        }
        res.json(fallbackResults);
      });
      return;
    }
    res.json(results);
  });
};

// Get receipt for a request
exports.getReceipt = (req, res) => {
  const { requestId } = req.params;
  const userId = req.user.id;
  
  const sql = `
  SELECT rr.id, u.email, u.name AS user_name, ri.item_name, rr.quantity, ri.price, 
         (rr.quantity * ri.price) AS total_amount, rr.status, 
         COALESCE(rr.created_at, NOW()) as created_at, 
         COALESCE(rr.updated_at, NOW()) as updated_at
  FROM ration_requests rr
  JOIN users u ON rr.user_id = u.id
  JOIN ration_items ri ON rr.item_id = ri.id
  WHERE rr.id = ? AND rr.user_id = ?
  `;
  
  db.query(sql, [requestId, userId], (err, results) => {
    if (err) {
      console.error("Error in getReceipt:", err);
      
      // Try fallback query
      const fallbackSql = `
      SELECT rr.id, u.email, u.name AS user_name, ri.item_name, rr.quantity, ri.price, 
             (rr.quantity * ri.price) AS total_amount, rr.status,
             NOW() as created_at,
             NOW() as updated_at
      FROM ration_requests rr
      JOIN users u ON rr.user_id = u.id
      JOIN ration_items ri ON rr.item_id = ri.id
      WHERE rr.id = ? AND rr.user_id = ?
      `;
      
      db.query(fallbackSql, [requestId, userId], (fallbackErr, fallbackResults) => {
        if (fallbackErr) {
          console.error("Error in fallback receipt query:", fallbackErr);
          return res.status(500).json({ 
            error: "Error fetching receipt",
            details: fallbackErr.message 
          });
        }
        
        if (fallbackResults.length === 0) {
          return res.status(404).send("Receipt not found");
        }
        
        res.json(fallbackResults[0]);
      });
      return;
    }
    
    if (results.length === 0) {
      return res.status(404).send("Receipt not found");
    }
    
    res.json(results[0]);
  });
};

// Inventory status
exports.getInventoryStatus = (req, res) => {
  const sql = `
  SELECT id, item_name, quantity, price, 
         (SELECT COALESCE(SUM(quantity), 0) FROM ration_requests WHERE item_id = ration_items.id AND status != 'Cancelled') AS requested_quantity,
         (quantity - COALESCE((SELECT SUM(quantity) FROM ration_requests WHERE item_id = ration_items.id AND status IN ('Approved', 'Delivered')), 0)) AS available_quantity
  FROM ration_items
  `;
  
  db.query(sql, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).send("Error fetching inventory");
    }
    res.json(results);
  });
};