import { Module } from '@nestjs/common';
import { PartsOfSpeechController } from './parts-of-speech.controller';
import { PartsOfSpeechService } from './parts-of-speech.service';

@Module({
  controllers: [PartsOfSpeechController],
  providers: [PartsOfSpeechService],
})
export class PartsOfSpeechModule {}
