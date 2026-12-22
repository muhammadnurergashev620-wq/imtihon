import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './config/database/prisma.module';
import { LanguagesModule } from './modules/languages/languages.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PhoneNumbersModule } from './modules/phone-numbers/phone-numbers.module';
import { StudentsModule } from './modules/students/students.module';
import { TeachersModule } from './modules/teachers/teachers.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { DictionariesModule } from './modules/dictionaries/dictionaries.module';
import { PartsOfSpeechModule } from './modules/parts-of-speech/parts-of-speech.module';
import { PropertyCategoriesModule } from './modules/property-categories/property-categories.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { WordsModule } from './modules/words/words.module';
import { MeaningsModule } from './modules/meanings/meanings.module';
import { TranslationsModule } from './modules/translations/translations.module';
import { ExamplesModule } from './modules/examples/examples.module';
import { CollocationsModule } from './modules/collocations/collocations.module';
import { PronunciationCategoriesModule } from './modules/pronunciation-categories/pronunciation-categories.module';
import { PronunciationsModule } from './modules/pronunciations/pronunciations.module';
import { DomainsModule } from './modules/domains/domains.module';
import { RelationRulesModule } from './modules/relation-rules/relation-rules.module';
import { MeaningRelationsModule } from './modules/meaning-relations/meaning-relations.module';
import { WordListCategoriesModule } from './modules/word-list-categories/word-list-categories.module';
import { WordListsModule } from './modules/word-lists/word-lists.module';
import { SystemWordListsModule } from './modules/system-word-lists/system-word-lists.module';
import { ProgressModule } from './modules/progress/progress.module';
import { CentersModule } from './modules/centers/centers.module';
import { GamesModule } from './modules/games/games.module';
import { DuelModule } from './modules/duel/duel.module';
import { LiveGamesModule } from './modules/live-games/live-games.module';
import { StatsModule } from './modules/stats/stats.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 10 }]),
    PrismaModule,
    LanguagesModule,
    AuthModule,
    UsersModule,
    PhoneNumbersModule,
    StudentsModule,
    TeachersModule,
    RolesModule,
    PermissionsModule,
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
    SystemWordListsModule,
    ProgressModule,
    CentersModule,
    StatsModule,
    GamesModule,
    LiveGamesModule,
    DuelModule,
  ],
})
export class AppModule {}
