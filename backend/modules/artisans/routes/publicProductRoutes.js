const express = require("express");
const router = express.Router();
const publicProductController = require(
    "../controllers/publicProductController"
);

router.get("/", publicProductController.getProducts);
router.get("/:productId", publicProductController.getProductById);

module.exports = router;
