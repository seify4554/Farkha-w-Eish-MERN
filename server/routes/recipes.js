const { Recipe } = require("../models/models");
module.exports = require("./crud")(Recipe, {
  populate: ["menuItem", "ingredients.inventoryItem"],
  readRoles: ["Admin", "Chef"],
  writeRoles: ["Admin"],
});
