// Vercel entry point: vercel.json sends every request here.
import { createApp } from '../src/app.js';
import { logger } from '../src/logger.js';
import { createStore } from '../src/store/index.js';

export default createApp({ store: createStore(logger), logger });
