const express = require("express");
const router = express.Router();
const publicProductController = require(
    "../controllers/publicProductController"
);

router.get("/", publicProductController.getProducts);

module.exports = router;
