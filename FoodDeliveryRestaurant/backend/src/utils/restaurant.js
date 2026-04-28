const { query } = require('../db');

async function resolveRestaurantForUser(userId, preferredRestaurantId) {
  if (preferredRestaurantId) {
    const rows = await query(
      `SELECT id, owner_id, name
       FROM restaurants
       WHERE id = ?
       LIMIT 1`,
      [preferredRestaurantId]
    );
    if (rows.length) return rows[0];
  }

  const owned = await query(
    `SELECT id, owner_id, name
     FROM restaurants
     WHERE owner_id = ?
     ORDER BY created_at ASC
     LIMIT 1`,
    [userId]
  );
  if (owned.length) return owned[0];

  const staffed = await query(
    `SELECT r.id, r.owner_id, r.name
     FROM restaurant_staff rs
     INNER JOIN restaurants r ON r.id = rs.restaurant_id
     WHERE rs.user_id = ?
     ORDER BY rs.created_at ASC
     LIMIT 1`,
    [userId]
  );
  if (staffed.length) return staffed[0];

  return null;
}

module.exports = { resolveRestaurantForUser };
