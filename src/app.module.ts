import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { AppConfig, NodeEnv, validateEnv } from './config/env.validation';
import { AccessControlModule } from './modules/access-control/access-control.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { UsersModule } from './modules/users/users.module';
import { DictionariesModule } from './modules/dictionaries/dictionaries.module';
import { DomainsModule } from './modules/domains/domains.module';
import { FilesModule } from './modules/files/files.module';
import { GrammarModule } from './modules/grammar/grammar.module';
import { LanguagesModule } from './modules/languages/languages.module';
import { ProgressModule } from './modules/progress/progress.module';
import { PronunciationsModule } from './modules/pronunciations/pronunciations.module';
import { SearchModule } from './modules/search/search.module';
import { ThesaurusModule } from './modules/thesaurus/thesaurus.module';
import { WordListsModule } from './modules/word-lists/word-lists.module';
import { WordsModule } from './modules/words/words.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const env = config.get('NODE_ENV', { infer: true });
        return {
          pinoHttp: {
            level: env === NodeEnv.Test ? 'silent' : config.get('LOG_LEVEL', { infer: true }),
            redact: ['req.headers.authorization', 'req.headers.cookie'],
            autoLogging: { ignore: (req) => req.url?.endsWith('/health') ?? false },
            transport:
              env === NodeEnv.Development
                ? { target: 'pino-pretty', options: { singleLine: true } }
                : undefined,
          },
        };
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => ({
        throttlers: [
          {
            name: 'default',
            ttl: config.get('THROTTLE_TTL_MS', { infer: true }),
            limit: config.get('THROTTLE_LIMIT', { infer: true }),
          },
        ],
        skipIf: () => config.get('NODE_ENV', { infer: true }) === NodeEnv.Test,
      }),
    }),
    ServeStaticModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => [
        {
          rootPath: resolve(config.get('UPLOAD_DIR', { infer: true })),
          serveRoot: '/uploads',
          serveStaticOptions: { index: false, fallthrough: false, dotfiles: 'deny' },
        },
      ],
    }),
    PrismaModule,
    AccessControlModule,
    AuthModule,
    UsersModule,
    LanguagesModule,
    DictionariesModule,
    GrammarModule,
    WordsModule,
    PronunciationsModule,
    DomainsModule,
    ThesaurusModule,
    WordListsModule,
    ProgressModule,
    SearchModule,
    FilesModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
