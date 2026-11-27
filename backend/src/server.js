// Local / traditional-server entry point. On Vercel, api/index.js is used instead.
import app from './app.js';

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`POS API listening on http://localhost:${port}`));
