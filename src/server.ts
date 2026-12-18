import app from './app.js';
import config from './config/index.js';

async function bootstrap() {
    try {
        app.listen(config.port, () => {
            console.log(`BloodBondhu server listening on port ${config.port}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

bootstrap();
