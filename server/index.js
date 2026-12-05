import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config();

const port = Number(process.env.PORT || 1000);
const app = createApp();

app.listen(port, () => {
  console.log(`Yasmine Beauté API running on http://localhost:${port}`);
});
