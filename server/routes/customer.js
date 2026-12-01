const express = require("express");
const router = express.Router();
const customercontroller = require("../controller/customer");

router.post("/auth/google", customercontroller.googlelogin);

router.post("/auth/signup", customercontroller.signup);

router.post("/auth/login", customercontroller.login);

module.exports = router;