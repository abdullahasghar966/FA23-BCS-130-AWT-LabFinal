// Local entry point.
import { createApp } from './src/app.js';
import { config } from './src/config.js';
import { logger } from './src/logger.js';
import { createStore } from './src/store/index.js';

createApp({ store: createStore(logger), logger }).listen(config.port, (error) => {
  if (error) throw error;
  logger.info(`API listening on http://localhost:${config.port}`);
});
