import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './filter/global-error.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const PORT = Number(process.env.API_PORT);
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter())
  await app.listen(PORT, () => console.log('server running on port: ', PORT));
}
bootstrap();
