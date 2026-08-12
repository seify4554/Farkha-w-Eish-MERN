const { Category } = require("../models/models");
module.exports = require("./crud")(Category, {
  readRoles: ["Admin", "Cashier", "Chef", "Employee"],
  writeRoles: ["Admin"],
});
