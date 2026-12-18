import { Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { Roles } from '../../common/enum';

export const READY_LISTS_CATEGORY_TITLE = "Tayyor ro'yxatlardan";

export function isListAdmin(actor: RequestUser) {
  return actor.role === Roles.SUPERADMIN || actor.role === Roles.ADMIN;
}

/** Categories the actor may change: own personal ones, plus system ones for SUPERADMIN/ADMIN. */
export function categoryAccess(actor: RequestUser): Prisma.WordListCategoryWhereInput {
  const own: Prisma.WordListCategoryWhereInput = { userId: actor.sub, isSystem: false };
  return isListAdmin(actor) ? { OR: [own, { isSystem: true }] } : own;
}
