import { NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { AuthUser } from '../../common/types/auth-user';
import { hasPermission } from '../../common/utils/access';
import type { Db } from '../../prisma/prisma.service';
import { P } from '../access-control/permission-catalog';

/** Users without `dictionaries:read-inactive` only see active dictionaries and their content. */
export function canSeeInactive(user: AuthUser): boolean {
  return hasPermission(user, P.dictionariesReadInactive);
}

export function visibleDictionaryWhere(user: AuthUser): Prisma.DictionaryWhereInput {
  return canSeeInactive(user) ? {} : { isActive: true };
}

/** Loads a dictionary the user may see; hidden dictionaries are reported as missing. */
export async function findVisibleDictionary(db: Db, user: AuthUser, id: number) {
  const dictionary = await db.dictionary.findFirst({
    where: { id, ...visibleDictionaryWhere(user) },
  });
  if (!dictionary) throw new NotFoundException('Dictionary not found');
  return dictionary;
}
