import { ThesaurusRelationType } from '../../generated/prisma/enums';

/**
 * Rule 6: the relation stored in the opposite direction.
 * Symmetric types map to themselves; inverse pairs map to each other.
 */
export const INVERSE_RELATION: Record<ThesaurusRelationType, ThesaurusRelationType> = {
  synonym: ThesaurusRelationType.synonym,
  antonym: ThesaurusRelationType.antonym,
  hypernym: ThesaurusRelationType.hyponym,
  hyponym: ThesaurusRelationType.hypernym,
  meronym: ThesaurusRelationType.holonym,
  holonym: ThesaurusRelationType.meronym,
};

export function inverseOf(type: ThesaurusRelationType): ThesaurusRelationType {
  return INVERSE_RELATION[type];
}

export function isSymmetric(type: ThesaurusRelationType): boolean {
  return INVERSE_RELATION[type] === type;
}
