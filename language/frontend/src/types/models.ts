export type Gender = "male" | "female";
export type CefrLevel = "a1" | "a2" | "b1" | "b2" | "c1" | "c2";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  profileImage: string | null;
  gender: Gender | null;
  birthDate: string | null;
  phoneNumber: string | null;
  roles: string[];
  permissions: string[];
}

export interface LoginResponse {
  access_token: string;
  token: string;
  accessToken: string;
  user: AuthUser;
}

export interface DictionaryModel {
  id: number;
  title: string;
  description: string | null;
  sourceLanguageId: number;
  targetLanguageId: number;
  wordCount: number;
  isActive: boolean;
}

export interface PartOfSpeechModel {
  id: number;
  languageId: number;
  title: string;
  shortTitle: string | null;
  description: string | null;
  position: number;
}

export interface PronunciationCategoryModel {
  id: number;
  languageId: number;
  title: string;
  description: string | null;
  position: number;
}

export interface PronunciationModel {
  id: number;
  wordId: number;
  categoryId: number;
  value: string;
  audio: string | null;
  category?: PronunciationCategoryModel;
}

export interface ExampleModel {
  id: number;
  meaningId: number;
  value: string;
  usage: string;
}

export interface PropertyCategoryModel {
  id: number;
  languageId: number;
  title: string;
  description: string | null;
  isMutuallyExclusive: boolean;
  position: number;
}

export interface PropertyModel {
  id: number;
  categoryId: number;
  value: string;
  description: string | null;
  position: number;
  category?: PropertyCategoryModel;
}

export interface MeaningPropertyModel {
  meaningId: number;
  propertyId: number;
  property: PropertyModel;
}

export interface MeaningModel {
  id: number;
  wordId: number;
  shortValue: string | null;
  value: string;
  normalizedValue: string | null;
  notes: string | null;
  cefrLevel: CefrLevel | null;
  position: number;
  examples?: ExampleModel[];
  properties?: MeaningPropertyModel[];
}

export interface WordModel {
  id: number;
  dictionaryId: number;
  partOfSpeechId: number;
  value: string;
  normalizedValue: string;
  dictionary?: DictionaryModel;
  partOfSpeech?: PartOfSpeechModel;
  pronunciations?: PronunciationModel[];
  meanings?: MeaningModel[];
}

export interface WordsQueryParams {
  dictionaryId?: number;
  partOfSpeechId?: number;
  search?: string;
}