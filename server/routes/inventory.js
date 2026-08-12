const { Inventory } = require("../models/models");
module.exports = require("./crud")(Inventory, {
  readRoles: ["Admin", "Chef"],
  writeRoles: ["Admin"],
});
