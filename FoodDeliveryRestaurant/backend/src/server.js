const express = require('express');
const cors = require('cors');
const path = require('path');
const { port } = require('./config');
const { query } = require('./db');
const restaurantRoutes = require('./routes/restaurant');

const app = express();
const uploadsDir = path.resolve(__dirname, '../uploads');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1 AS ok');
    res.json({ status: 'ok' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

app.use('/api/restaurant', restaurantRoutes);

app.use((err, _req, res, _next) => {
  res.status(500).json({ message: 'Unexpected server error', error: err.message });
});

app.listen(port, () => {
  console.log(`FoodDelivery backend running on http://localhost:${port}`);
});
