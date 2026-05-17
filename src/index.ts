import { createApp } from './app';
import { migrate } from './db/migrate';

const PORT = Number(process.env.PORT ?? 3000);

async function main(): Promise<void> {
  await migrate();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Inventory API listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
