import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { QuerySystemWordListDto } from './dto/query-system-word-list.dto';

const LIST_FIELDS = { id: true, title: true, slug: true, description: true, wordCount: true, position: true };

@Injectable()
export class SystemWordListsService {
  constructor(private readonly db: PrismaService) {}

  /** Ready-made categories with their published lists. Categories without published lists are hidden. */
  async findAll(query: QuerySystemWordListDto) {
    const categories = await this.db.wordListCategory.findMany({
      where: { isSystem: true, dictionaryId: query.dictionaryId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: {
        lists: {
          where: { isPublished: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: LIST_FIELDS,
        },
      },
    });
    return categories
      .filter((category) => category.lists.length > 0)
      .map((category) => ({
        id: category.id,
        dictionaryId: category.dictionaryId,
        title: category.title,
        slug: category.slug,
        icon: category.icon,
        cefrLevel: category.cefrLevel,
        description: category.description,
        listCount: category.lists.length,
        wordCount: category.lists.reduce((sum, list) => sum + list.wordCount, 0),
        lists: category.lists,
      }));
  }

  /** One published list with its words, the user's status for each word and the list progress. */
  async findOne(userId: number, listId: number) {
    const list = await this.db.wordList.findFirst({
      where: { id: listId, isPublished: true, category: { isSystem: true } },
      include: {
        category: { select: { id: true, title: true, slug: true, icon: true, cefrLevel: true, dictionaryId: true } },
        items: {
          orderBy: [{ position: 'asc' }, { wordId: 'asc' }],
          include: {
            word: {
              include: {
                partOfSpeech: { select: { title: true, shortTitle: true } },
                meanings: { orderBy: { position: 'asc' }, take: 1, include: { translations: { orderBy: { position: 'asc' } } } },
              },
            },
          },
        },
      },
    });
    if (!list) {
      throw new NotFoundException('Word list not found');
    }
    const wordIds = list.items.map((item) => item.wordId);
    const progress = await this.db.userWordProgress.findMany({ where: { userId, wordId: { in: wordIds } } });
    const statusOf = new Map(progress.map((row) => [row.wordId, row.status as string]));
    const copy = await this.db.wordList.findFirst({
      where: { sourceListId: list.id, category: { userId, isSystem: false } },
      select: { id: true },
    });
    const items = list.items.map((item) => {
      const meaning = item.word.meanings[0];
      return {
        wordId: item.wordId,
        position: item.position,
        value: item.word.value,
        partOfSpeech: item.word.partOfSpeech,
        meaning: meaning ? meaning.value : null,
        translations: meaning ? meaning.translations.map((translation) => translation.value) : [],
        status: statusOf.get(item.wordId) ?? 'new',
      };
    });
    return {
      id: list.id,
      title: list.title,
      slug: list.slug,
      description: list.description,
      cefrLevel: list.category.cefrLevel,
      category: list.category,
      wordCount: items.length,
      copiedListId: copy ? copy.id : null,
      progress: {
        total: items.length,
        mastered: items.filter((item) => item.status === 'mastered').length,
        learning: items.filter((item) => item.status === 'learning').length,
      },
      items,
    };
  }
}
