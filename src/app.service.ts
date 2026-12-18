import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filter/all-exception.filter';
import { env } from './config';

export class App {
  static async main() {
    const app = await NestFactory.create(AppModule);
    const PORT = env.PORT;

    app.setGlobalPrefix('api');
    app.use(helmet());
    app.enableCors({ origin: env.CORS_ORIGINS });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());

    const config = new DocumentBuilder()
      .setTitle('Lexicon API')
      .setDescription('Multilingual dictionary and vocabulary learning platform')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });

    await app.listen(PORT, () => console.log('Server running on port', PORT));
  }
}
