import { startApplication } from './application/game-application';
const dispose = startApplication();
if (import.meta.hot) import.meta.hot.dispose(dispose);
