const express = require("express");
const router = express.Router();
const { verifyToken, verifyRole } = require("../middleware/authMiddleware");
const {
  addItem,
  getItems,
  requestRation,
  getRequests,
  updateStatus,
  addComplaint,
  getComplaints,
  searchRequests,
  searchComplaints,
  getUserHistory,
  getReceipt,
  getInventoryStatus
} = require("../controllers/rationController");

router.post("/add-item", verifyToken, verifyRole(["admin"]), addItem);
router.get("/items", getItems);
router.get("/inventory-status", getInventoryStatus);
router.post("/request-ration", verifyToken, verifyRole(["user"]), requestRation);
router.get("/requests", verifyToken, verifyRole(["admin", "distributor"]), getRequests);
router.get("/search-requests", verifyToken, verifyRole(["admin", "distributor"]), searchRequests);
router.post("/update-status", verifyToken, verifyRole(["distributor"]), updateStatus);
router.post("/complaint", verifyToken, verifyRole(["user"]), addComplaint);
router.get("/complaints", verifyToken, verifyRole(["admin"]), getComplaints);
router.get("/search-complaints", verifyToken, verifyRole(["admin"]), searchComplaints);
router.get("/user-history", verifyToken, verifyRole(["user"]), getUserHistory);
router.get("/receipt/:requestId", verifyToken, verifyRole(["user"]), getReceipt);

module.exports = router;