import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PhoneNumbersModule } from './phone-numbers/phone-numbers.module';
import { StudentsModule } from './students/students.module';
import { TeachersModule } from './teachers/teachers.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { LanguagesModule } from './languages/languages.module';
import { DictionariesModule } from './dictionaries/dictionaries.module';
import { PartsOfSpeechModule } from './parts-of-speech/parts-of-speech.module';
import { PropertyCategoriesModule } from './property-categories/property-categories.module';
import { PropertiesModule } from './properties/properties.module';
import { WordsModule } from './words/words.module';
import { MeaningsModule } from './meanings/meanings.module';
import { TranslationsModule } from './translations/translations.module';
import { ExamplesModule } from './examples/examples.module';
import { CollocationsModule } from './collocations/collocations.module';
import { PronunciationCategoriesModule } from './pronunciation-categories/pronunciation-categories.module';
import { PronunciationsModule } from './pronunciations/pronunciations.module';
import { DomainsModule } from './domains/domains.module';
import { RelationRulesModule } from './relation-rules/relation-rules.module';
import { MeaningRelationsModule } from './meaning-relations/meaning-relations.module';
import { WordListCategoriesModule } from './word-list-categories/word-list-categories.module';
import { WordListsModule } from './word-lists/word-lists.module';
import { ProgressModule } from './progress/progress.module';
import { SearchModule } from './search/search.module';
import { FilesModule } from './files/files.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    PrismaModule,
    AuthModule,
    UsersModule,
    PhoneNumbersModule,
    StudentsModule,
    TeachersModule,
    RolesModule,
    PermissionsModule,
    LanguagesModule,
    DictionariesModule,
    PartsOfSpeechModule,
    PropertyCategoriesModule,
    PropertiesModule,
    WordsModule,
    MeaningsModule,
    TranslationsModule,
    ExamplesModule,
    CollocationsModule,
    PronunciationCategoriesModule,
    PronunciationsModule,
    DomainsModule,
    RelationRulesModule,
    MeaningRelationsModule,
    WordListCategoriesModule,
    WordListsModule,
    ProgressModule,
    SearchModule,
    FilesModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
